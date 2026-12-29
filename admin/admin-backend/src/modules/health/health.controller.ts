import {
  Controller,
  Get,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/public.decorator";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

const CHECK_TIMEOUT_MS = 2000;

async function withTimeout(task: Promise<unknown>, name: string) {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${name} check timed out`)),
          CHECK_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness: no dependencies, so a DB blip never gets the container restarted. */
  @Get()
  live() {
    return { status: "ok", info: {}, error: {}, details: {} };
  }

  /** Readiness: 200 only when MySQL answers; 503 names the failures. */
  @Get("ready")
  async ready() {
    const checks = {
      database: () => this.prisma.$queryRaw`SELECT 1`,
    };
    const details: Record<string, { status: "up" | "down"; message?: string }> =
      {};
    await Promise.all(
      Object.entries(checks).map(async ([name, run]) => {
        try {
          await withTimeout(Promise.resolve().then(run), name);
          details[name] = { status: "up" };
        } catch (err) {
          details[name] = {
            status: "down",
            message: err instanceof Error ? err.message : "check failed",
          };
        }
      }),
    );

    const failed = Object.values(details).some((d) => d.status === "down");
    const body = {
      status: failed ? "error" : "ok",
      info: Object.fromEntries(
        Object.entries(details).filter(([, d]) => d.status === "up"),
      ),
      error: Object.fromEntries(
        Object.entries(details).filter(([, d]) => d.status === "down"),
      ),
      details,
    };
    if (failed) {
      // The global filter only forwards `message`, so name the failing dependencies there.
      const names = Object.entries(details)
        .filter(([, d]) => d.status === "down")
        .map(([n, d]) => `${n} (${d.message})`);
      throw new ServiceUnavailableException(`Not ready: ${names.join(", ")}`);
    }
    return body;
  }
}
