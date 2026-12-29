# Admin platform

One admin panel (reused unchanged for every client) → MySQL → a public API that the client's own website reads.

```
admin-web (React, :5173)  ──►  admin-backend (NestJS, :4000)  ──►  MySQL 8 (:3306)
                                      │  /api/v1/public/*  (read-only, published content only)
                                      ▼
                               client's own website (any stack)
```

## One-click start (recommended)

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Or double-click `start.cmd`. On a fresh extract the script asks once for the project
name, database name, MySQL details, site name, category (website / ceramic tiles / other),
target audience and administrator account. It then creates the `.env` files, generates the
JWT secret, installs dependencies, creates the database, runs Prisma migrations, starts the
API + admin panel, inserts the base data (settings, starter pages, first admin) and opens
your browser. Re-running is safe: finished steps are skipped.

Optional: `-NoStart`, `-NoBrowser`, `-Wizard`, `-ForceInstall`, or pre-set answers
`-ProjectName`, `-DatabaseName`, `-DatabaseUrl`, `-MysqlUser`, `-MysqlPassword`,
`-MysqlHost`, `-MysqlPort`, `-SiteName`, `-Category website|ceramic_tiles|other`,
`-Audience domestic|international|other`, `-AdminName`, `-AdminEmail`, `-AdminPassword`.

Choosing category **Ceramic tiles** enables Products, Categories, Attributes, Variants and
E-catalogue automatically (see `docs/categories/ceramic-tiles.md`).

To create another website, extract a fresh zip into a new folder and run `start.ps1` again,
or run `start.ps1 -ProjectName "Client Two" -DatabaseName client_two` in the same folder.

## Manual setup

Prerequisites: Node 22.12+ and MySQL 8 running on port 3306. You can still follow the manual
steps instead of `start.ps1`:

1. Create an empty database, for example `client_db`.
2. Configure the API:
   ```
   cd admin-backend
   copy .env.example .env
   ```
   Set `DATABASE_URL` (for example `mysql://root:PASSWORD@localhost:3306/client_db`), `JWT_ACCESS_SECRET`
   (a long random string) and `SEED_ADMIN_PASSWORD`.
3. Install and set up the database:
   ```
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Configure and install the admin panel:
   ```
   cd ../admin-web
   copy .env.example .env
   npm ci
   ```
5. Start both apps. From the repo root run `powershell -ExecutionPolicy Bypass -File .\dev.ps1`, or start them yourself with `npm run start:dev` in `admin-backend` and `npm run dev` in `admin-web`.
6. Open http://localhost:5173. A fresh database shows the setup wizard (site name, contacts, administrator account, modules).

| What               | Address                      |
| ------------------ | ---------------------------- |
| Admin panel        | http://localhost:5173        |
| API                | http://localhost:4000/api/v1 |
| API docs (Swagger) | http://localhost:4000/docs   |

## Tests

```
cd admin-backend
npm test
```

## Sharing the project

Build the zip with `powershell -ExecutionPolicy Bypass -File .\scripts\make-zip.ps1`. The zip leaves out `node_modules`, `.git`, build output, uploaded files, storage and every real `.env` file (only `.env.example` templates are kept), and validates the archive before finishing. Extract the zip on another machine, check Node.js and MySQL are installed, and run `start.ps1` (or double-click `start.cmd`).

See `admin-backend/ARCHITECTURE.md` for the module map, the feature flags and the public API.
Reusable features are grouped by industry category under [`docs/categories/`](docs/categories/README.md)
(starting with [Ceramic / Tiles](docs/categories/ceramic-tiles.md)); client-specific work stays out of the base.
