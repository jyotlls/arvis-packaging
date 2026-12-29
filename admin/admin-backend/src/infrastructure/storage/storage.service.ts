import { createHmac, timingSafeEqual } from "crypto";
import { mkdir, readdir, rm, writeFile } from "fs/promises";
import { dirname, join, relative, resolve, sep } from "path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Env } from "../../config/env.validation";

/** Local-disk storage: files live under UPLOAD_DIR and are served by the API at /media/<key> (the gateway may expose that path on another host). */
@Injectable()
export class StorageService {
  readonly dir: string;
  private readonly apiUrl: string;
  private readonly mediaUrl: string;
  private readonly prefix: string;
  private readonly secret: string;

  constructor(config: ConfigService<Env, true>) {
    this.dir = resolve(config.get("UPLOAD_DIR"));
    this.apiUrl = config.get("PUBLIC_API_URL").replace(/\/$/, "");
    this.mediaUrl = (
      config.get("MEDIA_PUBLIC_URL") || `${this.apiUrl}/media`
    ).replace(/\/$/, "");
    this.prefix = config.get("API_PREFIX");
    this.secret = config.get("JWT_ACCESS_SECRET");
  }

  private sign(key: string, contentType: string, exp: number) {
    return createHmac("sha256", this.secret)
      .update(`${key}\n${contentType}\n${exp}`)
      .digest("hex");
  }

  /** Short-lived signed URL the browser PUTs the file to (handled by MediaController.upload). */
  presignUpload(key: string, contentType: string, expiresIn = 300) {
    const exp = Date.now() + expiresIn * 1000;
    const q = new URLSearchParams({
      key,
      exp: String(exp),
      sig: this.sign(key, contentType, exp),
    });
    return `${this.apiUrl}/${this.prefix}/admin/media/upload?${q}`;
  }

  verifyUpload(key: string, contentType: string, exp: number, sig: string) {
    if (!Number.isFinite(exp) || exp < Date.now()) return false;
    const want = Buffer.from(this.sign(key, contentType, exp));
    const got = Buffer.from(sig);
    return want.length === got.length && timingSafeEqual(want, got);
  }

  private pathFor(key: string) {
    const file = resolve(join(this.dir, key));
    if (!file.startsWith(this.dir + sep)) throw new Error("Invalid key");
    return file;
  }

  async save(key: string, data: Buffer) {
    const file = this.pathFor(key);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, data);
  }

  delete(key: string) {
    return rm(this.pathFor(key), { force: true });
  }

  async listUploadKeys() {
    const entries = await readdir(this.pathFor("uploads"), {
      recursive: true,
      withFileTypes: true,
    }).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => relative(this.dir, join(entry.parentPath, entry.name)).split(sep).join("/"));
  }

  publicUrlFor(key: string) {
    return `${this.mediaUrl}/${key}`;
  }

  uploadKeyFor(url: string) {
    const base = ["/media/", `${this.mediaUrl}/`, `${this.apiUrl}/media/`]
      .find((prefix) => url.startsWith(prefix));
    const key = base && url.slice(base.length).split(/[?#]/, 1)[0];
    return key && /^uploads\/[a-z0-9_-]+\/[a-f0-9-]{32,36}\.[a-z0-9]+$/i.test(key)
      ? key
      : undefined;
  }
}
