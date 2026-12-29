import { Controller, Header, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { Public } from "../../common/decorators/public.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { StorageService } from "../../infrastructure/storage/storage.service";

@Public()
@Feature("catalogs")
@Controller("public/catalogs")
export class CatalogDownloadController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Post(":id/download")
  @Header("Cache-Control", "no-store")
  @HttpCode(200)
  async download(@Param("id", ParseUUIDPipe) id: string) {
    const catalogue = await this.prisma.catalog.findFirst({
      where: { id, isActive: true },
      select: { pdfFile: true },
    });
    if (!catalogue?.pdfFile) throw new NotFoundException("Catalogue PDF not found");

    const { pdfFile } = catalogue;
    const href = pdfFile.startsWith("/media/")
      ? this.storage.publicUrlFor(pdfFile.slice("/media/".length))
      : pdfFile;
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      throw new NotFoundException("Catalogue PDF not found");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new NotFoundException("Catalogue PDF not found");
    }
    if (pdfFile.startsWith("/media/")) url.searchParams.set("download", "1");

    const result = await this.prisma.catalog.updateMany({
      where: { id, isActive: true, pdfFile },
      data: { downloadCount: { increment: 1 } },
    });
    if (result.count === 0) throw new NotFoundException("Catalogue PDF not found");
    return { url: url.href };
  }
}
