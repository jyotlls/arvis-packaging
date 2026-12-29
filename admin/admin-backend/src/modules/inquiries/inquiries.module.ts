import { Module } from "@nestjs/common";
import { InquiriesController } from "./inquiries.controller";
import { InquiriesPublicController } from "./inquiries-public.controller";
import { InquiriesService } from "./inquiries.service";

@Module({
  controllers: [InquiriesController, InquiriesPublicController],
  providers: [InquiriesService],
  exports: [InquiriesService],
})
export class InquiriesModule {}
