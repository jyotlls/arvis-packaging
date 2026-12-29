import { Body, Controller, Get, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiProperty, ApiTags } from "@nestjs/swagger";
import { IsObject } from "class-validator";
import { Roles } from "../../common/decorators/roles.decorator";
import { Role } from "../../generated/prisma/client";
import { FeaturesService } from "./features.service";

class UpdateFeaturesDto {
  @ApiProperty({
    type: Object,
    example: { products: true, blog_categories: false },
  })
  @IsObject()
  flags: Record<string, unknown>;
}

@ApiTags("modules")
@ApiBearerAuth()
@Controller("admin/features")
export class FeaturesController {
  constructor(private readonly features: FeaturesService) {}

  /** Any signed-in user: the panel uses this to decide what to show. */
  @Get()
  overview() {
    return this.features.overview();
  }

  @Roles(Role.SUPER_ADMIN)
  @Put()
  update(@Body() dto: UpdateFeaturesDto) {
    return this.features.update(dto.flags);
  }
}
