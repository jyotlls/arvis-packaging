import { Module, type Type } from "@nestjs/common";
import { createCrudControllers } from "../../common/crud/crud.factory";
import { RESOURCES, SEO_PAGE_HINTS } from "./resources";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Feature } from "../../common/features/feature.decorator";
import { CatalogDownloadController } from "./catalog-download.controller";

@ApiTags("seo")
@ApiBearerAuth()
@Feature("seo")
@Controller("admin/seo/hints")
class SeoHintsController {
  /** Page identifiers the editor can pick from when creating a meta record. */
  @Get()
  hints() {
    return SEO_PAGE_HINTS;
  }
}

// `seo/hints` must be matched before the generated `seo/pages/:id` style routes; they never overlap.
const controllers: Type<unknown>[] = [
  SeoHintsController,
  CatalogDownloadController,
  ...RESOURCES.flatMap(createCrudControllers),
];

/** Config-driven modules: services, sliders, catalogs, gallery, testimonials, contacts, SEO, blog categories. */
@Module({ controllers })
export class ContentModule {}
