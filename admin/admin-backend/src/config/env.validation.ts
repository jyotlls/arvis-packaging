import { z } from "zod";

const baseSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default("api/v1"),
  CORS_ORIGINS: z.string().default(""),
  ADMIN_PASSWORD_RESET_URL: z.url({ protocol: /^https?$/ }).optional(),
  DATABASE_URL: z.url({ error: "is required and must be a valid URL" }),
  // Pre-fills the setup wizard.
  PROJECT_NAME: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().default(7),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false"),
  // Uploads are stored on local disk and served by the API at PUBLIC_API_URL/media/...
  UPLOAD_DIR: z.string().default("storage"),
  PUBLIC_API_URL: z.url().default("http://localhost:4000"),
  // Public base URL images are linked with. Defaults to PUBLIC_API_URL/media; set it when the gateway
  // serves /media on another host (e.g. the website domain).
  MEDIA_PUBLIC_URL: z.url().optional().or(z.literal("")),
  LOGIN_RATE_LIMIT: z.coerce.number().int().min(1).default(5),
  ENABLE_DOCS: z.enum(["true", "false"]).default("false"),
  SMTP_HOST: z.string(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  // Optional: Brevo HTTP API key. When set, mail goes through Brevo instead of SMTP (MAIL_FROM must be a verified sender).
  BREVO_API_KEY: z.string().optional(),
  MAIL_FROM: z.string(),
  // Optional: HTTPS SMS gateway URL, used only when SMS notifications are enabled in settings.
  SMS_GATEWAY_URL: z.url().refine((url) => new URL(url).protocol === "https:", "Use an HTTPS SMS gateway URL").optional(),
  SENTRY_DSN: z.string().optional(),
  // Optional: Cloudflare Turnstile secret. When set, the public inquiry form must carry a valid captcha token.
  TURNSTILE_SECRET_KEY: z.string().optional(),
  // Optional: Google reCAPTCHA (v2 checkbox / v3) secret. When set (and Turnstile is not), inquiries must carry a valid token.
  RECAPTCHA_SECRET_KEY: z.string().optional(),
  SENTRY_ENVIRONMENT: z.string().optional(),
  APP_VERSION: z.string().optional(),
  LOG_LEVEL: z.string().default("info"),
  // Proxy hops to trust for X-Forwarded-For (1 = a single Nginx in front).
  TRUST_PROXY: z.string().default("1"),
  BODY_LIMIT: z.string().default("1mb"),
});

// Stricter rules that apply only in production so dev defaults keep working.
const schema = baseSchema.superRefine((env, ctx) => {
  if (env.NODE_ENV !== "production") return;
  const fail = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });

  if (
    env.JWT_ACCESS_SECRET.length < 32 ||
    env.JWT_ACCESS_SECRET.toLowerCase().includes("change-me")
  ) {
    fail(
      "JWT_ACCESS_SECRET",
      "must be at least 32 chars and must not contain 'change-me'",
    );
  }
  if (env.COOKIE_SECURE !== "true") fail("COOKIE_SECURE", "must be 'true'");
  const origins = env.CORS_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (origins.length === 0) {
    fail("CORS_ORIGINS", "must list at least one origin");
  }
  if (origins.includes("*")) fail("CORS_ORIGINS", "must not contain '*'");
  if (env.LOGIN_RATE_LIMIT > 20) {
    fail("LOGIN_RATE_LIMIT", "must be 20 or lower in production");
  }
});

export type Env = z.infer<typeof schema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = schema.safeParse(config);
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.join(".") || "env"}: ${i.message}`,
    );
    throw new Error(`Invalid environment:\n${lines.join("\n")}`);
  }
  return result.data;
}
