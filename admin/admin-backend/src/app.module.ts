import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { LoggerModule } from "nestjs-pino";
import pino from "pino";
import { validateEnv } from "./config/env.validation";
import { PrismaModule } from "./infrastructure/prisma/prisma.module";
import { StorageModule } from "./infrastructure/storage/storage.module";
import { MailModule } from "./infrastructure/mail/mail.module";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { RolesGuard } from "./common/guards/roles.guard";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { MediaModule } from "./modules/media/media.module";
import { HealthModule } from "./modules/health/health.module";
import { PagesModule } from "./modules/pages/pages.module";
import { MenusModule } from "./modules/menus/menus.module";
import { FeaturesModule } from "./modules/features/features.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { AuditModule } from "./modules/audit/audit.module";
import { ContentModule } from "./modules/content/content.module";
import { InquiriesModule } from "./modules/inquiries/inquiries.module";
import { BlogModule } from "./modules/blog/blog.module";
import { NewsModule } from "./modules/news/news.module";
import { ProductsModule } from "./modules/products/products.module";
import { SetupModule } from "./modules/setup/setup.module";
import { CrudModule } from "./common/crud/crud.module";
import { FeatureGuard } from "./common/features/feature.guard";
import { AuditInterceptor } from "./modules/audit/audit.interceptor";

/**
 * pino-pretty is a devDependency: the pm2 deploy installs it, the pruned Docker image does not.
 * Pretty output is the default so `pm2 logs` stays readable; LOG_FORMAT=json forces raw JSON.
 */
function hasPrettyPrinter(): boolean {
  try {
    require.resolve("pino-pretty");
    return true;
  } catch {
    return false;
  }
}

type LogRequest = {
  method?: string;
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
};

/** Morgan's client field: the first hop of x-forwarded-for (nginx), else the socket address. */
function clientIp(req: LogRequest): string {
  const forwarded = req.headers?.["x-forwarded-for"];
  const raw = (Array.isArray(forwarded) ? forwarded[0] : forwarded) ?? req.socket?.remoteAddress ?? "-";
  return String(raw).split(",")[0].trim() || "-";
}

const usePrettyLogs = process.env.LOG_FORMAT !== "json" && hasPrettyPrinter();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? "info",
        // Readable date-time instead of pino's raw epoch milliseconds.
        timestamp: pino.stdTimeFunctions.isoTime,
        // One line per request: no pid/hostname noise, level as a word ("info", "warn").
        base: null,
        formatters: { level: (label) => ({ level: label }) },
        // Request line: 2026-12-07 07:40:36 GET /api/v1/public/menus 200 12.345 ms - 3256
        customSuccessMessage: (req, res, responseTime) => {
          const bytes = (res as { getHeader?: (name: string) => unknown }).getHeader?.("content-length") ?? "-";
          return `${req.method} ${req.url} ${res.statusCode} ${responseTime.toFixed(3)} ms - ${bytes}`;
        },
        customErrorMessage: (req, res, err) => {
          const bytes = (res as { getHeader?: (name: string) => unknown }).getHeader?.("content-length") ?? "-";
          return `${req.method} ${req.url} ${res.statusCode} - ${bytes} ${err.message}`;
        },
        // The default serializers dump every header into every line (the long helmet CSP string
        // included). A request log only needs id + method + url + client ip, and the status code.
        serializers: {
          req: (req: LogRequest & { id?: unknown }) => ({
            id: req.id,
            method: req.method,
            url: req.url,
            ip: clientIp(req),
          }),
          res: (res: { statusCode?: number }) => ({ statusCode: res.statusCode }),
        },
        // pino-http never logs request bodies; the body/password paths are a safety net.
        redact: {
          paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            'res.headers["set-cookie"]',
            "req.body",
            "*.password",
            "*.refreshToken",
            "*.authorization",
            "*.cookie",
          ],
          censor: "[Redacted]",
        },
        transport: usePrettyLogs
          ? {
              target: "pino-pretty",
              options: {
                // Local server time, e.g. 2026-12-07 12:15:39.275
                translateTime: "SYS:yyyy-mm-dd HH:MM:ss.l",
                singleLine: true,
                // The message already carries ip/method/url/status/time; drop the duplicate fields.
                ignore: "pid,hostname,req,res,responseTime",
              },
            }
          : undefined,
      },
    }),
    // Limits per client IP per minute: 1000 globally (covers /public/* and the admin API).
    // 5 on POST /public/inquiries, LOGIN_RATE_LIMIT (default 5) on sign-in; health is exempt.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1000 }]),
    PrismaModule,
    StorageModule,
    MailModule,
    AuthModule,
    UsersModule,
    MediaModule,
    HealthModule,
    PagesModule,
    MenusModule,
    CrudModule,
    FeaturesModule,
    SettingsModule,
    AuditModule,
    ContentModule,
    InquiriesModule,
    BlogModule,
    NewsModule,
    ProductsModule,
    SetupModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    // Order matters: throttle -> authenticate -> authorize
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: FeatureGuard },
  ],
})
export class AppModule {}
