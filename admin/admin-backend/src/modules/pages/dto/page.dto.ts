import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { PublishStatus } from "../../../generated/prisma/client";
import { PaginationQueryDto } from "../../../common/dto/pagination-query.dto";

// Lower-case segments joined by "-", optionally nested with "/" (e.g. services/web-design).
export const SLUG_RE =
  /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

export class CreatePageDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) title: string;

  @ApiProperty({ example: "about-us" })
  @IsString()
  @MaxLength(200)
  @Matches(SLUG_RE, {
    message: "slug must be lower-case words joined by - (use / for nesting)",
  })
  slug: string;

  @ApiPropertyOptional({ enum: PublishStatus })
  @IsOptional()
  @IsEnum(PublishStatus)
  status?: PublishStatus;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isHome?: boolean;

  @ApiPropertyOptional({
    type: [Object],
    description: "Ordered content blocks",
  })
  @IsOptional()
  @IsArray()
  blocks?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  seoTitle?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  seoDesc?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  ogImage?: string;
}

export class UpdatePageDto extends PartialType(CreatePageDto) {}

export class PageListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: PublishStatus })
  @IsOptional()
  @IsEnum(PublishStatus)
  @Type(() => String)
  status?: PublishStatus;
}
