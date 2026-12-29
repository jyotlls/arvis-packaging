import { z } from "zod";
import { PublishStatus } from "../../generated/prisma/client";
import { cleanHtml, nullText, nullUrl } from "../zod";

const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);

/** Single-segment slug (no nesting), unlike the page slugs. */
export const flatSlug = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lower-case words joined by -")
    .optional(),
);

export const isoDate = z.iso
  .datetime({ offset: true })
  .transform((s) => new Date(s));

/** Fields shared by blog posts and news/events. */
export const contentFields = {
  title: z.string().trim().min(1).max(200),
  slug: flatSlug,
  excerpt: nullText(1000),
  content: z.string().min(1).max(500_000).transform(cleanHtml),
  coverMedia: nullUrl,
  featuredAlt: nullText(300),
  ogImage: nullUrl,
  authorName: nullText(120),
  status: z.enum(PublishStatus).optional(),
  publishedAt: isoDate.optional(),
  seoTitle: nullText(200),
  seoDesc: nullText(320),
  metaKeywords: nullText(500),
  noindex: z.boolean().optional(),
};

export const pageQuery = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
};

export const sortQuery = z
  .enum(["newest", "oldest", "title"])
  .default("newest");

export const sortToOrderBy = (sort: "newest" | "oldest" | "title") =>
  sort === "title"
    ? { title: "asc" as const }
    : { createdAt: sort === "oldest" ? ("asc" as const) : ("desc" as const) };
