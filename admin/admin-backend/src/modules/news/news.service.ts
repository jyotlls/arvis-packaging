import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { buildToc } from "../../common/content/toc";
import {
  paginationMeta,
  resolvePublishFields,
  visibleNow,
} from "../../common/content/publishing";
import { sortToOrderBy } from "../../common/content/content.schemas";
import { slugify } from "../../common/zod";
import type {
  AdminListQuery,
  CreateNewsInput,
  PublicListQuery,
  UpdateNewsInput,
} from "./news.schemas";

const listSelect = {
  id: true,
  type: true,
  slug: true,
  title: true,
  excerpt: true,
  coverMedia: true,
  featuredAlt: true,
  ogImage: true,
  authorName: true,
  eventStartsAt: true,
  eventEndsAt: true,
  location: true,
  status: true,
  publishedAt: true,
  seoTitle: true,
  seoDesc: true,
  noindex: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.NewsEventSelect;

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- admin ----

  async list(q: AdminListQuery) {
    const where: Prisma.NewsEventWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.type && { type: q.type }),
      ...(q.search && {
        OR: [
          { title: { contains: q.search } },
          { slug: { contains: q.search } },
          { excerpt: { contains: q.search } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.newsEvent.findMany({
        where,
        select: listSelect,
        orderBy: sortToOrderBy(q.sort),
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.newsEvent.count({ where }),
    ]);
    return { items, meta: paginationMeta(total, q.page, q.limit) };
  }

  async get(id: string) {
    const item = await this.prisma.newsEvent.findUnique({ where: { id } });
    if (!item) throw new NotFoundException("News item not found");
    return item;
  }

  async create(dto: CreateNewsInput) {
    const slug = dto.slug
      ? await this.assertSlugFree(dto.slug)
      : await this.uniqueSlug(slugify(dto.title));
    const { html, toc } = buildToc(dto.content);
    return this.prisma.newsEvent.create({
      data: {
        ...dto,
        slug,
        content: html,
        tableOfContent: toc as unknown as Prisma.InputJsonValue,
        ...resolvePublishFields(dto.status, dto.publishedAt),
      },
    });
  }

  async update(id: string, dto: UpdateNewsInput) {
    const current = await this.get(id);
    if (dto.slug !== undefined && dto.slug !== current.slug) {
      await this.assertSlugFree(dto.slug, id);
    }
    const start = dto.eventStartsAt ?? current.eventStartsAt;
    const end = dto.eventEndsAt ?? current.eventEndsAt;
    if (start && end && end < start) {
      throw new BadRequestException(
        "eventEndsAt must be on or after eventStartsAt",
      );
    }
    const toc = dto.content !== undefined ? buildToc(dto.content) : undefined;
    return this.prisma.newsEvent.update({
      where: { id },
      data: {
        ...dto,
        ...resolvePublishFields(dto.status, dto.publishedAt, current),
        ...(toc && {
          content: toc.html,
          tableOfContent: toc.toc as unknown as Prisma.InputJsonValue,
        }),
      },
    });
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.newsEvent.delete({ where: { id } });
  }

  // ---- public (website) ----

  async publicList(q: PublicListQuery) {
    const where: Prisma.NewsEventWhereInput = {
      ...visibleNow(),
      ...(q.type && { type: q.type }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.newsEvent.findMany({
        where,
        select: listSelect,
        orderBy: { publishedAt: "desc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.newsEvent.count({ where }),
    ]);
    return { items, meta: paginationMeta(total, q.page, q.limit) };
  }

  publicSlugs() {
    return this.prisma.newsEvent.findMany({
      where: visibleNow(),
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    });
  }

  async publicBySlug(slug: string) {
    const item = await this.prisma.newsEvent.findFirst({
      where: { slug, ...visibleNow() },
    });
    if (!item) throw new NotFoundException("News item not found");
    return item;
  }

  // ---- helpers ----

  private async assertSlugFree(slug: string, ignoreId?: string) {
    const clash = await this.prisma.newsEvent.findFirst({
      where: { slug, ...(ignoreId && { NOT: { id: ignoreId } }) },
      select: { id: true },
    });
    if (clash) throw new ConflictException(`Slug "${slug}" is already used`);
    return slug;
  }

  private async uniqueSlug(base: string) {
    if (!base) {
      throw new BadRequestException("Slug could not be generated, enter one");
    }
    for (let n = 1; n < 200; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      const clash = await this.prisma.newsEvent.findFirst({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!clash) return candidate;
    }
    throw new ConflictException("Could not find a free slug");
  }
}
