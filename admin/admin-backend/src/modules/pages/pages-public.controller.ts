import { Controller, Get, Query } from "@nestjs/common";
import { Feature } from "../../common/features/feature.decorator";
import { ApiTags } from "@nestjs/swagger";
import { IsString, Matches } from "class-validator";
import { Public } from "../../common/decorators/public.decorator";
import { SLUG_RE } from "./dto/page.dto";
import { PagesService } from "./pages.service";

class ResolveQuery {
  @IsString() @Matches(SLUG_RE) slug: string;
}

/** Read-only endpoints consumed by the Next.js website. Published content only. */
@ApiTags("public")
@Public()
@Feature("pages")
@Controller("public/pages")
export class PagesPublicController {
  constructor(private readonly pages: PagesService) {}

  @Get()
  slugs() {
    return this.pages.publishedSlugs();
  }

  @Get("home")
  home() {
    return this.pages.publishedHome();
  }

  /** GET /public/pages/resolve?slug=services/web-design  (query param so nested slugs work). */
  @Get("resolve")
  resolve(@Query() { slug }: ResolveQuery) {
    return this.pages.publishedBySlug(slug);
  }
}
