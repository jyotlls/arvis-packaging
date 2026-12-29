import "./instrument";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { ValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { Env } from "./config/env.validation";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  const config = app.get(ConfigService<Env, true>);

  app.useLogger(app.get(Logger));
  // Behind Nginx the client IP arrives in X-Forwarded-For; needed for rate limits and the access log.
  // TRUST_PROXY: hop count ("1"), "true"/"false", or an Express subnet keyword.
  const proxy = config.get("TRUST_PROXY");
  app.set(
    "trust proxy",
    /^\d+$/.test(proxy)
      ? Number(proxy)
      : proxy === "true"
        ? true
        : proxy === "false"
          ? false
          : proxy,
  );
  app.disable("x-powered-by");
  app.useBodyParser("json", { limit: config.get("BODY_LIMIT") });
  // Uploads arrive as raw file bytes (PUT with the file's own content type).
  app.useBodyParser("raw", {
    type: ["image/*", "application/pdf"],
    limit: "100mb",
  });
  app.useBodyParser("urlencoded", {
    limit: config.get("BODY_LIMIT"),
    extended: true,
  });

  const isProd = config.get("NODE_ENV") === "production";
  const docsEnabled = !isProd || config.get("ENABLE_DOCS") === "true";
  app.use(
    helmet({
      // JSON API: no HTML to protect, but Swagger UI needs inline scripts/styles when docs are on.
      contentSecurityPolicy: docsEnabled
        ? undefined
        : {
            directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
          },
      hsts: isProd ? { maxAge: 31_536_000, includeSubDomains: true } : false,
      // Website and admin-web on other origins load media/API responses.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.useStaticAssets(config.get("UPLOAD_DIR"), {
    prefix: "/media/",
    setHeaders: (res, filePath) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      const url = new URL(res.req.url ?? "/", "http://localhost");
      if (filePath.toLowerCase().endsWith(".pdf") && url.searchParams.get("download") === "1") {
        res.setHeader("Content-Disposition", "attachment");
      }
      // An SVG opened directly may not run anything, whatever it contains.
      if (filePath.toLowerCase().endsWith(".svg")) {
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
        );
      }
    },
  });
  app.use(cookieParser());
  app.enableCors({
    origin: config.get("CORS_ORIGINS").split(",").filter(Boolean),
    credentials: true,
  });
  app.setGlobalPrefix(config.get("API_PREFIX"), {
    exclude: ["health", "health/ready"],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  if (docsEnabled) {
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("Admin API")
        .setVersion("1")
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup("docs", app, doc, {
      jsonDocumentUrl: "docs/openapi.json",
    });
  }

  if (isProd) await app.listen(config.get("PORT"));
  else await app.listen(config.get("PORT"), "127.0.0.1");
}

bootstrap();
