import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { cleanHtml, slugify } from "../../common/zod";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./products.schemas";
import { uniqueSlug } from "./products.util";

type CategoryRow = Prisma.ProductCategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  imageAlt: string | null;
  description: string | null;
  thickness: string | null;
  pcsPerBox: string | null;
  coverageArea: string | null;
  technicalSpecification: string | null;
  packingDetails: string | null;
  metaTitle: string | null;
  metaKeywords: string | null;
  metaDescription: string | null;
  showInFooter: boolean;
  children: PublicCategory[];
}

const withCount = {
  _count: { select: { products: true } },
} satisfies Prisma.ProductCategoryInclude;

const present = ({ _count, ...c }: CategoryRow) => ({
  ...c,
  productCount: _count.products,
});

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * First slug in `slugs` already used inside the same scope, or null. The website URL is
   * /{main-category}/{size}, so the scope is one main category: every category below the same top-level
   * parent (sub and sub-sub levels share it, because a sub-sub size is addressed by its own slug under the main
   * category). Top-level categories are compared with each other. `ignoreIds` are the rows being edited or moved.
   */
  private async slugConflict(
    slugs: string[],
    parent: { id: string; path: string } | null,
    ignoreIds: string[] = [],
  ): Promise<string | null> {
    const found = await this.prisma.productCategory.findFirst({
      where: parent
        ? {
            slug: { in: slugs },
            parentId: { not: null },
            path: {
              startsWith: `${(parent.path || `${parent.id}/`).split("/")[0]}/`,
            },
            id: { notIn: ignoreIds },
          }
        : { slug: { in: slugs }, parentId: null, id: { notIn: ignoreIds } },
      select: { slug: true },
    });
    return found?.slug ?? null;
  }

  private slugTaken(parent: { id: string; path: string } | null) {
    return async (slug: string) =>
      (await this.slugConflict([slug], parent)) !== null;
  }

  async list() {
    const rows = await this.prisma.productCategory.findMany({
      include: withCount,
      orderBy: [{ path: "asc" }, { sortOrder: "asc" }],
    });
    return rows.map(present);
  }

  async get(id: string) {
    const row = await this.prisma.productCategory.findUnique({
      where: { id },
      include: withCount,
    });
    if (!row) throw new NotFoundException("Category not found");
    return present(row);
  }

  private async requireParent(parentId: string) {
    const parent = await this.prisma.productCategory.findUnique({
      where: { id: parentId },
    });
    if (!parent) throw new BadRequestException("Parent category not found");
    return parent;
  }

  async create(input: CreateCategoryInput) {
    const parent = input.parentId
      ? await this.requireParent(input.parentId)
      : null;
    if (parent && (input.technicalSpecification || input.packingDetails)) {
      throw new BadRequestException("Technical specifications and packing details are only available for main categories");
    }
    const base = input.slug ?? slugify(input.name);
    if (!base)
      throw new BadRequestException("slug could not be generated, enter one");
    const slug = await uniqueSlug(this.slugTaken(parent), base, false);

    const id = await this.prisma.$transaction(async (tx) => {
      const created = await tx.productCategory.create({
        data: {
          name: input.name,
          slug,
          parentId: parent?.id ?? null,
          image: input.image ?? null,
          imageAlt: input.imageAlt ?? null,
          description: input.description ?? null,
          sortOrder: input.sortOrder ?? 0,
          isActive: input.isActive ?? true,
          showInFooter: input.showInFooter ?? false,
          thickness: input.thickness,
          pcsPerBox: input.pcsPerBox,
          coverageArea: input.coverageArea,
          technicalSpecification: input.technicalSpecification,
          packingDetails: input.packingDetails,
          metaTitle: input.metaTitle,
          metaKeywords: input.metaKeywords,
          metaDescription: input.metaDescription,
        },
      });
      await tx.productCategory.update({
        where: { id: created.id },
        data: { path: `${parent?.path ?? ""}${created.id}/` },
      });
      return created.id;
    });
    return this.get(id);
  }

  async update(id: string, input: UpdateCategoryInput) {
    const existing = await this.prisma.productCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException("Category not found");

    const parentId = input.parentId === undefined ? existing.parentId : input.parentId;
    if (parentId && (input.technicalSpecification || input.packingDetails)) {
      throw new BadRequestException("Technical specifications and packing details are only available for main categories");
    }

    const data: Prisma.ProductCategoryUncheckedUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.image !== undefined) data.image = input.image;
    if (input.imageAlt !== undefined) data.imageAlt = input.imageAlt;
    if (input.description !== undefined) data.description = input.description;
    if (input.thickness !== undefined) data.thickness = input.thickness;
    if (input.pcsPerBox !== undefined) data.pcsPerBox = input.pcsPerBox;
    if (input.coverageArea !== undefined) data.coverageArea = input.coverageArea;
    if (input.technicalSpecification !== undefined)
      data.technicalSpecification = input.technicalSpecification;
    if (input.packingDetails !== undefined) data.packingDetails = input.packingDetails;
    if (input.metaTitle !== undefined) data.metaTitle = input.metaTitle;
    if (input.metaKeywords !== undefined) data.metaKeywords = input.metaKeywords;
    if (input.metaDescription !== undefined) data.metaDescription = input.metaDescription;
    if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.showInFooter !== undefined)
      data.showInFooter = input.showInFooter;

    const oldPath = existing.path || `${existing.id}/`;
    const slugChanging = !!input.slug && input.slug !== existing.slug;
    const parentChanging =
      input.parentId !== undefined && input.parentId !== existing.parentId;

    // The parent the category will have after this update (null = top level).
    let targetParent: { id: string; path: string } | null = null;
    let newPath: string | null = null;
    if (parentChanging) {
      let parentPath = "";
      if (input.parentId) {
        const parent = await this.requireParent(input.parentId);
        if (parent.id === id || (parent.path || "").startsWith(oldPath))
          throw new BadRequestException(
            "A category cannot be moved under itself or one of its sub-categories",
          );
        parentPath = parent.path;
        targetParent = parent;
      }
      data.parentId = input.parentId;
      newPath = `${parentPath}${id}/`;
      data.path = newPath;
    } else if (existing.parentId) {
      targetParent = await this.requireParent(existing.parentId);
    }

    if (slugChanging || parentChanging) {
      const slug = slugChanging ? input.slug! : existing.slug;
      // Moving a category brings its whole subtree into the new main category, so every slug in it is checked.
      const moved = parentChanging
        ? await this.prisma.productCategory.findMany({
            where: { path: { startsWith: oldPath } },
            select: { id: true, slug: true },
          })
        : [];
      const subtreeIds = parentChanging ? moved.map((m) => m.id) : [id];
      // A category that becomes top level is only compared with other top-level ones; its sub-categories stay
      // inside it, where they were already unique.
      const slugs = targetParent
        ? [slug, ...moved.filter((m) => m.id !== id).map((m) => m.slug)]
        : [slug];
      const clash = await this.slugConflict(slugs, targetParent, subtreeIds);
      if (clash)
        throw new ConflictException(
          targetParent
            ? `slug "${clash}" is already used by another category in this main category. Use a different slug (the same slug is fine under a different main category).`
            : `slug "${clash}" is already used by another main category`,
        );
      if (slugChanging) data.slug = slug;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.productCategory.update({ where: { id }, data });
      if (newPath && newPath !== oldPath) {
        const descendants = await tx.productCategory.findMany({
          where: { path: { startsWith: oldPath }, NOT: { id } },
          select: { id: true, path: true },
        });
        for (const d of descendants) {
          await tx.productCategory.update({
            where: { id: d.id },
            data: { path: newPath + d.path.slice(oldPath.length) },
          });
        }
      }
    });
    return this.get(id);
  }

  async remove(id: string) {
    const existing = await this.prisma.productCategory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException("Category not found");
    const children = await this.prisma.productCategory.count({
      where: { parentId: id },
    });
    if (children) throw new ConflictException("Category has sub-categories");
    await this.prisma.productCategory.delete({ where: { id } });
  }

  async reorder(ids: string[]) {
    const unique = [...new Set(ids)];
    const found = await this.prisma.productCategory.count({
      where: { id: { in: unique } },
    });
    if (found !== unique.length)
      throw new BadRequestException("Unknown category in ids");
    await this.prisma.$transaction(
      unique.map((id, sortOrder) =>
        this.prisma.productCategory.update({
          where: { id },
          data: { sortOrder },
        }),
      ),
    );
  }

  // ---- public ----

  /** Active categories nested; a category under an inactive parent is hidden too. */
  async publicTree(): Promise<PublicCategory[]> {
    const rows = await this.prisma.productCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    const nodes = new Map<string, PublicCategory>();
    for (const r of rows) {
      nodes.set(r.id, {
        id: r.id,
        name: r.name,
        slug: r.slug,
        image: r.image,
        imageAlt: r.imageAlt,
        description: r.description,
        thickness: r.thickness,
        pcsPerBox: r.pcsPerBox,
        coverageArea: r.coverageArea,
        technicalSpecification: r.parentId ? null : publicCategoryText(r.technicalSpecification),
        packingDetails: r.parentId ? null : publicCategoryText(r.packingDetails),
        metaTitle: r.metaTitle,
        metaKeywords: r.metaKeywords,
        metaDescription: r.metaDescription,
        showInFooter: r.showInFooter,
        children: [],
      });
    }
    const roots: PublicCategory[] = [];
    for (const r of rows) {
      const node = nodes.get(r.id)!;
      if (!r.parentId) roots.push(node);
      else nodes.get(r.parentId)?.children.push(node);
    }
    return roots;
  }
}

function publicCategoryText(value: string | null) {
  return value ? cleanHtml(value).trim() || null : null;
}
