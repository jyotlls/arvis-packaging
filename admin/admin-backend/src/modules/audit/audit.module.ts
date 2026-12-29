import { Module } from "@nestjs/common";
import { AccessLogController } from "./access-log.controller";
import { AuditInterceptor } from "./audit.interceptor";

@Module({
  controllers: [AccessLogController],
  providers: [AuditInterceptor],
  exports: [AuditInterceptor],
})
export class AuditModule {}
