import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { cleanHtml, slugify } from "../zod";
import type { ResourceConfig, Row } from "./crud.types";

interface Delegate {
  findMany(args: object): Promise<Row[]>;
  count(args?: object): Promise<number>;
  findUnique(args: object): Promise<Row | null>;
  findFirst(args: object): Promise<Row | null>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<Row>;
  deleteMany(args: object): Promise<{ count: number }>;
  updateMany(args: object): Promise<{ count: number }>;
}

const DEFAULT_SORTABLE = [
  "createdAt",
  "updatedAt",
  "sortOrder",
  "title",
  "name",
];

const asPositiveInt = (v: unknown, fallback: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : fallback;
};

/** Config-driven CRUD shared by the simple admin modules (services, sliders, catalogs, ...). */
@Injectable()
export class CrudEngine {
  constructor(private readonly prisma: PrismaService) {}

  private delegate(config: ResourceConfig): Delegate {
    const d = (this.prisma as unknown as Record<string, Delegate | undefined>)[
      config.model
    ];
    if (!d)
      throw new Error(
        `Unknown Prisma model "${config.model}" for resource "${config.path}"`,
      );
    return d;
  }

  async list(config: ResourceConfig, query: Record<string, unknown>) {
    const d = this.delegate(config);
    const page = asPositiveInt(query.page, 1, 100_000);
    const limit = asPositiveInt(query.limit, 20, 100);

    const where: Row = { ...config.listWhere?.(query) };
    for (const f of config.filters ?? []) {
      const v = query[f];
      if (v === undefined || v === "") continue;
      where[f] = v === "true" ? true : v === "false" ? false : v;
    }
    const term = typeof query.search === "string" ? query.search.trim() : "";
    if (term && config.search?.length) {
      where.OR = config.search.map((f) => ({
        [f]: { contains: term },
      }));
    }

    let orderBy = config.orderBy ?? { createdAt: "desc" };
    const sort = typeof query.sort === "string" ? query.sort.split(":") : [];
    if (sort[0] && (config.sortable ?? DEFAULT_SORTABLE).includes(sort[0])) {
      orderBy = { [sort[0]]: sort[1] === "asc" ? "asc" : "desc" };
    }

    const [items, total] = await Promise.all([
      d.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        ...(config.include && { include: config.include }),
      }),
      d.count({ where }),
    ]);
    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async get(config: ResourceConfig, id: string) {
    const row = await this.delegate(config).findUnique({
      where: { id },
      ...(config.include && { include: config.include }),
    });
    if (!row) throw new NotFoundException(`${config.tag} not found`);
    return row;
  }

  async create(config: ResourceConfig, body: Row) {
    const d = this.delegate(config);
    let data = await this.prepare(config, body, null);
    if (config.beforeSave) data = await config.beforeSave(data, null);
    const saved = await d.create({
      data,
      ...(config.include && { include: config.include }),
    });
    await config.afterSave?.(saved, null);
    return saved;
  }

  async update(config: ResourceConfig, id: string, body: Row) {
    const d = this.delegate(config);
    const existing = await d.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`${config.tag} not found`);
    let data = await this.prepare(config, body, existing);
    if (config.beforeSave) data = await config.beforeSave(data, existing);
    const saved = await d.update({
      where: { id },
      data,
      ...(config.include && { include: config.include }),
    });
    await config.afterSave?.(saved, existing);
    return saved;
  }

  async remove(config: ResourceConfig, id: string) {
    const d = this.delegate(config);
    if (!(await d.findUnique({ where: { id } })))
      throw new NotFoundException(`${config.tag} not found`);
    await d.delete({ where: { id } });
  }

  async removeMany(config: ResourceConfig, ids: string[]) {
    const { count } = await this.delegate(config).deleteMany({
      where: { id: { in: ids } },
    });
    return { deleted: count };
  }

  async setActiveMany(config: ResourceConfig, ids: string[], isActive: boolean) {
    const { count } = await this.delegate(config).updateMany({
      where: { id: { in: ids } },
      data: { isActive },
    });
    return { updated: count };
  }

  async reorder(config: ResourceConfig, ids: unknown) {
    if (!Array.isArray(ids) || ids.some((i) => typeof i !== "string")) {
      throw new BadRequestException("ids must be an array of ids");
    }
    const d = this.delegate(config);
    await this.prisma.$transaction(
      (ids as string[]).map(
        (id, sortOrder) =>
          d.update({ where: { id }, data: { sortOrder } }) as never,
      ),
    );
  }

  // ---- public (website) reads ----

  async publicList(config: ResourceConfig) {
    const p = config.public!;
    return this.delegate(config).findMany({
      where: p.where,
      orderBy: p.orderBy ?? config.orderBy ?? { createdAt: "desc" },
      ...(p.select
        ? { select: p.select }
        : p.include
          ? { include: p.include }
          : {}),
    });
  }

  async publicGet(config: ResourceConfig, key: string) {
    const p = config.public!;
    const lookup = p.lookupBy === undefined ? "slug" : p.lookupBy;
    // `id` is a uuid column, so only try it when the key looks like one.
    const or: Row[] = [];
    if (isUuid(key)) or.push({ id: key });
    if (lookup) or.push({ [lookup]: key });
    if (!or.length) throw new NotFoundException(`${config.tag} not found`);
    const row = await this.delegate(config).findFirst({
      where: { AND: [p.where, { OR: or }] },
      ...(p.select
        ? { select: p.select }
        : p.include
          ? { include: p.include }
          : {}),
    });
    if (!row) throw new NotFoundException(`${config.tag} not found`);
    return row;
  }

  // ---- helpers ----

  /** Sanitises HTML fields and resolves a unique slug before the row is written. */
  private async prepare(
    config: ResourceConfig,
    body: Row,
    existing: Row | null,
  ): Promise<Row> {
    const data: Row = { ...body };
    for (const f of config.html ?? []) {
      if (typeof data[f] === "string") data[f] = cleanHtml(data[f] as string);
    }
    if (config.slug) {
      const field = config.slug.field ?? "slug";
      const source = data[config.slug.from] ?? existing?.[config.slug.from];
      const wanted =
        (data[field] as string | undefined) ||
        (!existing && typeof source === "string" ? slugify(source) : undefined);
      if (wanted !== undefined && wanted !== existing?.[field]) {
        data[field] = await this.uniqueSlug(
          config,
          field,
          wanted,
          existing?.id as string | undefined,
        );
      } else if (!existing && !wanted) {
        throw new BadRequestException(
          `${field}: could not be generated, please enter one`,
        );
      } else {
        delete data[field];
      }
    }
    return data;
  }

  private async uniqueSlug(
    config: ResourceConfig,
    field: string,
    base: string,
    ignoreId?: string,
  ) {
    if (!base) throw new BadRequestException(`${field}: cannot be empty`);
    const d = this.delegate(config);
    for (let n = 1; n < 200; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      const clash = await d.findFirst({
        where: {
          [field]: candidate,
          ...(ignoreId && { NOT: { id: ignoreId } }),
        },
      });
      if (!clash) return candidate;
      // An explicit slug typed by an editor must not be silently changed on update.
      if (ignoreId)
        throw new ConflictException(`${field} "${base}" is already used`);
    }
    throw new ConflictException(`Could not find a free ${field}`);
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: string) => UUID_RE.test(v);
