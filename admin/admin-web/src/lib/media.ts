import type { Media } from "@/types/api";

/** Where uploaded files are served from. Same-origin /media by default; set to a CDN/S3 URL to move them. */
const MEDIA_BASE = (import.meta.env.VITE_MEDIA_URL || "/media").replace(
  /\/$/,
  "",
);

/** What gets saved in records: host-independent, so the same data works on every environment. */
export const mediaPath = (m: Pick<Media, "key">) => `/media/${m.key}`;

/** Turns a stored /media/<key> path into a loadable URL; full URLs pass through untouched. */
export const mediaSrc = (value: string | null | undefined) =>
  value?.startsWith("/media/")
    ? `${MEDIA_BASE}/${value.slice("/media/".length)}`
    : (value ?? "");
