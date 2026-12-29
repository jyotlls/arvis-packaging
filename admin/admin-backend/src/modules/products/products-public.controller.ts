import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { AttributesService } from "./attributes.service";
import { CategoriesService } from "./categories.service";
import { ProductsService } from "./products.service";

/** Read-only endpoints consumed by the Next.js website. Active content only. */
@ApiTags("public")
@Public()
@Feature("products")
@Controller("public/products")
export class ProductsPublicController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.products.publicList(query);
  }

  @Get(":slug")
  get(@Param("slug") slug: string, @Query() query: Record<string, unknown>) {
    return this.products.publicGet(slug, query);
  }
}

@ApiTags("public")
@Public()
@Feature("categories")
@Controller("public/categories")
export class CategoriesPublicController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  tree() {
    return this.categories.publicTree();
  }
}

@ApiTags("public")
@Public()
@Feature("attributes")
@Controller("public/attributes")
export class AttributesPublicController {
  constructor(private readonly attributes: AttributesService) {}

  @Get()
  filters() {
    return this.attributes.publicFilters();
  }
}
