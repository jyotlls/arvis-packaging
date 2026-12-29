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
import { BlogService } from "./blog.service";
import {
  adminListQuerySchema,
  createPostSchema,
  updatePostSchema,
  type AdminListQuery,
  type CreatePostInput,
  type UpdatePostInput,
} from "./blog.schemas";

@ApiTags("blog")
@ApiBearerAuth()
@Feature("blog")
@Controller("admin/blog")
export class BlogController {
  constructor(private readonly blog: BlogService) {}

  @Get()
  list(@Query(new ZodBodyPipe(adminListQuerySchema)) q: AdminListQuery) {
    return this.blog.list(q);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.blog.get(id);
  }

  @Post()
  create(@Body(new ZodBodyPipe(createPostSchema)) dto: CreatePostInput) {
    return this.blog.create(dto);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updatePostSchema)) dto: UpdatePostInput,
  ) {
    return this.blog.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.blog.remove(id);
  }
}
