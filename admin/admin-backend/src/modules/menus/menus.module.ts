import { Module } from "@nestjs/common";
import { MenusController, MenusPublicController } from "./menus.controller";
import { MenusService } from "./menus.service";

@Module({
  controllers: [MenusController, MenusPublicController],
  providers: [MenusService],
})
export class MenusModule {}
