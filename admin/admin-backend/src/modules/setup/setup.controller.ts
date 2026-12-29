import { Body, Controller, Get, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/public.decorator";
import { ZodBodyPipe } from "../../common/crud/zod-body.pipe";
import { SetupService, setupSchema, type SetupInput } from "./setup.service";

/** First-run wizard endpoints. Both stop working for good once an admin user exists. */
@ApiTags("setup")
@Public()
@Controller("setup")
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  @Get("status")
  async status() {
    return {
      needsSetup: await this.setup.needsSetup(),
      database: this.setup.databaseName(),
      projectName: this.setup.projectName(),
      meta: await this.setup.meta(),
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  run(@Body(new ZodBodyPipe(setupSchema)) body: SetupInput) {
    return this.setup.run(body);
  }
}
