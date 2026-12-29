import { Logger } from "@nestjs/common";
import type { PrismaService } from "../prisma/prisma.service";
import type { StorageService } from "./storage.service";

const logger = new Logger("MediaCleanup");

export async function mediaReferences(prisma: PrismaService) {
  const groups = await Promise.all([
    prisma.product.findMany({ select: {
      coverImage: true, mainImages: true, previewImage: true, galleryImages: true,
      description: true, shortDescription: true, videoSource: true, pdfCatalogue: true,
    } }),
    prisma.productCategory.findMany({ select: { image: true, description: true } }),
    prisma.attributeValue.findMany({ select: { previewImage: true } }),
    prisma.page.findMany({ select: { blocks: true, ogImage: true } }),
    prisma.setting.findMany({ select: { value: true } }),
    prisma.service.findMany({ select: { coverMedia: true, gallery: true, content: true, icon: true } }),
    prisma.post.findMany({ select: { coverMedia: true, ogImage: true, content: true } }),
    prisma.newsEvent.findMany({ select: { coverMedia: true, ogImage: true, content: true } }),
    prisma.slider.findMany({ select: { imageUrl: true, description: true, redirectUrl: true } }),
    prisma.catalog.findMany({ select: { coverImage: true, pdfFile: true, redirectUrl: true } }),
    prisma.galleryAlbum.findMany({ select: { coverImage: true, description: true } }),
    prisma.galleryImage.findMany({ select: { imageUrl: true } }),
    prisma.pageMeta.findMany({ select: { ogImage: true, pageSchema: true, breadcrumbSchema: true } }),
    prisma.blogCategory.findMany({ select: { description: true } }),
    prisma.menuItem.findMany({ select: { url: true } }),
    prisma.redirect.findMany({ select: { fromPath: true, toPath: true } }),
  ]);
  return groups.flatMap((rows) => rows.map((row) => JSON.stringify(row)));
}

export async function cleanUnusedImages(prisma: PrismaService, storage: StorageService, keys: Set<string>) {
  if (!keys.size) return 0;
  try {
    const references = await mediaReferences(prisma);
    let failures = 0;
    for (const key of keys) {
      if (references.some((content) => content.includes(key))) continue;
      try {
        await storage.delete(key);
        await prisma.media.deleteMany({ where: { key } });
      } catch (error) {
        logger.error(`Could not clean up image ${key}`, error);
        failures++;
      }
    }
    return failures;
  } catch (error) {
    logger.error("Could not check image references", error);
    return keys.size;
  }
}
