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
import { AttributesService } from "./attributes.service";
import {
  createAttributeSchema,
  reorderSchema,
  seriesValueSchema,
  seriesStatusSchema,
  updateAttributeSchema,
  type CreateAttributeInput,
  type SeriesValueInput,
  type UpdateAttributeInput,
} from "./products.schemas";

@ApiTags("product-attributes")
@ApiBearerAuth()
@Feature("attributes")
@Controller("admin/attributes")
export class AttributesController {
  constructor(private readonly attributes: AttributesService) {}

  @Get()
  list() {
    return this.attributes.list();
  }

  @Get("managed/:slug")
  listValues(@Param("slug") slug: string) {
    return this.attributes.listSeries(slug);
  }

  @Post("managed/:slug")
  createValue(@Param("slug") slug: string, @Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput) {
    return this.attributes.createSeries(body, slug, false);
  }

  @Patch("managed/:slug/:id")
  updateValue(
    @Param("slug") slug: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput,
  ) {
    return this.attributes.updateSeries(id, body, slug);
  }

  @Roles(Role.ADMIN)
  @Post("managed/:slug/bulk-delete")
  @HttpCode(200)
  deleteValues(@Param("slug") slug: string, @Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.attributes.deleteSeries(body.ids, slug);
  }

  @Roles(Role.ADMIN)
  @Put("managed/:slug/bulk-status")
  setValuesStatus(
    @Param("slug") slug: string,
    @Body(new ZodBodyPipe(seriesStatusSchema)) body: { ids: string[]; isActive: boolean },
  ) {
    return this.attributes.setSeriesStatus(body.ids, body.isActive, slug);
  }

  @Get("series")
  listSeries() {
    return this.attributes.listSeries();
  }

  @Post("series")
  createSeries(@Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput) {
    return this.attributes.createSeries(body);
  }

  @Patch("series/:id")
  updateSeries(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput,
  ) {
    return this.attributes.updateSeries(id, body);
  }

  @Roles(Role.ADMIN)
  @Post("series/bulk-delete")
  @HttpCode(200)
  deleteSeries(@Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.attributes.deleteSeries(body.ids);
  }

  @Roles(Role.ADMIN)
  @Put("series/bulk-status")
  setSeriesStatus(
    @Body(new ZodBodyPipe(seriesStatusSchema)) body: { ids: string[]; isActive: boolean },
  ) {
    return this.attributes.setSeriesStatus(body.ids, body.isActive);
  }

  @Get("color")
  listColors() {
    return this.attributes.listSeries("color");
  }

  @Post("color")
  createColor(@Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput) {
    return this.attributes.createSeries(body, "color");
  }

  @Patch("color/:id")
  updateColor(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(seriesValueSchema)) body: SeriesValueInput,
  ) {
    return this.attributes.updateSeries(id, body, "color");
  }

  @Roles(Role.ADMIN)
  @Post("color/bulk-delete")
  @HttpCode(200)
  deleteColors(@Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.attributes.deleteSeries(body.ids, "color");
  }

  @Roles(Role.ADMIN)
  @Put("color/bulk-status")
  setColorStatus(@Body(new ZodBodyPipe(seriesStatusSchema)) body: { ids: string[]; isActive: boolean }) {
    return this.attributes.setSeriesStatus(body.ids, body.isActive, "color");
  }

  @Put("reorder")
  @HttpCode(204)
  reorder(@Body(new ZodBodyPipe(reorderSchema)) body: { ids: string[] }) {
    return this.attributes.reorder(body.ids);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.attributes.get(id);
  }

  @Post()
  create(
    @Body(new ZodBodyPipe(createAttributeSchema)) body: CreateAttributeInput,
  ) {
    return this.attributes.create(body);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updateAttributeSchema)) body: UpdateAttributeInput,
  ) {
    return this.attributes.update(id, body);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.attributes.remove(id);
  }
}
