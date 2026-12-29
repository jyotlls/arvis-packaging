import { z } from "zod";
import {
  cleanHtml,
  safeUrl,
  slugSchema,
  toUpdateSchema,
} from "../../common/zod";

// Fields use null to clear a value on PATCH; "" is treated like null.
const blankToNull = (v: unknown) => (v === "" ? null : v);

const clearableText = (max: number) =>
  z.preprocess(blankToNull, z.string().trim().max(max).nullable().optional());

const clearableUrl = z.preprocess(blankToNull, safeUrl.nullable().optional());

const optionalSlug = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  slugSchema.optional(),
);

const name = z.string().trim().min(1).max(200);
const sortOrder = z.number().int().min(0).max(1_000_000);

export const reorderSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(5000),
});

export const seriesValueSchema = z.object({
  name: z.string().trim().min(1).max(120),
  previewImage: z.preprocess(
    (value) => value === "" ? null : value,
    safeUrl.refine((url) => /^(\/|https?:\/\/)/i.test(url), "Enter an image URL").nullable(),
  ),
  isActive: z.boolean(),
  sortOrder,
  colorHex: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
});
export type SeriesValueInput = z.infer<typeof seriesValueSchema>;
export const seriesStatusSchema = reorderSchema.extend({ isActive: z.boolean() });

export const deleteProductsSchema = z.union([
  z.strictObject({ ids: z.array(z.string().uuid()).min(1) }),
  z.strictObject({ all: z.literal(true) }),
]);
export type DeleteProductsInput = z.infer<typeof deleteProductsSchema>;
export const productStatusSchema = z.object({
  selection: deleteProductsSchema,
  isActive: z.boolean(),
});
export type ProductStatusInput = z.infer<typeof productStatusSchema>;

// ---- categories ----

const categorySpecification = z.preprocess(
  (value) => (typeof value === "string" ? blankToNull(value.trim()) : value),
  z.string().max(200).nullable().optional(),
);

const categoryRichText = z.preprocess(
  blankToNull,
  z.string().trim().max(16_000).transform((value) => {
    const html = cleanHtml(value).trim();
    return /^(?:<p>(?:\s|<br\s*\/?>|&nbsp;)*<\/p>\s*)*$/.test(html) ? null : html;
  }).nullable().optional(),
);

const categoryFields = {
  name,
  slug: optionalSlug,
  parentId: z.string().uuid().nullable().optional(),
  image: clearableUrl,
  imageAlt: clearableText(200),
  description: clearableText(2000),
  sortOrder: sortOrder.optional(),
  isActive: z.boolean().optional(),
  showInFooter: z.boolean().optional(),
  thickness: categorySpecification,
  pcsPerBox: categorySpecification,
  coverageArea: categorySpecification,
  technicalSpecification: categoryRichText,
  packingDetails: categoryRichText,
  metaTitle: clearableText(200),
  metaKeywords: clearableText(500),
  metaDescription: clearableText(500),
};

export const createCategorySchema = z.object(categoryFields);
export const updateCategorySchema = toUpdateSchema(z.object(categoryFields));
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

// ---- attributes ----

export const ATTRIBUTE_TYPES = [
  "SELECT",
  "TEXT",
  "NUMBER",
  "COLOR_SWATCH",
  "BOOLEAN",
] as const;

const attributeValueInput = z.object({
  id: z.string().uuid().optional(),
  value: z.string().trim().min(1).max(200),
  colorHex: z.preprocess(
    blankToNull,
    z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Must be a #RRGGBB colour")
      .nullable()
      .optional(),
  ),
  sortOrder: sortOrder.optional(),
});
export type AttributeValueInput = z.infer<typeof attributeValueInput>;

const attributeFields = {
  name,
  slug: optionalSlug,
  type: z.enum(ATTRIBUTE_TYPES),
  unit: clearableText(40),
  isFilterable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isVariantOption: z.boolean().optional(),
  isRequired: z.boolean().optional(),
  sortOrder: sortOrder.optional(),
  values: z.array(attributeValueInput).max(500).optional(),
};

