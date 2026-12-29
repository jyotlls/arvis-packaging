import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/public.decorator";
import {
  AuthUser,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { PresignDto } from "./dto/presign.dto";
import { MediaService } from "./media.service";

class MediaPaginationQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  override limit = 20;
}

@ApiTags("media")
@ApiBearerAuth()
@Controller("admin/media")
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post("presign")
  @Throttle({ default: { limit: 400, ttl: 60_000 } })
  presign(@Body() dto: PresignDto, @CurrentUser() user: AuthUser) {
    return this.media.presign(dto, user.id);
  }

  /** Browser PUTs the file here with the signed URL from `presign`; the signature replaces login. */
  @Public()
  @Put("upload")
  @Throttle({ default: { limit: 400, ttl: 60_000 } })
  @HttpCode(204)
  upload(
    @Query("key") key: string,
    @Query("exp") exp: string,
    @Query("sig") sig: string,
    @Headers("content-type") contentType: string,
    @Body() body: unknown,
  ) {
    return this.media.upload(key, Number(exp), sig, contentType, body);
  }

  @Get()
  list(@Query() q: MediaPaginationQueryDto) {
    return this.media.list(q);
  }

  @Get("untracked")
  listUntracked(@Query() q: MediaPaginationQueryDto) {
    return this.media.listUntracked(q);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.media.remove(id);
  }
}
