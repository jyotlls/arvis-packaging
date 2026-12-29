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
import { Feature } from "../../common/features/feature.decorator";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import { Role } from "../../generated/prisma/client";
import { CreatePageDto, PageListQueryDto, UpdatePageDto } from "./dto/page.dto";
import { BLOCK_TYPES } from "./blocks.schema";
import { PagesService } from "./pages.service";

@ApiTags("pages")
@ApiBearerAuth()
@Feature("pages")
@Controller("admin/pages")
export class PagesController {
  constructor(private readonly pages: PagesService) {}

  @Get()
  list(@Query() q: PageListQueryDto) {
    return this.pages.list(q);
  }

  @Get("options")
  options() {
    return this.pages.options();
  }

  @Get("block-types")
  blockTypes() {
    return BLOCK_TYPES;
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.pages.get(id);
  }

  @Post()
  create(@Body() dto: CreatePageDto) {
    return this.pages.create(dto);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdatePageDto) {
    return this.pages.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.pages.remove(id);
  }
}
