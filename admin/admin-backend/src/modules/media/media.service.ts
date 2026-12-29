import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { extname, posix } from "path";
import {
  PaginationQueryDto,
  paginated,
} from "../../common/dto/pagination-query.dto";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { StorageService } from "../../infrastructure/storage/storage.service";
import { mediaReferences } from "../../infrastructure/storage/media-references";
import { BadRequestException } from "@nestjs/common";
import { sanitizeSvg } from "../../common/svg";
import { MAX_IMAGE_BYTES, PresignDto } from "./dto/presign.dto";

const productImageExtensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
};

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Step 1: client asks for an upload URL; a Media row is created so it can be tracked/cleaned. */
  async presign(dto: PresignDto, userId: string) {
    if (dto.mimeType !== "application/pdf" && dto.size > MAX_IMAGE_BYTES) {
      throw new BadRequestException("Images can be at most 10 MB");
    }
    const extension = dto.folder === "products"
      ? productImageExtensions[dto.mimeType]
      : extname(dto.filename).toLowerCase();
    if (dto.folder === "products" && !extension) {
      throw new BadRequestException("Product uploads must be images");
    }
    const folder = dto.folder ?? new Date().getFullYear();
    const key = `uploads/${folder}/${randomUUID()}${extension}`;
    const [uploadUrl, media] = await Promise.all([
      this.storage.presignUpload(key, dto.mimeType),
      this.prisma.media.create({
        data: {
          key,
          filename: dto.filename,
          mimeType: dto.mimeType,
          size: dto.size,
          uploadedBy: userId,
        },
      }),
    ]);
    return {
      uploadUrl,
      media: { ...media, url: this.storage.publicUrlFor(key) },
    };
  }

  /** Step 2: store the bytes. The signed URL from step 1 proves the upload was approved. */
  async upload(
    key: string,
    exp: number,
    sig: string,
    contentType: string,
    body: unknown,
  ) {
    const mime = (contentType ?? "").split(";")[0].trim();
    if (!key || !sig || !this.storage.verifyUpload(key, mime, exp, sig))
      throw new ForbiddenException("Upload link is invalid or expired");
    if (!Buffer.isBuffer(body) || body.length === 0)
      throw new BadRequestException("Empty or unsupported file");
    if (mime === "image/svg+xml") {
      // SVG can contain scripts: store a cleaned copy only.
      const clean = sanitizeSvg(body.toString("utf8"));
      if (!clean) throw new BadRequestException("This is not a valid, safe SVG file");
      await this.storage.save(key, Buffer.from(clean, "utf8"));
      return;
    }
    await this.storage.save(key, body);
  }

  async list(q: PaginationQueryDto) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.media.findMany({
        skip: q.skip,
        take: q.limit,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      }),
      this.prisma.media.count(),
    ]);
    return paginated(
      rows.map((m) => ({ ...m, url: this.storage.publicUrlFor(m.key) })),
      total,
      q,
    );
  }

  async listUntracked(q: PaginationQueryDto) {
    const files = await this.storage.listUploadKeys();
    if (!files.length) return paginated([], 0, q);
    const [rows, references] = await Promise.all([
      this.prisma.media.findMany({ select: { key: true } }),
      mediaReferences(this.prisma),
    ]);
    const normalize = (value: string) => process.platform === "win32" ? value.toLowerCase() : value;
    const tracked = new Set(rows.map(({ key }) => normalize(key)));
    const content = references.map(normalize);
    const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");
    const untracked = files.filter((key) => {
      const path = normalize(key);
      const encoded = normalize(encodeKey(key));
      return !tracked.has(path) && !content.some((value) => value.includes(path) || value.includes(encoded));
    }).sort((a, b) => a.localeCompare(b));
    return paginated(untracked.slice(q.skip, q.skip + q.limit).map((key) => ({
      key,
      filename: posix.basename(key),
      url: this.storage.publicUrlFor(encodeKey(key)),
      isImage: /\.(?:jpe?g|png|webp|avif|svg|gif|bmp|ico)$/i.test(key),
    })), untracked.length, q);
  }

  async remove(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException("Media not found");
    await this.storage.delete(media.key);
    await this.prisma.media.delete({ where: { id } });
  }
}
