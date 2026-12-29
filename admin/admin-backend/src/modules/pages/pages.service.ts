import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, PublishStatus } from "../../generated/prisma/client";
import { paginated } from "../../common/dto/pagination-query.dto";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { parseBlocks } from "./blocks.schema";
import { CreatePageDto, PageListQueryDto, UpdatePageDto } from "./dto/page.dto";

const RESERVED_SLUGS = ["api", "admin", "_next"];

const listSelect = {
  id: true,
  slug: true,
  title: true,
  status: true,
  isHome: true,
  publishedAt: true,
  updatedAt: true,
} satisfies Prisma.PageSelect;

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageListQueryDto) {
    const where: Prisma.PageWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.search && {
        OR: [
          { title: { contains: q.search } },
          { slug: { contains: q.search } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.page.findMany({
        where,
        select: listSelect,
        skip: q.skip,
        take: q.limit,
        orderBy: [{ isHome: "desc" }, { updatedAt: "desc" }],
      }),
      this.prisma.page.count({ where }),
    ]);
    return paginated(items, total, q);
  }

  /** Lightweight list for pickers (menu editor). */
  options() {
    return this.prisma.page.findMany({
      select: { id: true, title: true, slug: true, status: true, isHome: true },
      orderBy: [{ isHome: "desc" }, { title: "asc" }],
    });
  }

  async get(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException("Page not found");
    return page;
  }

  async create(dto: CreatePageDto) {
    this.assertSlug(dto.slug);
    const status = dto.status ?? PublishStatus.DRAFT;
    const data = {
      slug: dto.slug,
      title: dto.title,
      status,
      isHome: dto.isHome ?? false,
      blocks: parseBlocks(dto.blocks ?? []) as unknown as Prisma.InputJsonValue,
      seoTitle: dto.seoTitle,
      seoDesc: dto.seoDesc,
      ogImage: dto.ogImage,
      publishedAt: status === PublishStatus.PUBLISHED ? new Date() : null,
    };
    return this.prisma.$transaction(async (tx) => {
      if (data.isHome)
        await tx.page.updateMany({
          where: { isHome: true },
          data: { isHome: false },
        });
      return tx.page.create({ data });
    });
  }

  async update(id: string, dto: UpdatePageDto) {
    const current = await this.get(id);
    if (dto.slug !== undefined) this.assertSlug(dto.slug);
    if (current.isHome && dto.isHome === false) {
      throw new BadRequestException(
        "Choose another page as the home page instead",
      );
    }
    if (
      current.isHome &&
      dto.status &&
      dto.status !== PublishStatus.PUBLISHED
    ) {
      throw new BadRequestException("The home page must stay published");
    }

    const { blocks, isHome, ...rest } = dto;
    const data: Prisma.PageUpdateInput = {
      ...rest,
      ...(blocks !== undefined && {
        blocks: parseBlocks(blocks) as unknown as Prisma.InputJsonValue,
      }),
      ...(isHome !== undefined && { isHome }),
      ...(dto.status === PublishStatus.PUBLISHED &&
        !current.publishedAt && { publishedAt: new Date() }),
    };
    return this.prisma.$transaction(async (tx) => {
      if (isHome)
        await tx.page.updateMany({
          where: { isHome: true, NOT: { id } },
          data: { isHome: false },
        });
      return tx.page.update({ where: { id }, data });
    });
  }

  async remove(id: string) {
    const page = await this.get(id);
    if (page.isHome)
      throw new BadRequestException("The home page cannot be deleted");
    await this.prisma.page.delete({ where: { id } });
  }

  // ---- public (website) ----

  async publishedHome() {
    return this.publicView(
      await this.prisma.page.findFirst({
        where: { isHome: true, status: PublishStatus.PUBLISHED },
      }),
    );
  }

  async publishedBySlug(slug: string) {
    return this.publicView(
      await this.prisma.page.findFirst({
        where: { slug, status: PublishStatus.PUBLISHED },
      }),
    );
  }

  /** Slugs of published pages, for sitemaps and static generation. */
  publishedSlugs() {
    return this.prisma.page.findMany({
      where: { status: PublishStatus.PUBLISHED },
      select: { slug: true, isHome: true, updatedAt: true },
      orderBy: { slug: "asc" },
    });
  }

  private publicView(page: Prisma.PageGetPayload<object> | null) {
    if (!page) throw new NotFoundException("Page not found");
    const {
      id,
      slug,
      title,
      isHome,
      blocks,
      seoTitle,
      seoDesc,
      ogImage,
      publishedAt,
      updatedAt,
    } = page;
    return {
      id,
      slug,
      title,
      isHome,
      blocks,
      seoTitle,
      seoDesc,
      ogImage,
      publishedAt,
      updatedAt,
    };
  }

  private assertSlug(slug: string) {
    if (RESERVED_SLUGS.includes(slug.split("/")[0])) {
      throw new BadRequestException(
        `"${slug.split("/")[0]}" is a reserved URL`,
      );
    }
  }
}
