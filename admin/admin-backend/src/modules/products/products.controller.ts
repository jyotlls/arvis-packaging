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
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Roles } from "../../common/decorators/roles.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { Role } from "../../generated/prisma/client";
import {
  createProductSchema,
  createProductsFromImagesSchema,
  deleteProductsSchema,
  productStatusSchema,
  reorderSchema,
  saveVariantsSchema,
  updateProductSchema,
  type CreateProductInput,
  type CreateProductsFromImagesInput,
  type DeleteProductsInput,
  type ProductStatusInput,
  type SaveVariantsInput,
  type UpdateProductInput,
} from "./products.schemas";
import { ProductsService } from "./products.service";

@ApiTags("products")
@ApiBearerAuth()
@Feature("products")
@Controller("admin/products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.products.list(query);
  }

  @Put("reorder")
  @HttpCode(204)
  reorder(@Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.products.reorder(body.ids);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.products.get(id);
  }

  @Post()
  create(@Body(new ZodBodyPipe(createProductSchema)) body: CreateProductInput) {
    return this.products.create(body);
  }

  @Post("from-images")
  createFromImages(
    @Body(new ZodBodyPipe(createProductsFromImagesSchema)) body: CreateProductsFromImagesInput,
  ) {
    return this.products.createFromImages(body);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updateProductSchema)) body: UpdateProductInput,
  ) {
    return this.products.update(id, body);
  }

  @Roles(Role.ADMIN)
  @Put("bulk-status")
  bulkStatus(@Body(new ZodBodyPipe(productStatusSchema)) body: ProductStatusInput) {
    return this.products.setStatus(body);
  }

  @Roles(Role.ADMIN)
  @Post("bulk-delete")
  @HttpCode(200)
  bulkDelete(
    @Body(new ZodBodyPipe(deleteProductsSchema)) body: DeleteProductsInput,
  ) {
    return this.products.removeMany(body);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.products.remove(id);
  }
}

/** Separate class so the variants sub-module can be switched off on its own. */
@ApiTags("products")
@ApiBearerAuth()
@Feature("variants")
@Controller("admin/products")
export class ProductVariantsController {
  constructor(private readonly products: ProductsService) {}

  @Put(":id/variants")
  saveVariants(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(saveVariantsSchema)) body: SaveVariantsInput,
  ) {
    return this.products.saveVariants(id, body);
  }
}
