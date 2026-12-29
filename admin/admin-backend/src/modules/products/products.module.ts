import { Module } from "@nestjs/common";
import { AttributesController } from "./attributes.controller";
import { AttributesService } from "./attributes.service";
import { CategoriesController } from "./categories.controller";
import { CategoriesService } from "./categories.service";
import {
  ProductsController,
  ProductVariantsController,
} from "./products.controller";
import {
  AttributesPublicController,
  CategoriesPublicController,
  ProductsPublicController,
} from "./products-public.controller";
import { ProductsService } from "./products.service";

@Module({
  controllers: [
    CategoriesController,
    AttributesController,
    ProductsController,
    ProductVariantsController,
    ProductsPublicController,
    CategoriesPublicController,
    AttributesPublicController,
  ],
  providers: [CategoriesService, AttributesService, ProductsService],
})
export class ProductsModule {}
