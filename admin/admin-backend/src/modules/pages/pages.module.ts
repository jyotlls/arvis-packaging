import { Module } from "@nestjs/common";
import { PagesController } from "./pages.controller";
import { PagesPublicController } from "./pages-public.controller";
import { PagesService } from "./pages.service";

@Module({
  controllers: [PagesController, PagesPublicController],
  providers: [PagesService],
  exports: [PagesService],
})
export class PagesModule {}
