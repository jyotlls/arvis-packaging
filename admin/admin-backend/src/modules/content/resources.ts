import { z } from "zod";
import type { ResourceConfig } from "../../common/crud/crud.types";
import {
  nullText,
  nullUrl,
  optText,
  safeUrl,
  slugSchema,
} from "../../common/zod";

const status = z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]);
const sortOrder = z.number().int().min(0).max(100_000).default(0);
const isActive = z.boolean().default(true);
const slug = z.preprocess(
  (v) => (v === "" ? undefined : v),
  slugSchema.optional(),
);
const publishedOnly = { status: "PUBLISHED" };
const bySort = { sortOrder: "asc" } as const;

const imageRef = z.object({ url: safeUrl, alt: optText(200) });

const JSON_LD = (v: string) => {
  try {
    JSON.parse(v);
    return true;
  } catch {
    return false;
  }
};
const jsonLd = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.string().max(50_000).refine(JSON_LD, "Must be valid JSON").optional(),
);

/** Fixed page identifiers from the reference spec; any CMS page slug is accepted too. */
export const SEO_PAGE_HINTS = [
  "home",
  "about",
  "contact",
  "products",
  "product-details",
  "blogs",
  "blog-details",
  "news-events",
  "gallery",
  "inquiry",
];

/** Simple modules that need nothing beyond list/get/create/update/delete (+ optional public read). */
export const RESOURCES: ResourceConfig[] = [
  {
    path: "services",
    model: "service",
    tag: "services",
    feature: "services",
    search: ["title", "summary"],
    filters: ["status"],
    orderBy: [bySort, { createdAt: "desc" }],
    slug: { from: "title" },
    html: ["content"],
    reorderable: true,
    schema: z.object({
      title: z.string().trim().min(1).max(200),
      slug,
      summary: nullText(500),
      content: z.string().max(200_000).optional(),
      icon: nullText(80),
      coverMedia: nullUrl,
      gallery: z.array(imageRef).max(30).default([]),
      status: status.default("DRAFT"),
      sortOrder,
      seoTitle: nullText(200),
      seoDesc: nullText(320),
    }),
    public: { path: "services", where: publishedOnly, orderBy: bySort },
  },
  {
    path: "sliders",
    model: "slider",
    tag: "sliders",
    feature: "sliders",
    search: ["title"],
    filters: ["isActive"],
    orderBy: [bySort, { createdAt: "desc" }],
    reorderable: true,
    bulkDelete: true,
    bulkStatus: true,
    schema: z.object({
      title: nullText(255),
      description: nullText(1000),
      imageUrl: safeUrl,
      imageAlt: nullText(255),
      redirectUrl: nullUrl,
      sortOrder,
      isActive,
    }),
    public: {
      path: "sliders",
      where: { isActive: true },
      orderBy: bySort,
      lookupBy: false,
    },
  },
  {
    path: "catalogs",
    model: "catalog",
    tag: "catalogs",
    feature: "catalogs",
    listWhere: ({ categoryId }) => {
      const result = z.uuid().safeParse(categoryId);
      if (!result.success) return {};
      const id = result.data;
      return {
        category: { OR: [{ id }, { path: { contains: `/${id}/` } }, { path: { startsWith: `${id}/` } }] },
      };
    },
    search: ["title"],
    filters: ["isActive"],
    orderBy: [bySort, { createdAt: "desc" }],
    reorderable: true,
    bulkDelete: true,
    bulkStatus: true,
    schema: z.object({
      title: z.string().trim().min(1).max(255),
      coverImage: safeUrl,
      categoryId: z.uuid().nullable().optional(),
      coverAlt: nullText(255),
      pdfFile: safeUrl,
      fileSizeKb: z.number().int().min(0).optional(),
      redirectUrl: nullUrl,
      sortOrder,
      isActive,
    }),
    public: {
      path: "catalogs",
      where: { isActive: true },
      orderBy: bySort,
      lookupBy: false,
    },
  },
  {
    path: "gallery-albums",
    model: "galleryAlbum",
    tag: "gallery",
    feature: "gallery",
    search: ["name"],
    filters: ["isActive"],
    orderBy: [bySort, { createdAt: "desc" }],
    slug: { from: "name" },
    reorderable: true,
    include: { _count: { select: { images: true } } },
    schema: z.object({
      name: z.string().trim().min(1).max(200),
      slug,
      description: nullText(1000),
      coverImage: nullUrl,
      sortOrder,
      isActive,
    }),
    public: {
      path: "gallery/albums",
      where: { isActive: true },
      orderBy: bySort,
      include: { images: { where: { isActive: true }, orderBy: bySort } },
    },
  },
  {
    path: "gallery-images",
    model: "galleryImage",
    tag: "gallery",
    feature: "gallery",
    search: ["caption", "alt"],
    filters: ["albumId", "isActive"],
    orderBy: [bySort, { createdAt: "desc" }],
    reorderable: true,
    bulkDelete: true,
    bulkStatus: true,
    schema: z.object({
      albumId: z.preprocess(
        (v) => (v === "" ? null : v),
        z.uuid().nullable().optional(),
      ),
      imageUrl: safeUrl,
      alt: optText(255),
      caption: nullText(500),
      sortOrder,
      isActive,
    }),
    public: {
      path: "gallery/images",
      where: { isActive: true },
      orderBy: bySort,
      lookupBy: false,
    },
  },
  {
    path: "testimonials",
    model: "testimonial",
    tag: "testimonials",
    feature: "testimonials",
    search: ["author", "company", "quote"],
    filters: ["status"],
    orderBy: { createdAt: "desc" },
    schema: z.object({
      author: z.string().trim().min(1).max(200),
      company: nullText(200),
      quote: z.string().trim().min(1).max(2000),
      rating: z.number().int().min(1).max(5).nullable().optional(),
      status: status.default("DRAFT"),
    }),
    public: { path: "testimonials", where: publishedOnly, lookupBy: false },
  },
  {
    path: "redirects",
    model: "redirect",
    tag: "redirects",
    feature: "redirects",
    search: ["fromPath", "toPath"],
    filters: ["isActive"],
    bulkDelete: true,
    bulkStatus: true,
    orderBy: { createdAt: "desc" },
    schema: z.object({
      // Site-relative source path only ("/old-page"); "//host" would be an open redirect source.
      fromPath: z
        .string()
        .trim()
        .max(500)
        .regex(
          /^\/(?!\/)[^\s?#]*$/,
          "Must start with / and contain no spaces, ? or #",
        )
        .refine((v) => v !== "/", "The home page cannot be redirected"),
      toPath: safeUrl,
      permanent: z.boolean().default(true),
      isActive,
    }),
    public: {
      path: "redirects",
      where: { isActive: true },
      select: { fromPath: true, toPath: true, permanent: true },
      lookupBy: false,
    },
  },
  {
    path: "blog-categories",
    model: "blogCategory",
    tag: "blog",
    feature: "blog_categories",
    search: ["name"],
    filters: ["isActive"],
    orderBy: [bySort, { name: "asc" }],
    slug: { from: "name" },
    reorderable: true,
    include: { _count: { select: { posts: true } } },
    schema: z.object({
      name: z.string().trim().min(1).max(200),
      slug,
      description: nullText(1000),
      sortOrder,
      isActive,
    }),
    public: {
      path: "blog-categories",
      where: { isActive: true },
      orderBy: bySort,
    },
  },
  {
    path: "contact-locations",
    model: "publicContact",
    tag: "contact",
    feature: "contact_details",
    filters: ["type"],
    orderBy: { type: "asc" },
    schema: z.object({
      type: z.enum(["HEAD_OFFICE", "BRANCH", "SALES", "SUPPORT"]),
      phones: z.array(z.string().trim().min(3).max(30)).max(10).default([]),
      emails: z.array(z.email()).max(10).default([]),
      whatsapps: z.array(z.string().trim().min(3).max(30)).max(10).default([]),
      mapUrl: nullUrl,
      showMap: z.boolean().default(false),
      address: nullText(1000),
    }),
    public: {
      path: "contact-locations",
      where: {},
      orderBy: { type: "asc" },
      lookupBy: "type",
    },
  },
  {
    path: "seo/pages",
    model: "pageMeta",
    tag: "seo",
    feature: "seo",
    search: ["page", "title"],
    sortable: ["page", "updatedAt"],
    orderBy: { page: "asc" },
    schema: z.object({
      page: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .regex(
          /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/,
          "Lower-case letters, numbers, - and / only",
        ),
      title: nullText(255),
      keywords: nullText(1000),
      description: nullText(500),
      pageSchema: jsonLd,
      breadcrumbSchema: jsonLd,
      ogImage: nullUrl,
    }),
    public: {
      path: "seo/pages",
      where: {},
      orderBy: { page: "asc" },
      lookupBy: "page",
    },
  },
];
