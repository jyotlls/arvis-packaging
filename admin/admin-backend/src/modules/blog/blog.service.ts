import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { FeaturesService } from "../features/features.service";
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
  CreatePostInput,
  PublicListQuery,
  UpdatePostInput,
} from "./blog.schemas";

const listSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverMedia: true,
  featuredAlt: true,
  ogImage: true,
  authorName: true,
  status: true,
  publishedAt: true,
  seoTitle: true,
  seoDesc: true,
  noindex: true,
  createdAt: true,
  updatedAt: true,
  categories: {
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  },
} satisfies Prisma.PostSelect;

const fullInclude = {
  categories: {
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  },
} satisfies Prisma.PostInclude;

@Injectable()
export class BlogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
  ) {}

  // ---- admin ----

  async list(q: AdminListQuery) {
    const where: Prisma.PostWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.categoryId && { categories: { some: { id: q.categoryId } } }),
      ...(q.search && {
        OR: [
          { title: { contains: q.search } },
          { slug: { contains: q.search } },
          { excerpt: { contains: q.search } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        select: listSelect,
        orderBy: sortToOrderBy(q.sort),
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.post.count({ where }),
    ]);
    return { items, meta: paginationMeta(total, q.page, q.limit) };
  }

  async get(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: fullInclude,
    });
    if (!post) throw new NotFoundException("Post not found");
    return post;
  }

  async create(dto: CreatePostInput) {
    const categories = await this.categoryRelation(dto.categoryIds);
    const slug = dto.slug
      ? await this.assertSlugFree(dto.slug)
      : await this.uniqueSlug(slugify(dto.title));
    const { html, toc } = buildToc(dto.content);
    const publish = resolvePublishFields(dto.status, dto.publishedAt);

    return this.prisma.post.create({
      data: {
        slug,
        title: dto.title,
        excerpt: dto.excerpt,
        content: html,
        coverMedia: dto.coverMedia,
        featuredAlt: dto.featuredAlt,
        ogImage: dto.ogImage,
        authorName: dto.authorName,
        tableOfContent: toc as unknown as Prisma.InputJsonValue,
        seoTitle: dto.seoTitle,
        seoDesc: dto.seoDesc,
        metaKeywords: dto.metaKeywords,
        noindex: dto.noindex,
        ...publish,
        ...(categories && { categories: { connect: categories.set } }),
      },
      include: fullInclude,
    });
  }

  async update(id: string, dto: UpdatePostInput) {
    const current = await this.prisma.post.findUnique({ where: { id } });
    if (!current) throw new NotFoundException("Post not found");

    const categories = await this.categoryRelation(dto.categoryIds);
    const slugChanged = dto.slug !== undefined && dto.slug !== current.slug;
    if (slugChanged) await this.assertSlugFree(dto.slug!, id);

    const toc = dto.content !== undefined ? buildToc(dto.content) : undefined;
    const publish = resolvePublishFields(dto.status, dto.publishedAt, current);

    const { categoryIds: _ids, content: _content, ...rest } = dto;
    void _ids;
    void _content;

    return this.prisma.$transaction(async (tx) => {
      if (slugChanged) {
        await tx.blogRedirect.createMany({
          data: [{ oldSlug: current.slug, postId: id }],
          skipDuplicates: true,
        });
        await tx.blogRedirect.deleteMany({
          where: { oldSlug: dto.slug, postId: id },
        });
      }
      return tx.post.update({
        where: { id },
        data: {
          ...rest,
          ...publish,
          ...(toc && {
            content: toc.html,
            tableOfContent: toc.toc as unknown as Prisma.InputJsonValue,
          }),
          ...(categories && { categories: { set: categories.set } }),
        },
        include: fullInclude,
      });
    });
  }

  async remove(id: string) {
    const exists = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException("Post not found");
    await this.prisma.post.delete({ where: { id } });
  }

  // ---- public (website) ----

  async publicList(q: PublicListQuery) {
    const categoriesOn = await this.features.isEnabled("blog_categories");
    const where: Prisma.PostWhereInput = {
      ...visibleNow(),
      ...(categoriesOn &&
        q.category && { categories: { some: { slug: q.category } } }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        select: listSelect,
        orderBy: { publishedAt: "desc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.post.count({ where }),
    ]);
    return {
      items: categoriesOn
        ? items
        : items.map((p) => ({ ...p, categories: [] })),
      meta: paginationMeta(total, q.page, q.limit),
    };
  }

  async publicSlugs() {
    return this.prisma.post.findMany({
      where: visibleNow(),
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    });
  }

  async publicBySlug(slug: string) {
    const categoriesOn = await this.features.isEnabled("blog_categories");
    const post = await this.prisma.post.findFirst({
      where: { slug, ...visibleNow() },
      include: fullInclude,
    });
    if (post) return categoriesOn ? post : { ...post, categories: [] };

    const redirect = await this.prisma.blogRedirect.findUnique({
      where: { oldSlug: slug },
    });
    if (redirect) {
      const target = await this.prisma.post.findFirst({
        where: { id: redirect.postId, ...visibleNow() },
        select: { slug: true },
      });
      if (target) return { redirectTo: target.slug };
    }
    throw new NotFoundException("Post not found");
  }

  // ---- helpers ----

  /** Validates category ids against the feature flag and the table. */
  private async categoryRelation(ids: string[] | undefined) {
    if (ids === undefined) return null;
    if (!(await this.features.isEnabled("blog_categories"))) {
      if (ids.length) {
        throw new BadRequestException("Blog categories are disabled");
      }
      return null;
    }
    const unique = [...new Set(ids)];
    const found = await this.prisma.blogCategory.count({
      where: { id: { in: unique } },
    });
    if (found !== unique.length) {
      throw new BadRequestException("One or more categories do not exist");
    }
    return { set: unique.map((id) => ({ id })) };
  }

  private async isTaken(slug: string, ignoreId?: string) {
    const [post, redirect] = await Promise.all([
      this.prisma.post.findFirst({
        where: { slug, ...(ignoreId && { NOT: { id: ignoreId } }) },
        select: { id: true },
      }),
      this.prisma.blogRedirect.findFirst({
        where: {
          oldSlug: slug,
          ...(ignoreId && { NOT: { postId: ignoreId } }),
        },
        select: { id: true },
      }),
    ]);
    return Boolean(post || redirect);
  }

  private async assertSlugFree(slug: string, ignoreId?: string) {
    if (await this.isTaken(slug, ignoreId)) {
      throw new ConflictException(`Slug "${slug}" is already used`);
    }
    return slug;
  }

  private async uniqueSlug(base: string) {
    if (!base) {
      throw new BadRequestException("Slug could not be generated, enter one");
    }
    for (let n = 1; n < 200; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      if (!(await this.isTaken(candidate))) return candidate;
    }
    throw new ConflictException("Could not find a free slug");
  }
}
