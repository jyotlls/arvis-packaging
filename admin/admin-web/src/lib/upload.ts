import { api, ApiError } from "@/lib/api";
import type { Media } from "@/types/api";

/** JPG / JPEG, PNG, WebP, AVIF and SVG. */
export const IMAGE_TYPES =
  "image/jpeg,image/png,image/webp,image/avif,image/svg+xml,.jpg,.jpeg,.png,.webp,.avif,.svg";
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_PDF = 100 * 1024 * 1024;

const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

/** Some browsers / Windows setups report an empty or generic type (notably for .svg): fall back to the extension. */
function mimeOf(file: File): string {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return BY_EXTENSION[ext] ?? file.type;
}

export function isSupportedImage(file: File): boolean {
  return IMAGE_TYPES.split(",").includes(mimeOf(file));
}

export function imageAltFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, "").trim();
  return (stem || filename.trim()).slice(0, 200);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isOutage = (status: number) => status === 502 || status === 503 || status === 504;
const OUTAGE_MESSAGE =
  "The server is not reachable right now (it may be restarting). Please wait a few seconds and try again.";

/**
 * Runs `fn`, and retries a few times when the server is briefly unavailable (a 502 / 503 / 504 from the proxy,
 * or a network error) — which is what "Bad Gateway" means while the API restarts.
 */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [800, 1800, 3500];
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const retryable =
        (err instanceof ApiError && isOutage(err.status)) ||
        err instanceof TypeError; // fetch network failure
      if (!retryable) throw err;
      if (attempt >= delays.length) throw new Error(OUTAGE_MESSAGE, { cause: err });
      await sleep(delays[attempt]);
    }
  }
}

/** presign -> PUT straight to storage (the API never touches file bytes). */
export async function uploadFile(file: File, folder?: "products"): Promise<Media> {
  const mimeType = mimeOf(file);
  const limit = mimeType === "application/pdf" ? MAX_PDF : MAX_IMAGE;
  if (file.size > limit)
    throw new Error(`File is too large (max ${limit / 1024 / 1024} MB)`);
  if (!Object.values(BY_EXTENSION).includes(mimeType))
    throw new Error("Unsupported file type. Use JPG, PNG, WebP, AVIF, SVG or PDF.");

  const { uploadUrl, media } = await withRetry(() =>
    api.post<{ uploadUrl: string; media: Media }>("/admin/media/presign", {
      filename: file.name,
      mimeType,
      size: file.size,
      folder,
    }),
  );

  const put = async () => {
    const res = await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": mimeType },
    });
    if (isOutage(res.status)) throw new ApiError(res.status, OUTAGE_MESSAGE);
    return res;
  };
  let res: Response;
  try {
    res = await withRetry(put);
  } catch (err) {
    await api.delete(`/admin/media/${media.id}`).catch(() => undefined);
    throw err;
  }
  if (!res.ok) {
    await api.delete(`/admin/media/${media.id}`).catch(() => undefined);
    let detail = "";
    try {
      detail = ((await res.json()) as { message?: string }).message ?? "";
    } catch {
      /* no JSON body */
    }
    throw new Error(detail || `Storage rejected the upload (${res.status})`);
  }
  return media;
}
