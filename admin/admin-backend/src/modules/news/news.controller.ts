import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Feature } from "../../common/features/feature.decorator";
import { Role } from "../../generated/prisma/client";
import { NewsService } from "./news.service";
import {
  adminListQuerySchema,
  createNewsSchema,
  updateNewsSchema,
  type AdminListQuery,
  type CreateNewsInput,
  type UpdateNewsInput,
} from "./news.schemas";

@ApiTags("news")
@ApiBearerAuth()
@Feature("news_events")
@Controller("admin/news")
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get()
  list(@Query(new ZodBodyPipe(adminListQuerySchema)) q: AdminListQuery) {
    return this.news.list(q);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.news.get(id);
  }

  @Post()
  create(@Body(new ZodBodyPipe(createNewsSchema)) dto: CreateNewsInput) {
    return this.news.create(dto);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updateNewsSchema)) dto: UpdateNewsInput,
  ) {
    return this.news.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.news.remove(id);
  }
}
