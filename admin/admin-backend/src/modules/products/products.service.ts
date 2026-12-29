import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { StorageService } from "../../infrastructure/storage/storage.service";
import { cleanUnusedImages } from "../../infrastructure/storage/media-references";
import type { FeatureFlags } from "../../common/features/feature-defs";
import { slugify } from "../../common/zod";
import { FeaturesService } from "../features/features.service";
import {
  type CreateProductInput,
  type CreateProductsFromImagesInput,
  type DeleteProductsInput,
  type ProductStatusInput,
  type SaveVariantsInput,
  type SpecInput,
  type UpdateProductInput,
  videoError,
} from "./products.schemas";
import { uniqueSlug } from "./products.util";

const fullInclude = {
  categories: {
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  },
  attributeValues: {
    include: {
      attribute: {
        select: {
          id: true,
          name: true,
          slug: true,
          type: true,
          unit: true,
          sortOrder: true,
        },
      },
      attributeValue: {
        select: { id: true, value: true, colorHex: true, sortOrder: true },
      },
    },
  },
  variants: {
    orderBy: [{ createdAt: "asc" }, { sku: "asc" }],
    include: {
      values: {
        include: {
          attributeValue: {
            select: {
              id: true,
              value: true,
              colorHex: true,
              attribute: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductInclude;

type FullProduct = Prisma.ProductGetPayload<{ include: typeof fullInclude }>;

const num = (d: Prisma.Decimal | null) => (d === null ? null : d.toNumber());

const SORTABLE = ["createdAt", "updatedAt", "sortOrder", "name"];
const filenameStem = (filename: string) => filename.replace(/\.[^.]+$/, "");
const filenameSlug = (filename: string) =>
  slugify(filenameStem(filename)).slice(0, 180).replace(/-+$/, "") || "product";
const productImages = {
  coverImage: true,
  mainImages: true,
  previewImage: true,
  galleryImages: true,
} satisfies Prisma.ProductSelect;

function galleryUrls(images: Prisma.JsonValue): string[] {
  if (!Array.isArray(images)) return [];
  return images.flatMap((image) => {
    if (typeof image === "string") return [image];
    if (image && typeof image === "object" && "url" in image && typeof image.url === "string") {
      return [image.url];
    }
    return [];
  });
}

const asInt = (v: unknown, fallback: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : fallback;
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const meta = (total: number, page: number, limit: number) => ({
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
    private readonly storage: StorageService,
  ) {}

  // ---- presentation ----

  private presentVariants(p: FullProduct, onlyActive: boolean) {
    return p.variants
      .filter((v) => !onlyActive || v.isActive)
      .map((v) => ({
        id: v.id,
        sku: v.sku,
        title: v.title,
        price: num(v.price),
        image: v.image,
        isActive: v.isActive,
        attributeValueIds: v.values.map((x) => x.attributeValueId),
        values: v.values.map((x) => ({
          attributeValue: {
            id: x.attributeValue.id,
            value: x.attributeValue.value,
            colorHex: x.attributeValue.colorHex,
          },
          attribute: x.attributeValue.attribute,
        })),
      }));
  }

  private presentFull(
    p: FullProduct,
    flags: FeatureFlags,
    publicView: boolean,
  ) {
    const { categories, attributeValues, variants: _variants, ...base } = p;
    const out: Record<string, unknown> = { ...base };
    if (flags.categories) out.categories = categories;
    if (flags.attributes) {
      if (publicView) {
        const groups = new Map<
          string,
          {
            attribute: {
              id: string;
              name: string;
              slug: string;
              type: string;
              unit: string | null;
            };
            order: number;
            values: {
              id: string | null;
              value: string;
              colorHex: string | null;
            }[];
          }
        >();
        for (const s of attributeValues) {
          const value = s.attributeValue
            ? {
                id: s.attributeValue.id,
                value: s.attributeValue.value,
                colorHex: s.attributeValue.colorHex,
              }
            : { id: null, value: s.customValue ?? "", colorHex: null };
          const g = groups.get(s.attributeId) ?? {
            attribute: {
              id: s.attribute.id,
              name: s.attribute.name,
              slug: s.attribute.slug,
              type: s.attribute.type,
              unit: s.attribute.unit,
            },
            order: s.attribute.sortOrder,
            values: [],
          };
          g.values.push(value);
          groups.set(s.attributeId, g);
        }
        out.specs = [...groups.values()]
          .sort((a, b) => a.order - b.order)
          .map(({ order: _o, ...g }) => g);
      } else {
        out.attributeValues = attributeValues.map((s) => ({
          id: s.id,
          attributeId: s.attributeId,
          attributeValueId: s.attributeValueId,
          customValue: s.customValue,
          attribute: {
            id: s.attribute.id,
            name: s.attribute.name,
            type: s.attribute.type,
            unit: s.attribute.unit,
          },
          attributeValue: s.attributeValue
            ? {
                id: s.attributeValue.id,
                value: s.attributeValue.value,
                colorHex: s.attributeValue.colorHex,
              }
            : null,
        }));
      }
    }
    if (flags.variants) out.variants = this.presentVariants(p, publicView);
    return out;
  }

  // ---- admin ----

  async list(query: Record<string, unknown>) {
    const flags = await this.features.effective();
    const page = asInt(query.page, 1, 100_000);
    const limit = asInt(query.limit, 20, 1000);

    const where: Prisma.ProductWhereInput = {};
    const term = str(query.search);
    if (term) {
      where.OR = ["name", "slug", "shortDescription"].map((f) => ({
        [f]: { contains: term },
      }));
    }
    const categoryId = str(query.categoryId);
    if (categoryId && flags.categories) {
      const category = await this.prisma.productCategory.findUnique({
        where: { id: categoryId },
        select: { path: true },
      });
      where.categories = {
        some: category?.path ? { path: { startsWith: category.path } } : { id: categoryId },
      };
    }
    if (query.isActive === "true" || query.isActive === "false")
      where.isActive = query.isActive === "true";
    const selectedValues = [...new Set(str(query.attributeValues).split(",").filter(Boolean))].slice(0, 300);
    if (flags.attributes && selectedValues.length) {
      const values = await this.prisma.attributeValue.findMany({
        where: { id: { in: selectedValues }, isActive: true, attribute: { isActive: true } },
        select: { id: true, attributeId: true, value: true },
      });
      where.AND = values.length === selectedValues.length
        ? values.map(({ id, attributeId, value }) => ({
          attributeValues: { some: { attributeId, OR: [{ attributeValueId: id }, { customValue: value }] } },
        }))
        : [{ id: { in: [] } }];
    }

    const [field, dir] = str(query.sort).split(":");
    const orderBy: Prisma.ProductOrderByWithRelationInput[] = SORTABLE.includes(
      field,
    )
      ? [{ [field]: dir === "asc" ? "asc" : "desc" }, { id: "asc" }]
      : [{ sortOrder: "asc" }, { createdAt: "desc" }, { id: "asc" }];

    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        omit: { description: true },
        include: {
          categories: {
            select: { id: true, name: true },
            orderBy: { path: "asc" },
          },
          _count: { select: { variants: true } },
          attributeValues: {
            where: { attribute: { isActive: true } },
            select: {
              attributeId: true,
              attribute: { select: { name: true } },
              attributeValue: { select: { value: true } },
              customValue: true,
            },
            orderBy: [{ attribute: { sortOrder: "asc" } }, { attribute: { name: "asc" } }],
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const items = rows.map(({ categories, _count, attributeValues, ...p }) => ({
      ...p,
      relatedImageCount: galleryUrls(p.galleryImages).filter((url) => url.trim()).length,
      ...(flags.categories && { categories }),
      ...(flags.variants && { variantCount: _count.variants }),
      ...(flags.attributes && {
        attributeValues: attributeValues.map(({ attributeId, attribute, attributeValue, customValue }) => ({
          attributeId,
          name: attribute.name,
          value: attributeValue?.value ?? customValue ?? "",
        })),
      }),
    }));
    return { items, meta: meta(total, page, limit) };
  }

  private async loadFull(where: Prisma.ProductWhereInput) {
    return this.prisma.product.findFirst({ where, include: fullInclude });
  }

  async get(id: string) {
    const [p, flags] = await Promise.all([
      this.loadFull({ id }),
      this.features.effective(),
    ]);
    if (!p) throw new NotFoundException("Product not found");
    return this.presentFull(p, flags, false);
  }

  private async validateSpecs(specs: SpecInput[]) {
    const seen = new Set<string>();
    for (const s of specs) {
      const hasValue = !!s.attributeValueId;
      const hasCustom = !!s.customValue;
      if (hasValue === hasCustom)
        throw new BadRequestException(
          "Each spec needs exactly one of attributeValueId or customValue",
        );
      const key = `${s.attributeId}:${s.attributeValueId ?? s.customValue}`;
      if (seen.has(key)) throw new BadRequestException("Duplicate spec entry");
      seen.add(key);
    }
    const attributeIds = [...new Set(specs.map((s) => s.attributeId))];
    const attributes = await this.prisma.attribute.findMany({
      where: { id: { in: attributeIds } },
      select: { id: true, name: true, type: true },
    });
    if (attributes.length !== attributeIds.length)
      throw new BadRequestException("Unknown attribute in specs");
    const types = new Map(attributes.map((a) => [a.id, a]));

    const valueIds = specs.flatMap((s) =>
      s.attributeValueId ? [s.attributeValueId] : [],
    );
    if (valueIds.length) {
      const values = await this.prisma.attributeValue.findMany({
        where: { id: { in: valueIds } },
        select: { id: true, attributeId: true },
      });
      const owner = new Map(values.map((v) => [v.id, v.attributeId]));
      for (const s of specs) {
        if (
          s.attributeValueId &&
          owner.get(s.attributeValueId) !== s.attributeId
        )
          throw new BadRequestException(
            "A spec value does not belong to its attribute",
          );
      }
    }
    for (const s of specs) {
      const attr = types.get(s.attributeId)!;
      if (
        s.customValue &&
        attr.type === "NUMBER" &&
        !Number.isFinite(Number(s.customValue))
      )
        throw new BadRequestException(`${attr.name} must be a number`);
      if (
        s.customValue &&
        attr.type === "BOOLEAN" &&
        !["true", "false"].includes(s.customValue)
      )
        throw new BadRequestException(`${attr.name} must be true or false`);
    }
  }

  private async assertRequiredSpecs(
    attributeIds: Set<string>,
    skipVariantOptions: boolean,
  ) {
    const required = await this.prisma.attribute.findMany({
      where: {
        isRequired: true,
        isActive: true,
        ...(skipVariantOptions && { isVariantOption: false }),
      },
      select: { id: true, name: true },
      orderBy: { sortOrder: "asc" },
    });
    const missing = required.filter((a) => !attributeIds.has(a.id));
    if (missing.length)
      throw new BadRequestException(
        `Missing required specifications: ${missing.map((m) => m.name).join(", ")}`,
      );
  }

  private async validateCategoryPath([main, sub, child]: string[]) {
    const categories = await this.prisma.productCategory.findMany({
      where: { OR: [{ id: main }, { parentId: main }, { parentId: sub }] },
      select: { id: true, parentId: true },
    });
    if (
      !categories.some((c) => c.id === main && c.parentId === null) ||
      !categories.some((c) => c.id === sub && c.parentId === main)
    ) {
      throw new BadRequestException("Select a main category and its subcategory");
    }
    const children = categories.filter((c) => c.parentId === sub);
    if ((child || children.length) && !children.some((c) => c.id === child)) {
      throw new BadRequestException("Select a sub-subcategory");
    }
  }

  private async save(
    existing: FullProduct | null,
    input: CreateProductInput | UpdateProductInput,
  ) {
    const flags = await this.features.effective();
    if ((input.categoryIds !== undefined || input.categoryPath) && !flags.categories)
      throw new BadRequestException("Product categories are disabled");
    if (input.specs !== undefined && !flags.attributes)
      throw new BadRequestException("Product attributes are disabled");

    let categoryIds = input.categoryIds
      ? [...new Set(input.categoryIds)]
      : undefined;
    if (categoryIds?.length) {
      const found = await this.prisma.productCategory.count({
        where: { id: { in: categoryIds } },
      });
      if (found !== categoryIds.length)
        throw new BadRequestException("Unknown category in categoryIds");
    }
    if (input.categoryPath) {
      await this.validateCategoryPath(input.categoryPath);
      categoryIds = input.categoryPath;
    }
    if (input.specs) await this.validateSpecs(input.specs);

    const videoType = input.videoType ?? existing?.videoType ?? "NONE";
    let videoSource =
      input.videoSource !== undefined
        ? input.videoSource
        : (existing?.videoSource ?? null);
    const touchesVideo =
      !existing ||
      input.videoType !== undefined ||
      input.videoSource !== undefined;
    if (touchesVideo) {
      const err = videoError(videoType, videoSource);
      if (err) throw new BadRequestException(err);
    }
    if (videoType === "NONE") videoSource = null;

    const filename = "mainImageFilename" in input ? input.mainImageFilename : undefined;
    const isActive = input.isActive ?? existing?.isActive ?? true;
    const hasVariants = input.hasVariants ?? existing?.hasVariants ?? false;
    if (flags.attributes && isActive && input.specs) {
      await this.assertRequiredSpecs(
        new Set(input.specs.map((s) => s.attributeId)),
        hasVariants && flags.variants,
      );
    }

    let slug: string | undefined;
    // A slug only has to be unique within the size a design sits in. The public URL is
    // /<collection>/<size>/<design> and publicGet() already scopes its lookup to that size,
    // so two collections may both hold a design called IMPALA. Checking globally instead
    // was what produced slugs like "impala-2" and "colarado-white-3".
    const scopeIds = categoryIds?.length
      ? categoryIds
      : (existing?.categories.map((c) => c.id) ?? []);
    const taken = async (candidate: string) =>
      !!(await this.prisma.product.findFirst({
        where: {
          slug: candidate,
          ...(existing && { NOT: { id: existing.id } }),
          // No categories yet (product created before being filed): fall back to a global
          // check, which is the old behaviour and still never produces a clashing URL.
          ...(scopeIds.length && { categories: { some: { id: { in: scopeIds } } } }),
        },
        select: { id: true },
      }));
    if (!existing) {
      const base = filename
        ? filenameSlug(filename)
        : input.slug ?? slugify(input.name ?? "");
      if (!base)
        throw new BadRequestException("slug could not be generated, enter one");
      slug = await uniqueSlug(taken, base, false);
    } else if (input.slug && input.slug !== existing.slug) {
      slug = await uniqueSlug(taken, input.slug, true);
    }

    const coverImage = input.mainImages?.[0] ?? input.coverImage;
    const existingImages = Array.isArray(existing?.mainImages)
      ? existing.mainImages.filter((image): image is string =>
          typeof image === "string" &&
          image !== existing.coverImage &&
          image !== coverImage,
        )
      : [];
    const mainImages = input.mainImages ?? (
      coverImage === undefined ? undefined : [coverImage, ...existingImages].slice(0, 30)
    );
    const data = {
      ...(slug && { slug }),
      ...(input.name !== undefined && { name: input.name }),
      ...(input.shortDescription !== undefined && {
        shortDescription: input.shortDescription,
      }),
      ...(input.description !== undefined && {
        description: input.description,
      }),
      ...(coverImage !== undefined && { coverImage }),
      ...(input.coverAlt !== undefined && { coverAlt: input.coverAlt }),
      ...(mainImages !== undefined && { mainImages }),
      ...(input.previewImage !== undefined && { previewImage: input.previewImage }),
      ...(input.galleryImages !== undefined && {
        galleryImages: input.galleryImages.map((g) => ({
          url: g.url,
          ...(g.alt && { alt: g.alt }),
        })) as Prisma.InputJsonValue,
      }),
      videoType,
      videoSource,
      ...(input.pdfCatalogue !== undefined && {
        pdfCatalogue: input.pdfCatalogue,
      }),
      hasVariants,
      ...(input.metaTitle !== undefined && { metaTitle: input.metaTitle }),
      ...(input.metaKeywords !== undefined && {
        metaKeywords: input.metaKeywords,
      }),
      ...(input.metaDescription !== undefined && {
        metaDescription: input.metaDescription,
      }),
      isActive,
      ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
    };

    const specRows = (productId: string) =>
      (input.specs ?? []).map((s) => ({
        productId,
        attributeId: s.attributeId,
        attributeValueId: s.attributeValueId || null,
        customValue: s.attributeValueId ? null : (s.customValue ?? null),
      }));

    const id = await this.prisma.$transaction(async (tx) => {
      let productId: string;
      if (existing) {
        productId = existing.id;
        await tx.product.update({
          where: { id: productId },
          data: {
            ...data,
            ...(categoryIds && {
              categories: { set: categoryIds.map((c) => ({ id: c })) },
            }),
          },
        });
      } else {
        const created = await tx.product.create({
          data: {
            ...data,
            name: input.name!,
            slug: slug!,
            coverImage: coverImage!,
            ...(categoryIds && {
              categories: { connect: categoryIds.map((c) => ({ id: c })) },
            }),
          },
        });
        productId = created.id;
      }
      if (input.specs) {
        await tx.productAttributeValue.deleteMany({ where: { productId } });
        await tx.productAttributeValue.createMany({
          data: specRows(productId),
        });
      }
      return productId;
    });
    return this.get(id);
  }

  create(input: CreateProductInput) {
    return this.save(null, input);
  }

  async createFromImages({ categoryPath, images, specs }: CreateProductsFromImagesInput) {
    const flags = await this.features.effective();
    if (!flags.categories)
      throw new BadRequestException("Product categories are disabled");
    if (specs) {
      if (!flags.attributes) throw new BadRequestException("Product attributes are disabled");
      await this.validateSpecs(specs);
      await this.assertRequiredSpecs(new Set(specs.map(({ attributeId }) => attributeId)), false);
    }
    await this.validateCategoryPath(categoryPath);
    const entries = images.map((image) => ({ ...image, base: filenameSlug(image.filename) }));
    const bases = [...new Set(entries.map(({ base }) => base))];

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.product.findMany({
        where: {
          OR: bases.flatMap((base) => [
            { slug: base },
            { slug: { startsWith: `${base}-` } },
          ]),
          // Same rule as save(): only designs already filed under this size can block a
          // slug, so uploading a design name another collection uses keeps the clean slug.
          ...(categoryPath.length && {
            categories: { some: { id: { in: categoryPath } } },
          }),
        },
        select: { slug: true },
      });
      const reserved = new Set(existing.map(({ slug }) => slug.toLowerCase()));
      const maxAttempts = reserved.size + images.length;
      const data: (Prisma.ProductCreateManyInput & { id: string })[] = [];
      for (const { filename, url, base } of entries) {
        const slug = await uniqueSlug(async (candidate) => reserved.has(candidate), base, false, maxAttempts);
        reserved.add(slug);
        data.push({
          id: randomUUID(),
          name: (filenameStem(filename).trim() || "Product").slice(0, 200),
          slug,
          coverImage: url,
          mainImages: [url],
        });
      }
      await tx.product.createMany({ data });
      const products = data.map(({ id }) => ({ id }));
      if (specs?.length) {
        for (let index = 0; index < products.length; index += 20) {
          await tx.productAttributeValue.createMany({
            data: products.slice(index, index + 20).flatMap(({ id: productId }) => specs.map((spec) => ({
              productId,
              attributeId: spec.attributeId,
              attributeValueId: spec.attributeValueId ?? null,
              customValue: spec.attributeValueId ? null : (spec.customValue ?? null),
            }))),
          });
        }
      }
      for (const id of categoryPath) {
        await tx.productCategory.update({
          where: { id },
          data: { products: { connect: products } },
          select: { id: true },
        });
      }
      return products;
    }, { timeout: 30_000 });
  }

  async update(id: string, input: UpdateProductInput) {
    const existing = await this.loadFull({ id });
    if (!existing) throw new NotFoundException("Product not found");
    const saved = await this.save(existing, input);
    if (input.galleryImages !== undefined) {
      const retained = this.imageKeys(input.galleryImages.map(({ url }) => url));
      const removed = this.imageKeys(galleryUrls(existing.galleryImages));
      for (const key of retained) removed.delete(key);
      await cleanUnusedImages(this.prisma, this.storage, removed);
    }
    return saved;
  }

  async remove(id: string) {
    const { deleted } = await this.removeMany({ ids: [id] });
    if (!deleted) throw new NotFoundException("Product not found");
  }

  async setStatus({ selection, isActive }: ProductStatusInput) {
    const { count } = await this.prisma.product.updateMany({
      where: {
        ...("ids" in selection && { id: { in: selection.ids } }),
        isActive: !isActive,
      },
      data: { isActive },
    });
    return { updated: count };
  }

  async removeMany(input: DeleteProductsInput) {
    const { deleted, products } = await this.prisma.$transaction(async (tx) => {
      const where = "ids" in input ? { id: { in: [...new Set(input.ids)] } } : {};
      const products = await tx.product.findMany({
        where,
        select: { id: true, ...productImages },
      });
      const { count: deleted } = await tx.product.deleteMany({
        where: { id: { in: products.map(({ id }) => id) } },
      });
      return { deleted, products };
    });

    const keys = this.imageKeys(products.flatMap((product) => [
      product.coverImage,
      product.previewImage,
      ...galleryUrls(product.mainImages),
      ...galleryUrls(product.galleryImages),
    ]));
    return { deleted, cleanupFailures: await cleanUnusedImages(this.prisma, this.storage, keys) };
  }

  private imageKeys(urls: (string | null)[]) {
    const keys = new Set<string>();
    for (const url of urls) {
      const key = url && this.storage.uploadKeyFor(url);
      if (key && /\.(?:jpe?g|png|webp|avif|svg|gif|bmp|ico)$/i.test(key)) keys.add(key);
    }
    return keys;
  }

  async reorder(ids: string[]) {
    const unique = [...new Set(ids)];
    const found = await this.prisma.product.count({
      where: { id: { in: unique } },
    });
    if (found !== unique.length)
      throw new BadRequestException("Unknown product in ids");
    await this.prisma.$transaction(
      unique.map((id, sortOrder) =>
        this.prisma.product.update({ where: { id }, data: { sortOrder } }),
      ),
    );
  }

  // ---- variants ----

  async saveVariants(productId: string, input: SaveVariantsInput) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
    if (!product) throw new NotFoundException("Product not found");
    if (!product.hasVariants)
      throw new BadRequestException("This product does not use variants");

    const skus = new Set<string>();
    const combos = new Set<string>();
    for (const v of input.variants) {
      if (skus.has(v.sku))
        throw new BadRequestException(`Duplicate SKU "${v.sku}"`);
      skus.add(v.sku);
      const ids = [...new Set(v.attributeValueIds)];
      if (ids.length !== v.attributeValueIds.length)
        throw new BadRequestException(`SKU "${v.sku}" repeats a value`);
      const combo = [...ids].sort().join("|");
      if (combos.has(combo))
        throw new BadRequestException(
          `SKU "${v.sku}" has the same options as another variant`,
        );
      combos.add(combo);
    }

    const allValueIds = [
      ...new Set(input.variants.flatMap((v) => v.attributeValueIds)),
    ];
    const values = await this.prisma.attributeValue.findMany({
      where: { id: { in: allValueIds } },
      include: {
        attribute: { select: { id: true, name: true, isVariantOption: true } },
      },
    });
    if (values.length !== allValueIds.length)
      throw new BadRequestException("Unknown attribute value in variants");
    const valueMap = new Map(values.map((v) => [v.id, v]));
    for (const v of input.variants) {
      const perAttribute = new Set<string>();
      for (const valueId of v.attributeValueIds) {
        const attr = valueMap.get(valueId)!.attribute;
        if (!attr.isVariantOption)
          throw new BadRequestException(
            `${attr.name} is not a variant option attribute`,
          );
        if (perAttribute.has(attr.id))
          throw new BadRequestException(
            `SKU "${v.sku}" has more than one ${attr.name} value`,
          );
        perAttribute.add(attr.id);
      }
    }

    const byId = new Map(product.variants.map((v) => [v.id, v]));
    const bySku = new Map(product.variants.map((v) => [v.sku, v]));
    const matched = new Map<string, SaveVariantsInput["variants"][number]>();
    const fresh: SaveVariantsInput["variants"] = [];
    for (const v of input.variants) {
      let target = v.id ? byId.get(v.id) : undefined;
      if (v.id && !target)
        throw new BadRequestException(
          `Variant ${v.id} not found on this product`,
        );
      target ??= bySku.get(v.sku);
      if (target && !matched.has(target.id)) matched.set(target.id, v);
      else fresh.push(v);
    }
    const doomed = product.variants
      .filter((v) => !matched.has(v.id))
      .map((v) => v.id);

    await this.prisma.$transaction(async (tx) => {
      if (doomed.length)
        await tx.productVariant.deleteMany({ where: { id: { in: doomed } } });
      const fields = (v: SaveVariantsInput["variants"][number]) => ({
        sku: v.sku,
        title: v.title ?? null,
        price: v.price ?? null,
        image: v.image ?? null,
        isActive: v.isActive ?? true,
      });
      const links: { variantId: string; attributeValueId: string }[] = [];
      for (const [variantId, v] of matched) {
        await tx.productVariant.update({
          where: { id: variantId },
          data: fields(v),
        });
        await tx.productVariantValue.deleteMany({ where: { variantId } });
        for (const attributeValueId of v.attributeValueIds)
          links.push({ variantId, attributeValueId });
      }
      for (const v of fresh) {
        const created = await tx.productVariant.create({
          data: { productId, ...fields(v) },
        });
        for (const attributeValueId of v.attributeValueIds)
          links.push({ variantId: created.id, attributeValueId });
      }
      if (links.length)
        await tx.productVariantValue.createMany({ data: links });
    });

    const full = await this.loadFull({ id: productId });
    return this.presentVariants(full!, false);
  }

  // ---- public ----

  /** `attr[slug]=a,b` arrives either as a parsed object or as a literal "attr[slug]" key. */
  private parseAttrFilters(query: Record<string, unknown>) {
    const out = new Map<string, string[]>();
    const add = (slug: string, raw: unknown) => {
      const parts = (Array.isArray(raw) ? raw : [raw])
        .filter((x): x is string => typeof x === "string")
        .flatMap((x) => x.split(","))
        .map((x) => x.trim())
        .filter(Boolean);
      if (slug && parts.length)
        out.set(slug, [...(out.get(slug) ?? []), ...parts]);
    };
    const nested = query.attr;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      for (const [k, v] of Object.entries(nested)) add(k, v);
    }
    for (const [k, v] of Object.entries(query)) {
      const m = /^attr\[(.+)\]$/.exec(k);
      if (m) add(m[1], v);
    }
    return out;
  }

  private async publicSizeScope(category: string, size: string): Promise<Prisma.ProductWhereInput> {
    const root = { slug: category, isActive: true, parentId: null };
    const match = await this.prisma.productCategory.findFirst({
      where: {
        slug: size,
        isActive: true,
        OR: [{ parent: root }, { parent: { isActive: true, parent: root } }],
      },
      select: { id: true },
    });
    return match ? { categories: { some: { id: match.id } } } : { id: { in: [] } };
  }

  async publicList(query: Record<string, unknown>) {
    const flags = await this.features.effective();
    const page = asInt(query.page, 1, 100_000);
    const limit = asInt(query.limit, 12, 48);

    const and: Prisma.ProductWhereInput[] = [{ isActive: true }];
    const term = str(query.search);
    if (term) {
      and.push({
        OR: ["name", "slug", "shortDescription"].map((f) => ({
          [f]: { contains: term },
        })),
      });
    }

    const categorySlug = str(query.category);
    const sizeSlug = str(query.size);
    if (query.browsable === "true") {
      const root = { parentId: null, isActive: true };
      and.push(flags.categories ? {
        categories: { some: {
          isActive: true,
          OR: [
            { parent: root, children: { none: { isActive: true } } },
            { parent: { isActive: true, parent: root } },
          ],
        } },
      } : { id: { in: [] } });
    }
    if (sizeSlug) {
      and.push(categorySlug && flags.categories
        ? await this.publicSizeScope(categorySlug, sizeSlug)
        : { id: { in: [] } });
    } else if (categorySlug && flags.categories) {
      const category = await this.prisma.productCategory.findFirst({
        where: { slug: categorySlug, isActive: true },
        select: { path: true },
      });
      // An unknown category matches nothing rather than silently showing everything.
      and.push(
        category?.path
          ? { categories: { some: { path: { startsWith: category.path } } } }
          : { id: { in: [] } },
      );
    }

    if (flags.attributes) {
      const filters = this.parseAttrFilters(query);
      if (filters.size) {
        const attributes = await this.prisma.attribute.findMany({
          where: { slug: { in: [...filters.keys()] }, isFilterable: true, isActive: true },
          include: { values: { select: { id: true, value: true, isActive: true } } },
        });
        for (const attr of attributes) {
          const tokens = (filters.get(attr.slug) ?? []).map((t) =>
            t.toLowerCase(),
          );
          const ids = attr.values
            .filter(
              (v) =>
                v.isActive && (tokens.includes(v.id.toLowerCase()) ||
                tokens.includes(v.value.toLowerCase())),
            )
            .map((v) => v.id);
          const inactive = new Set(attr.values.filter((v) => !v.isActive).map((v) => v.value.toLowerCase()));
          and.push({
            attributeValues: {
              some: {
                attributeId: attr.id,
                OR: [
                  { attributeValueId: { in: ids } },
                  {
                    customValue: {
                      in: (filters.get(attr.slug) ?? []).filter((value) => !inactive.has(value.toLowerCase())),
                    },
                  },
                ],
              },
            },
          });
        }
      }
    }

    const where: Prisma.ProductWhereInput = { AND: and };
    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          shortDescription: true,
          coverImage: true,
          coverAlt: true,
          previewImage: true,
          hasVariants: true,
          categories: { select: { id: true, name: true, slug: true }, orderBy: { path: "asc" } },
          variants: { where: { isActive: true }, select: { price: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const items = rows.map(({ categories, variants, ...p }) => {
      const prices = variants
        .map((v) => num(v.price))
        .filter((x): x is number => x !== null);
      return {
        ...p,
        ...(flags.categories && { categories }),
        ...(flags.variants && {
          priceFrom: prices.length ? Math.min(...prices) : null,
        }),
      };
    });
    return { items, meta: meta(total, page, limit) };
  }

  async publicGet(slug: string, query: Record<string, unknown> = {}) {
    const flags = await this.features.effective();
    const category = str(query.category);
    const size = str(query.size);
    const scope = category || size
      ? category && size && flags.categories
        ? await this.publicSizeScope(category, size)
        : { id: { in: [] } }
      : {};
    const p = await this.loadFull({ slug, isActive: true, ...scope });
    if (!p) throw new NotFoundException("Product not found");
    return this.presentFull(p, flags, true);
  }
}
