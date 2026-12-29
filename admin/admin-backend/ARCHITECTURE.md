# admin-backend architecture

NestJS modular monolith. **Admin API first** (`/api/v1/admin/*`); the client websites' public API
(`/api/v1/public/*`) is added later as separate controllers inside the same feature modules.

## Layout

```
prisma/            schema, migrations, seed
src/
  config/          zod-validated env (fails fast on boot)
  common/          cross-cutting: decorators, guards, filters, interceptors, shared DTOs
  infrastructure/  technical adapters: prisma, storage (local disk, served at /media), mail
  modules/         business features: auth, users, media, health  (+ services, posts, leads,
                   testimonials, settings — models already in schema.prisma)
```

Rules: controllers = HTTP + validation only; services = business logic + Prisma;
modules never import each other's internals, only exported services; infrastructure has no business logic.

## Request pipeline

Helmet/CORS -> Throttler -> JwtAuthGuard (global, opt-out via `@Public()`) -> RolesGuard (`@Roles()`)
-> ValidationPipe (whitelist) -> controller -> ResponseInterceptor `{success,data,meta}`
-> AllExceptionsFilter `{success:false,statusCode,message}` (5xx -> Sentry).

## Auth

Access JWT (15m, Bearer header, kept in memory by admin SPA). Refresh = opaque random token in
httpOnly SameSite=Strict cookie scoped to `/api/v1/admin/auth`, stored SHA-256 hashed, rotated on
every refresh; reuse of a revoked token revokes all sessions of that user. Passwords: argon2.
Roles: SUPER_ADMIN > ADMIN > EDITOR (SUPER_ADMIN passes every role check).

## Uploads

Client -> `POST /admin/media/presign` -> PUT file straight to R2/S3-compatible storage -> use `media.url`.
API never proxies file bytes.

## Adding a feature module

Copy `modules/users` shape: `dto/`, `*.service.ts`, `*.controller.ts` (`admin/<name>`), `*.module.ts`;
register in `app.module.ts`. Public endpoints later: `<name>.public.controller.ts` with `@Public()`
on `public/<name>`.

## API-first contract

Swagger at `/docs`, spec at `/docs/openapi.json`. Generate the typed client for admin/client sites from
it (e.g. `openapi-typescript` / `orval`) in the pnpm workspace `packages/api-client`.

## Local dev

```
cp .env.example .env
npm install
npm run prisma:generate && npm run prisma:migrate && npm run prisma:seed
npm run start:dev   # API on :4000, Swagger on /docs
```

## Production notes

Nginx terminates TLS and proxies `/api` to this container; set `COOKIE_SECURE=true`, real
`CORS_ORIGINS`, SMTP creds (or `BREVO_API_KEY`), `SENTRY_DSN`. The deploy kit runs
`prisma migrate deploy` on every upgrade.

## Stack notes

NestJS 12, Prisma 7 (driver adapter `@prisma/adapter-pg`, client generated to `src/generated/prisma`, config in
`prisma.config.ts`), TypeScript 6, Zod 4. Dev storage is RustFS (S3-compatible) because MinIO no longer
publishes public images; production uses Cloudflare R2 with the same S3 SDK.

## Admin panel (../admin-web)

Vite + React 19 + Tailwind 4 + React Router + TanStack Query. In dev, Vite proxies `/api` to `:4000`, so the
refresh cookie is same-origin. Access token is kept in memory; on load the app silently calls `/auth/refresh`.
Role rules are enforced by the API (`RolesGuard`, `UsersService.assertCanManage`); the UI only hides actions.

## One admin panel, many sites (module switches)

The same code and the same database schema are deployed for every client site. Each site decides which
modules exist through its own `settings.features` row (edit it in the panel: **Modules**, super admin only).

- Definitions live in `src/common/features/feature-defs.ts` (key, label, group, dependencies, default).
- `@Feature("key")` on a controller makes it answer **404** when the module is off (admin _and_ public).
  A module is only effective when everything it `requires` is on (e.g. variants needs products + attributes).
- The panel loads `GET /admin/features` and hides disabled modules from the sidebar, routes and dashboard.
- Nothing is deleted when a module is switched off; its tables simply stay unused.
- Industry category presets live in `src/common/features/industry-presets.ts` (first preset:
  `ceramic_tiles` → products, categories, attributes, variants, catalogues on). The setup wizard
  applies the preset for the chosen category. Reusable category features are documented in
  `../docs/categories/` (see `ceramic-tiles.md`).

## Module map

| Kind                                                                    | Modules                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Config-driven (`src/modules/content/resources.ts`, one zod schema each) | services, sliders, catalogs, gallery albums/images, testimonials, blog categories, contact locations, SEO page meta                                                                                                                                |
| Custom                                                                  | pages (blocks), menus (tree), blog (TOC, slug 301 history, scheduling), news & events, inquiries (honeypot, rate limit, mail), products / categories (materialised path) / attributes / variants (faceted filters), settings, access log, features |

Adding a simple module = one entry in `resources.ts` + one `ResourceDef` in `admin-web/src/features/resources/definitions.tsx`.

## Public API for client websites

`GET /public/site` (enabled modules + contact/social/SEO defaults) · `/public/menus` · `/public/pages/home|resolve` ·
`/public/services|sliders|catalogs|testimonials|gallery/*|contact-locations|seo/pages/:page` ·
`/public/blog` (+ `{redirectTo}` for old slugs) · `/public/news` · `/public/products` (faceted: `attr[slug]=a,b`) ·
`/public/categories` · `/public/attributes` · `POST /public/inquiries`.

## Gotchas learnt

- Zod 4 keeps `.default()` inside `.partial()`, which silently reset fields on PATCH. Use `toUpdateSchema()`
  (`src/common/zod.ts`) for update schemas. `nullText/nullUrl` make `""` clear a nullable column.
- Prisma 7 needs the `pg` driver adapter and a generated client in `src/generated/prisma`.
- Database: the developer's **Windows-installed MySQL 8 on port 3306** (not Docker).
