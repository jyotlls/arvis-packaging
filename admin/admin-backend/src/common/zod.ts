import sanitizeHtml from "sanitize-html";
import { z } from "zod";

/** Links may be site-relative, anchors, http(s), mailto or tel. Blocks `javascript:` and friends. */
export const safeUrl = z
  .string()
  .max(2048)
  .refine(
    (v) => /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(v),
    "Must be a /path, #anchor, http(s), mailto or tel link",
  );

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null ? undefined : v;

/** Optional URL: "" and null are treated as "not set". */
export const optUrl = z.preprocess(emptyToUndefined, safeUrl.optional());

/** Optional text: "" and null are treated as "not set". */
export const optText = (max = 500) =>
  z.preprocess(emptyToUndefined, z.string().max(max).optional());

const emptyToNull = (v: unknown) => (v === "" ? null : v);

/** Optional text for a nullable DB column: "" clears it (null), so an update can blank a field. */
export const nullText = (max = 500) =>
  z.preprocess(emptyToNull, z.string().max(max).nullable().optional());

/** Optional URL for a nullable DB column: "" clears it (null). */
export const nullUrl = z.preprocess(emptyToNull, safeUrl.nullable().optional());

export const slugSchema = z
  .string()
  .max(200)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/,
    "Lower-case words joined by - (use / for nesting)",
  );

const SAFE_CLASS = /^[A-Za-z_][\w-]{0,60}$/;

/** Re-checks every class attribute of already-sanitised HTML: only plain class names survive. */
const tidyClasses = (html: string) =>
  html.replace(/\sclass="([^"]*)"/g, (_m, value: string) => {
    const ok = value.split(/\s+/).filter((c) => SAFE_CLASS.test(c));
    return ok.length ? ` class="${ok.join(" ")}"` : "";
  });

export const cleanHtml = (html: string) =>
  tidyClasses(
  sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "hr",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "u",
      "s",
      "a",
      "blockquote",
      "code",
      "pre",
      "img",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "caption",
      "tr",
      "th",
      "td",
      "iframe",
      "span",
    ],
    allowedAttributes: {
      h1: ["id", "class"],
      h2: ["id", "class"],
      h3: ["id", "class"],
      h4: ["id", "class"],
      h5: ["id", "class"],
      h6: ["id", "class"],
      // class on text blocks, lists, tables and <span>; each class name is checked below.
      p: ["class"],
      span: ["class"],
      blockquote: ["class"],
      ul: ["class"],
      ol: ["class"],
      li: ["class"],
      pre: ["class"],
      table: ["class"],
      thead: ["class"],
      tbody: ["class"],
      tfoot: ["class"],
      tr: ["class"],
      th: ["colspan", "rowspan", "class"],
      td: ["colspan", "rowspan", "class"],
      a: ["href", "target", "rel", "title", "class", "id"],
      img: ["src", "alt", "width", "height", "style", "class"],
      iframe: ["src", "width", "height", "allowfullscreen", "title"],
    },
    // Image size and alignment set in the editor: width/height as px or %, and three alignment classes.
    allowedStyles: {
      img: {
        width: [/^\d{1,4}(\.\d+)?(px|%)$/],
        height: [/^\d{1,4}(\.\d+)?(px|%)$/],
      },
    },
    allowedClasses: { img: ["img-left", "img-center", "img-right"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    // Embeds are limited to the video providers the reference spec approves.
    allowedIframeHostnames: [
      "www.youtube.com",
      "www.youtube-nocookie.com",
      "player.vimeo.com",
      "iframe.mediadelivery.net",
    ],
    transformTags: {
      // Links: target only "_blank"; rel always noopener noreferrer, plus nofollow when the editor chose it.
      a: (tagName, attribs) => {
        const out: Record<string, string> = { ...attribs };
        if (out.target && out.target !== "_blank") delete out.target;
        // class / id: plain names only (no spaces inside a name, no markup, no scripts).
        const classes = (attribs.class ?? "").split(/\s+/).filter((c) => /^[A-Za-z_][\w-]{0,60}$/.test(c));
        if (classes.length) out.class = classes.join(" ");
        else delete out.class;
        if (out.id && !/^[A-Za-z][\w-]{0,60}$/.test(out.id)) delete out.id;
        out.rel = /\bnofollow\b/i.test(attribs.rel ?? "")
          ? "noopener noreferrer nofollow"
          : "noopener noreferrer";
        return { tagName, attribs: out };
      },
    },
  }),
  );

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

/**
 * Update (PATCH) schema derived from a create schema: every field optional, and NO defaults.
 * Zod 4 keeps applying `.default()` inside `.partial()`, which would silently reset
 * fields such as status or sortOrder whenever they are missing from a partial update.
 */
type WithoutDefault<F> =
  F extends z.ZodDefault<infer I extends z.core.SomeType> ? I : F;
type UpdateShape<T extends z.ZodRawShape> = {
  [K in keyof T]: z.ZodOptional<WithoutDefault<T[K]> & z.core.SomeType>;
};

export function toUpdateSchema<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
): z.ZodObject<UpdateShape<T>> {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([key, field]) => {
      const inner =
        field instanceof z.ZodDefault
          ? (field.unwrap() as z.ZodType)
          : (field as z.ZodType);
      return [key, inner.optional()];
    }),
  );
  return z.object(shape) as unknown as z.ZodObject<UpdateShape<T>>;
}
