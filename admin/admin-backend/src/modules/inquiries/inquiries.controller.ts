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
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { Roles } from "../../common/decorators/roles.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { Role } from "../../generated/prisma/client";
import { InquiriesService } from "./inquiries.service";
import {
  bulkDeleteSchema,
  bulkReadSchema,
  inquiryListQuerySchema,
  updateInquirySchema,
  type BulkDeleteInput,
  type BulkReadInput,
  type InquiryListQuery,
  type UpdateInquiryInput,
} from "./inquiries.schemas";

@ApiTags("inquiries")
@ApiBearerAuth()
@Feature("inquiries")
@Controller("admin/inquiries")
export class InquiriesController {
  constructor(private readonly inquiries: InquiriesService) {}

  @Get()
  list(@Query(new ZodBodyPipe(inquiryListQuerySchema)) q: InquiryListQuery) {
    return this.inquiries.list(q);
  }

  @Get("unread-count")
  unreadCount() {
    return this.inquiries.unreadCount();
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.inquiries.get(id);
  }

  @Patch("bulk/read")
  bulkRead(@Body(new ZodBodyPipe(bulkReadSchema)) dto: BulkReadInput) {
    return this.inquiries.bulkRead(dto);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodBodyPipe(updateInquirySchema)) dto: UpdateInquiryInput,
  ) {
    return this.inquiries.update(id, dto);
  }

  // POST (not DELETE) so it can never be mistaken for DELETE :id, and so the id list travels in the body.
  @Roles(Role.ADMIN)
  @Post("bulk/delete")
  @HttpCode(200)
  bulkDelete(@Body(new ZodBodyPipe(bulkDeleteSchema)) dto: BulkDeleteInput) {
    return this.inquiries.bulkRemove(dto);
  }

  @Roles(Role.ADMIN)
  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.inquiries.remove(id);
  }
}
