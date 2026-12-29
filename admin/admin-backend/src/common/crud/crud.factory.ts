import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  type Type,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { toUpdateSchema } from "../zod";
import { Public } from "../decorators/public.decorator";
import { Roles } from "../decorators/roles.decorator";
import { Role } from "../../generated/prisma/client";
import { Feature } from "../features/feature.decorator";
import { CrudEngine } from "./crud.engine";
import type { ResourceConfig, Row } from "./crud.types";
import { ZodBodyPipe } from "./zod-body.pipe";

const bulkIds = z.array(z.uuid()).min(1).max(100);
const bulkDeleteSchema = z.object({ ids: bulkIds });
const bulkStatusSchema = z.object({ ids: bulkIds, isActive: z.boolean() });

function parseBulk<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;
  throw new BadRequestException(
    result.error.issues
      .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      .slice(0, 12),
  );
}

/**
 * Builds the admin controller (and optional public read controller) for a resource.
 * Every resource gets: list, get, create, update, delete (+ reorder when enabled), all
 * validated by the resource's zod schema and gated by its feature flag and roles.
 */
export function createCrudControllers(config: ResourceConfig): Type<unknown>[] {
  const createPipe = new ZodBodyPipe(config.schema);
  const updatePipe = new ZodBodyPipe(toUpdateSchema(config.schema));
  const writeRoles = config.writeRoles ?? [];
  const deleteRoles = config.deleteRoles ?? [Role.ADMIN];

  @ApiTags(config.tag)
  @ApiBearerAuth()
  @Controller(`admin/${config.path}`)
  class AdminCrudController {
    constructor(@Inject(CrudEngine) private readonly engine: CrudEngine) {}

    @Get()
    list(@Query() query: Record<string, unknown>) {
      return this.engine.list(config, query);
    }

    @Roles(...writeRoles)
    @Put("reorder")
    @HttpCode(204)
    async reorder(@Body() body: { ids?: unknown }) {
      if (!config.reorderable) return;
      await this.engine.reorder(config, body?.ids);
    }

    // Declared before ":id" routes; bodies are parsed after the opt-in check so a disabled resource is always 404.
    @Roles(...deleteRoles)
    @Post("bulk-delete")
    @HttpCode(200)
    bulkDelete(@Body() body: unknown) {
      if (!config.bulkDelete) throw new NotFoundException();
      const { ids } = parseBulk(bulkDeleteSchema, body);
      return this.engine.removeMany(config, ids);
    }

    @Roles(...writeRoles)
    @Post("bulk-status")
    @HttpCode(200)
    bulkStatus(@Body() body: unknown) {
      if (!config.bulkStatus) throw new NotFoundException();
      const { ids, isActive } = parseBulk(bulkStatusSchema, body);
      return this.engine.setActiveMany(config, ids, isActive);
    }

    @Get(":id")
    get(@Param("id", ParseUUIDPipe) id: string) {
      return this.engine.get(config, id);
    }

    @Roles(...writeRoles)
    @Post()
    create(@Body(createPipe) body: Row) {
      return this.engine.create(config, body);
    }

    @Roles(...writeRoles)
    @Patch(":id")
    update(
      @Param("id", ParseUUIDPipe) id: string,
      @Body(updatePipe) body: Row,
    ) {
      return this.engine.update(config, id, body);
    }

    @Roles(...deleteRoles)
    @Delete(":id")
    @HttpCode(204)
    remove(@Param("id", ParseUUIDPipe) id: string) {
      return this.engine.remove(config, id);
    }
  }
  if (config.feature) Feature(config.feature)(AdminCrudController);

  const controllers: Type<unknown>[] = [AdminCrudController];

  if (config.public) {
    const publicConfig = config.public;

    @ApiTags("public")
    @Public()
    @Controller(`public/${publicConfig.path}`)
    class PublicCrudController {
      constructor(@Inject(CrudEngine) private readonly engine: CrudEngine) {}

      @Get()
      list() {
        return this.engine.publicList(config);
      }

      @Get(":key")
      get(@Param("key") key: string) {
        return this.engine.publicGet(config, key);
      }
    }
    if (config.feature) Feature(config.feature)(PublicCrudController);
    controllers.push(PublicCrudController);
  }

  return controllers;
}
