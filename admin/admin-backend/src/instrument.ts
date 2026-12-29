import * as Sentry from "@sentry/nestjs";

// Must be imported first in main.ts. No-ops when SENTRY_DSN is empty.
// Only 5xx reach Sentry: AllExceptionsFilter calls captureException solely for those.
Sentry.init({
  dsn: process.env.SENTRY_DSN || undefined,
  enabled: !!process.env.SENTRY_DSN,
  environment:
    process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
  release: process.env.APP_VERSION || undefined,
  beforeSend(event) {
    if (event.request) {
      delete event.request.cookies;
      delete event.request.data;
      delete event.request.query_string;
      if (event.request.headers) {
        for (const key of Object.keys(event.request.headers)) {
          if (/^(authorization|cookie|set-cookie|x-api-key)$/i.test(key)) {
            delete event.request.headers[key];
          }
        }
      }
    }
    return event;
  },
});
