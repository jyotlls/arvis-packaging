import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AttributeType, Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { StorageService } from "../../infrastructure/storage/storage.service";
import { cleanUnusedImages } from "../../infrastructure/storage/media-references";
import { slugify } from "../../common/zod";
import type {
  AttributeValueInput,
  CreateAttributeInput,
  SeriesValueInput,
  UpdateAttributeInput,
} from "./products.schemas";
import { uniqueSlug } from "./products.util";

const withValues = {
  values: {
    orderBy: [{ sortOrder: "asc" }, { value: "asc" }],
    include: {
      _count: { select: { productValues: true, variantValues: true } },
    },
  },
} satisfies Prisma.AttributeInclude;

type AttributeRow = Prisma.AttributeGetPayload<{ include: typeof withValues }>;
const managedAttribute = (slug: string) => slug === "series" || slug === "color";

const present = ({ values, ...a }: AttributeRow) => ({
  ...a,
  values: values.map(({ _count, ...v }) => ({
    ...v,
    usageCount: _count.productValues + _count.variantValues,
  })),
});

@Injectable()
export class AttributesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private slugTaken(ignoreId?: string) {
    return async (slug: string) =>
      !!(await this.prisma.attribute.findFirst({
        where: { slug, ...(ignoreId && { NOT: { id: ignoreId } }) },
        select: { id: true },
      }));
  }

  async list() {
    const rows = await this.prisma.attribute.findMany({
      include: withValues,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return rows.map(present);
  }

  listSeries(slug = "series") {
    return this.prisma.attributeValue.findMany({
      where: { attribute: { slug } },
      orderBy: [{ sortOrder: "asc" }, { value: "asc" }],
    });
  }

  async createSeries({ name, colorHex, ...data }: SeriesValueInput, slug = "series", createAttribute = true) {
    return this.prisma.$transaction(async (tx) => {
      const select = { id: true, type: true } as const;
      const attribute = createAttribute && managedAttribute(slug)
        ? await tx.attribute.upsert({
          where: { slug },
          update: {},
          create: { slug, name: slug === "color" ? "Color" : "Series", type: slug === "color" ? "COLOR_SWATCH" : "SELECT", isFilterable: true },
          select,
        })
        : await tx.attribute.findUnique({ where: { slug }, select });
      if (!attribute) throw new NotFoundException("Attribute not found");
      return tx.attributeValue.create({ data: { ...data, ...(attribute.type === "COLOR_SWATCH" && { colorHex }), attributeId: attribute.id, value: name } });
    });
  }

  async updateSeries(id: string, { name, colorHex, ...data }: SeriesValueInput, slug = "series") {
    const { updated, previous } = await this.prisma.$transaction(async (tx) => {
      const where = { id, attribute: { slug } };
      const previous = await tx.attributeValue.findUnique({
        where,
        select: { previewImage: true, attribute: { select: { type: true } } },
      });
      if (!previous) throw new NotFoundException("Attribute value not found");
      const updated = await tx.attributeValue.update({
        where, data: { ...data, ...(previous.attribute.type === "COLOR_SWATCH" && { colorHex }), value: name },
      });
      return { updated, previous: previous.previewImage };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    const cleanupFailures = previous !== updated.previewImage
      ? await this.cleanSeriesImages([previous])
      : 0;
    return { ...updated, cleanupFailures };
  }

  private cleanSeriesImages(urls: (string | null)[]) {
    const keys = urls.flatMap((url) => {
      const key = url && this.storage.uploadKeyFor(url);
      return key ? [key] : [];
    });
    return cleanUnusedImages(this.prisma, this.storage, new Set(keys));
  }

  async setSeriesStatus(ids: string[], isActive: boolean, slug = "series") {
    const { count } = await this.prisma.attributeValue.updateMany({
      where: { id: { in: ids }, attribute: { slug }, isActive: !isActive },
      data: { isActive },
    });
    return { updated: count };
  }

  async deleteSeries(ids: string[], slug = "series") {
    const { deleted, images } = await this.prisma.$transaction(async (tx) => {
      const where = { id: { in: ids }, attribute: { slug } };
      const rows = await tx.attributeValue.findMany({
        where,
        select: {
          value: true,
          previewImage: true,
          _count: { select: { productValues: true, variantValues: true } },
        },
      });
      if (!rows.length) return { deleted: 0, images: [] };
      const used = rows.some(({ _count }) => _count.productValues || _count.variantValues)
        || await tx.productAttributeValue.count({
          where: { attribute: { slug }, customValue: { in: rows.map(({ value }) => value) } },
        });
      if (used) throw new ConflictException(`A selected ${slug} is used by products. Deactivate it or remove the product assignments before deleting.`);
      const { count } = await tx.attributeValue.deleteMany({ where });
      return { deleted: count, images: rows.map(({ previewImage }) => previewImage) };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return { deleted, cleanupFailures: await this.cleanSeriesImages(images) };
  }

  async get(id: string) {
    const row = await this.prisma.attribute.findUnique({
      where: { id },
      include: withValues,
    });
    if (!row) throw new NotFoundException("Attribute not found");
    return present(row);
  }

  private assertValues(type: AttributeType, values: AttributeValueInput[]) {
    const seenText = new Set<string>();
    const seenId = new Set<string>();
    for (const v of values) {
      if (v.colorHex && type !== "COLOR_SWATCH")
        throw new BadRequestException(
          `"${v.value}": colorHex is only allowed for colour swatch attributes`,
        );
      if (seenText.has(v.value))
        throw new BadRequestException(`Duplicate value "${v.value}"`);
      seenText.add(v.value);
      if (v.id) {
        if (seenId.has(v.id))
          throw new BadRequestException(`Duplicate value id for "${v.value}"`);
        seenId.add(v.id);
      }
    }
  }

  async create(input: CreateAttributeInput) {
    const values = input.values ?? [];
    this.assertValues(input.type, values);
    const base = input.slug ?? slugify(input.name);
    if (!base)
      throw new BadRequestException("slug could not be generated, enter one");
    const slug = await uniqueSlug(this.slugTaken(), base, false);

    const created = await this.prisma.attribute.create({
      data: {
        name: input.name,
        slug,
        type: input.type,
        unit: input.unit ?? null,
        isFilterable: input.isFilterable ?? false,
        isActive: input.isActive ?? true,
        isVariantOption: input.isVariantOption ?? false,
        isRequired: input.isRequired ?? false,
        sortOrder: input.sortOrder ?? 0,
        values: {
          create: values.map((v, i) => ({
            value: v.value,
            colorHex: v.colorHex ?? null,
            sortOrder: v.sortOrder ?? i,
          })),
        },
      },
    });
    return this.get(created.id);
  }

  async update(id: string, input: UpdateAttributeInput) {
    const existing = await this.prisma.attribute.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Attribute not found");
    const managed = managedAttribute(existing.slug);
    if (managed && input.slug && input.slug !== existing.slug) {
      throw new BadRequestException(`The attribute slug must remain ${existing.slug}`);
    }
    const type = input.type ?? existing.type;

    const data: Prisma.AttributeUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.type !== undefined) data.type = input.type;
    if (input.unit !== undefined) data.unit = input.unit;
    if (input.isFilterable !== undefined)
      data.isFilterable = input.isFilterable;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.isVariantOption !== undefined)
      data.isVariantOption = input.isVariantOption;
    if (input.isRequired !== undefined) data.isRequired = input.isRequired;
    if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
    if (input.slug && input.slug !== existing.slug) {
      data.slug = await uniqueSlug(this.slugTaken(id), input.slug, true);
    }
    const values = managed ? undefined : input.values;
    if (values) this.assertValues(type, values);
    else if (!managed && type !== "COLOR_SWATCH" && input.type !== undefined) {
      // Switching away from swatches drops colours that no longer apply.
      await this.prisma.attributeValue.updateMany({
        where: { attributeId: id },
        data: { colorHex: null },
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.attribute.update({ where: { id }, data });
      if (values) await this.reconcileValues(tx, id, values);
    });
    return this.get(id);
  }

  /** Update by id (or matching text), create new, delete the rest unless still in use. */
  private async reconcileValues(
    tx: Prisma.TransactionClient,
    attributeId: string,
    input: AttributeValueInput[],
  ) {
    const existing = await tx.attributeValue.findMany({
      where: { attributeId },
    });
    const byId = new Map(existing.map((e) => [e.id, e]));
    const byText = new Map(existing.map((e) => [e.value, e]));

    const matched = new Map<string, AttributeValueInput>();
    const fresh: AttributeValueInput[] = [];
    input.forEach((v, i) => {
      const item = { ...v, sortOrder: v.sortOrder ?? i };
      let target = v.id ? byId.get(v.id) : undefined;
      if (v.id && !target)
        throw new BadRequestException(
          `Value "${v.value}" does not belong to this attribute`,
        );
      target ??= byText.get(v.value);
      if (target && !matched.has(target.id)) matched.set(target.id, item);
      else fresh.push(item);
    });

    const doomed = existing.filter((e) => !matched.has(e.id));
    if (doomed.length) {
      const ids = doomed.map((d) => d.id);
      const [attrUse, variantUse] = await Promise.all([
        tx.productAttributeValue.groupBy({
          by: ["attributeValueId"],
          where: { attributeValueId: { in: ids } },
          _count: { _all: true },
        }),
        tx.productVariantValue.groupBy({
          by: ["attributeValueId"],
          where: { attributeValueId: { in: ids } },
          _count: { _all: true },
        }),
      ]);
      const used = new Set<string | null>([
        ...attrUse.map((u) => u.attributeValueId),
        ...variantUse.map((u) => u.attributeValueId),
      ]);
      const blocked = doomed.filter((d) => used.has(d.id));
      if (blocked.length)
        throw new ConflictException(
          `Value ${blocked.map((b) => `"${b.value}"`).join(", ")} is used by products and cannot be removed`,
        );
      await tx.attributeValue.deleteMany({ where: { id: { in: ids } } });
    }

    for (const [valueId, v] of matched) {
      await tx.attributeValue.update({
        where: { id: valueId },
        data: {
          value: v.value,
          colorHex: v.colorHex ?? null,
          sortOrder: v.sortOrder,
        },
      });
    }
    if (fresh.length) {
      await tx.attributeValue.createMany({
        data: fresh.map((v) => ({
          attributeId,
          value: v.value,
          colorHex: v.colorHex ?? null,
          sortOrder: v.sortOrder ?? 0,
        })),
      });
    }
  }

  async remove(id: string) {
    const previews = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.attribute.findUnique({
        where: { id },
        select: { values: { select: { previewImage: true } } },
      });
      if (!existing) throw new NotFoundException("Attribute not found");
      const [specs, variants] = await Promise.all([
        tx.productAttributeValue.count({ where: { attributeId: id } }),
        tx.productVariantValue.count({ where: { attributeValue: { attributeId: id } } }),
      ]);
      if (specs || variants) throw new ConflictException("Attribute is used by products");
      await tx.attribute.delete({ where: { id } });
      return existing.values.map(({ previewImage }) => previewImage);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    await this.cleanSeriesImages(previews);
  }

  async reorder(ids: string[]) {
    const unique = [...new Set(ids)];
    const found = await this.prisma.attribute.count({
      where: { id: { in: unique } },
    });
    if (found !== unique.length)
      throw new BadRequestException("Unknown attribute in ids");
    await this.prisma.$transaction(
      unique.map((id, sortOrder) =>
        this.prisma.attribute.update({ where: { id }, data: { sortOrder } }),
      ),
    );
  }

  // ---- public ----

  /** Filterable attributes with the number of active products behind each value. */
  async publicFilters() {
    const [attributes, counts] = await Promise.all([
      this.prisma.attribute.findMany({
        where: { isFilterable: true, isActive: true },
        include: {
          values: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { value: "asc" }] },
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      this.prisma.productAttributeValue.groupBy({
        by: ["attributeValueId"],
        where: { attributeValueId: { not: null }, product: { isActive: true } },
        _count: { _all: true },
      }),
    ]);
    const countOf = new Map(
      counts.map((c) => [c.attributeValueId, c._count._all]),
    );
    return attributes.map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug,
      type: a.type,
      unit: a.unit,
      values: a.values.map((v) => ({
        id: v.id,
        value: v.value,
        colorHex: v.colorHex,
        productCount: countOf.get(v.id) ?? 0,
      })),
    }));
  }
}
