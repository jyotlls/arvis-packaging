import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  Put,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from "@nestjs/swagger";
import { IsArray, IsOptional, IsString, MaxLength } from "class-validator";
import { Feature } from "../../common/features/feature.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { MenuLocation, Role } from "../../generated/prisma/client";
import { MenusService } from "./menus.service";

class SaveMenuDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) name?: string;

  @ApiProperty({
    type: [Object],
    description:
      "Nested tree: [{ label, type, pageId?, url?, openInNewTab, isVisible, children }]",
  })
  @IsArray()
  items: unknown[];
}

const location = new ParseEnumPipe(MenuLocation);

class SaveMenusDto {
  @IsOptional() @IsArray() header?: unknown[];
  @IsOptional() @IsArray() footer?: unknown[];
}

@ApiTags("menus")
@ApiBearerAuth()
@Feature("menus")
@Controller("admin/menus")
export class MenusController {
  constructor(private readonly menus: MenusService) {}

  @Get()
  all() {
    return this.menus.getAll();
  }

  @Get(":location")
  get(@Param("location", location) loc: MenuLocation) {
    return this.menus.get(loc);
  }

  @Roles(Role.ADMIN)
  @Put()
  saveAll(@Body() dto: SaveMenusDto) {
    return this.menus.replaceAll(dto.header, dto.footer);
  }

  @Roles(Role.ADMIN)
  @Put(":location")
  save(
    @Param("location", location) loc: MenuLocation,
    @Body() dto: SaveMenuDto,
  ) {
    return this.menus.replace(loc, dto.name, dto.items);
  }
}

/** Read-only endpoints for the Next.js website's navbar and footer. */
@ApiTags("public")
@Public()
@Feature("menus")
@Controller("public/menus")
export class MenusPublicController {
  constructor(private readonly menus: MenusService) {}

  @Get()
  all() {
    return this.menus.publicAll();
  }

  @Get(":location")
  get(@Param("location", location) loc: MenuLocation) {
    return this.menus.publicMenu(loc);
  }
}
