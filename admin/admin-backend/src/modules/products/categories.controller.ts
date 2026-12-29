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
  Put,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Roles } from "../../common/decorators/roles.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { Role } from "../../generated/prisma/client";
import { CategoriesService } from "./categories.service";
import {
  createCategorySchema,
  reorderSchema,
  updateCategorySchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from "./products.schemas";

@ApiTags("product-categories")
@ApiBearerAuth()
@Feature("categories")
@Controller("admin/categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list() {
    return this.categories.list();
  }

  @Put("reorder")
  @HttpCode(204)
  reorder(@Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.categories.reorder(body.ids);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.categories.get(id);
  }

  @Post()
  create(
    @Body(new ZodBodyPipe(createCategorySchema)) body: CreateCategoryInput,
  ) {
    return this.categories.create(body);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updateCategorySchema)) body: UpdateCategoryInput,
  ) {
    return this.categories.update(id, body);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.categories.remove(id);
  }
}