export const createAttributeSchema = z.object(attributeFields);
export const updateAttributeSchema = toUpdateSchema(z.object(attributeFields));
export type CreateAttributeInput = z.infer<typeof createAttributeSchema>;
export type UpdateAttributeInput = z.infer<typeof updateAttributeSchema>;

// ---- products ----

const specSchema = z.object({
  attributeId: z.string().uuid(),
  attributeValueId: z.string().uuid().nullable().optional(),
  customValue: z.preprocess(
    blankToNull,
    z.string().trim().max(500).nullable().optional(),
  ),
});
export type SpecInput = z.infer<typeof specSchema>;

const productFields = {
  name,
  slug: optionalSlug,
  shortDescription: clearableText(500),
  description: z.preprocess(
    blankToNull,
    z.string().max(200_000).transform(cleanHtml).nullable().optional(),
  ),
  coverImage: safeUrl,
  coverAlt: clearableText(200),
  mainImages: z.array(safeUrl).min(1).max(30).optional(),
  previewImage: clearableUrl,
  galleryImages: z
    .array(
      z.object({
        url: safeUrl,
        alt: z.preprocess(blankToNull, z.string().trim().max(200).nullish()),
      }),
    )
    .max(30)
    .optional(),
  videoType: z.enum(["NONE", "EMBED_URL", "DIRECT_UPLOAD"]).optional(),
  videoSource: clearableUrl,
  pdfCatalogue: clearableUrl,
  hasVariants: z.boolean().optional(),
  metaTitle: clearableText(200),
  metaKeywords: clearableText(500),
  metaDescription: clearableText(320),
  isActive: z.boolean().optional(),
  sortOrder: sortOrder.optional(),
  categoryIds: z.array(z.string().uuid()).max(200).optional(),
  categoryPath: z.array(z.string().uuid()).min(2).max(3).optional(),
  specs: z.array(specSchema).max(300).optional(),
};

export const createProductSchema = z.object({
  ...productFields,
  mainImageFilename: z.string().trim().min(1).max(255).optional(),
}).refine((input) => !input.mainImageFilename || !!input.categoryPath, {
  path: ["categoryPath"],
  message: "Select the product category hierarchy",
});
export const updateProductSchema = toUpdateSchema(z.object(productFields));
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const createProductsFromImagesSchema = z.object({
  categoryPath: productFields.categoryPath.unwrap(),
  specs: productFields.specs,
  images: z.array(z.object({
    filename: z.string().trim().min(1).max(255),
    url: safeUrl,
  })).min(1).max(200),
});
export type CreateProductsFromImagesInput = z.infer<typeof createProductsFromImagesSchema>;

export const saveVariantsSchema = z.object({
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        sku: z.string().trim().min(1).max(100),
        title: clearableText(200),
        price: z.number().min(0).max(99_999_999.99).nullable().optional(),
        image: clearableUrl,
        isActive: z.boolean().optional(),
        attributeValueIds: z.array(z.string().uuid()).max(50),
      }),
    )
    .max(1000),
});
export type SaveVariantsInput = z.infer<typeof saveVariantsSchema>;

const VIDEO_HOSTS = [
  "youtube.com",
  "youtu.be",
  "vimeo.com",
  "mediadelivery.net",
  "b-cdn.net",
];

/** Returns an error message, or null when the video settings are consistent. */
export function videoError(
  type: string,
  source: string | null | undefined,
): string | null {
  if (type === "NONE") return null;
  if (!source) return "videoSource is required for this video type";
  if (type === "DIRECT_UPLOAD") return null;
  try {
    const url = new URL(source);
    const host = url.hostname.toLowerCase();
    const allowed =
      /^https?:$/.test(url.protocol) &&
      VIDEO_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
    return allowed
      ? null
      : "Embed URL must be from YouTube, Vimeo or Bunny (mediadelivery.net / b-cdn.net)";
  } catch {
    return "videoSource must be a full URL";
  }
}
