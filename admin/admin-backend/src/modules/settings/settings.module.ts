import { Global, Module } from "@nestjs/common";
import { SettingsController, SiteController } from "./settings.controller";
import { SettingsService } from "./settings.service";

@Global()
@Module({
  controllers: [SettingsController, SiteController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
