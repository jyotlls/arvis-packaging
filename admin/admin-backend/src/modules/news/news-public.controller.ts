import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Feature } from "../../common/features/feature.decorator";
import { NewsService } from "./news.service";
import { publicListQuerySchema, type PublicListQuery } from "./news.schemas";

/** Read-only endpoints consumed by the website. Visible items only. */
@ApiTags("public")
@Public()
@Feature("news_events")
@Controller("public/news")
export class NewsPublicController {
  constructor(private readonly news: NewsService) {}

  @Get()
  list(@Query(new ZodBodyPipe(publicListQuerySchema)) q: PublicListQuery) {
    return this.news.publicList(q);
  }

  @Get("slugs")
  slugs() {
    return this.news.publicSlugs();
  }

  @Get(":slug")
  get(@Param("slug") slug: string) {
    return this.news.publicBySlug(slug);
  }
}
