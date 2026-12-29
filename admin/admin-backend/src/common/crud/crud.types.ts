import type { z } from "zod";
import type { Role } from "../../generated/prisma/client";
import type { FeatureKey } from "../features/feature-defs";

export type Row = Record<string, unknown>;

export interface PublicReadConfig {
  /** Route under /public, e.g. "services" -> GET /public/services and /public/services/:slugOrId */
  path: string;
  /** Prisma `where` that limits what the website may see (e.g. only published rows). */
  where: Row;
  orderBy?: Row | Row[];
  /** Fields the website may read. Omit to return every column. */
  select?: Row;
  include?: Row;
  /** Look the single record up by this field in addition to id (default "slug"; false = id only). */
  lookupBy?: string | false;
}

export interface ResourceConfig {
  /** Route segment under /admin, e.g. "services". */
  path: string;
  /** Prisma delegate name, e.g. "service" for prisma.service. */
  model: string;
  tag: string;
  feature?: FeatureKey;
  /** Validates create bodies; updates use `schema.partial()`. */
  schema: z.ZodObject;
  search?: string[];
  /** Query-string fields matched exactly (booleans/enums), e.g. ["status", "isActive"]. */
  filters?: string[];
  sortable?: string[];
  orderBy?: Row | Row[];
  include?: Row;
  /** Field that holds the slug, and the field it is generated from when left blank. */
  slug?: { field?: string; from: string };
  /** Fields holding rich HTML that must be sanitised before saving. */
  html?: string[];
  /** Enables PUT /reorder, which rewrites `sortOrder` from an ordered id list. */
  reorderable?: boolean;
  /** Extra `where` merged into the admin list query (e.g. a category filter that includes descendants). */
  listWhere?: (query: Row) => Row;
  /** Opt-in (default off, 404 otherwise): POST /bulk-delete { ids } (max 100), restricted to `deleteRoles`. */
  bulkDelete?: boolean;
  /** Opt-in (default off, 404 otherwise): POST /bulk-status { ids, isActive }. Model must have `isActive`. */
  bulkStatus?: boolean;
  writeRoles?: Role[];
  deleteRoles?: Role[];
  beforeSave?: (data: Row, existing: Row | null) => Promise<Row> | Row;
  afterSave?: (saved: Row, existing: Row | null) => Promise<void> | void;
  public?: PublicReadConfig;
}
