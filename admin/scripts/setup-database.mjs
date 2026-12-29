// Creates the project database named in admin-backend/.env (DATABASE_URL=mysql://...).
// Uses the mariadb driver installed for the API, so the mysql client is not required.
// Usage: node setup-database.mjs ["mysql://user:password@host:3306/dbname"]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const backend = path.resolve(here, "..", "admin-backend");

function urlFromEnv() {
  const text = readFileSync(path.join(backend, ".env"), "utf8");
  const line = text.split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
  return line ? line.slice("DATABASE_URL=".length).trim() : "";
}

const raw = (process.argv[2] ?? "").trim() || urlFromEnv();
if (!raw) {
  console.error("No database URL: pass one or set DATABASE_URL in admin-backend/.env");
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(raw);
} catch {
  console.error("Not a valid mysql:// URL");
  process.exit(1);
}

const name = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
if (!parsed.hostname || !name) {
  console.error("The URL needs a host and a database name: mysql://user:pass@host:3306/dbname");
  process.exit(1);
}

const require = createRequire(path.join(backend, "package.json"));
let mariadb;
try {
  mariadb = require("mariadb");
} catch {
  console.error("API dependencies are not installed yet (run: cd admin-backend; npm ci)");
  process.exit(1);
}

const conn = await mariadb.createConnection({
  host: parsed.hostname,
  port: Number(parsed.port || 3306),
  user: decodeURIComponent(parsed.username),
  password: decodeURIComponent(parsed.password),
  connectTimeout: 5000,
});
try {
  await conn.query(
    "CREATE DATABASE IF NOT EXISTS `" + name.replace(/`/g, "``") + "` CHARACTER SET utf8mb4",
  );
  console.log(`database ready: ${name}`);
} finally {
  await conn.end();
}
