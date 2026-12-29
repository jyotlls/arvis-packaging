import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Feature } from "../../common/features/feature.decorator";
import { BlogService } from "./blog.service";
import { publicListQuerySchema, type PublicListQuery } from "./blog.schemas";

/** Read-only endpoints consumed by the website. Visible posts only. */
@ApiTags("public")
@Public()
@Feature("blog")
@Controller("public/blog")
export class BlogPublicController {
  constructor(private readonly blog: BlogService) {}

  @Get()
  list(@Query(new ZodBodyPipe(publicListQuerySchema)) q: PublicListQuery) {
    return this.blog.publicList(q);
  }

  @Get("slugs")
  slugs() {
    return this.blog.publicSlugs();
  }

  @Get(":slug")
  get(@Param("slug") slug: string) {
    return this.blog.publicBySlug(slug);
  }
}
