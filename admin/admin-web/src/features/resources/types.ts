import type { ReactNode } from "react";
import type { Role } from "@/types/api";
import type { FeatureKey } from "@/types/modules";

export type Row = Record<string, unknown> & { id: string };

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "image"
  | "file"
  | "number"
  | "switch"
  | "select"
  | "list"
  | "images"
  | "json"
  | "datetime"
  | "relation"
  | "catalog-category"
  | "multirelation";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  /** Occupies half the form width on wide screens. */
  half?: boolean;
  options?: { value: string; label: string }[];
  /** For `relation`: where to load choices from, and which key to show. */
  relation?: { path: string; labelKey: string };
  /** For `file`: also write the uploaded size (KB) into this field. */
  sizeField?: string;
  /** Hidden when editing an existing record (e.g. an immutable type). */
  createOnly?: boolean;
  /** Hidden when this module is switched off for the site. */
  feature?: FeatureKey;
}

export interface ColumnDef {
  key: string;
  label: string;
  render?: (row: Row) => ReactNode;
}

export interface FilterDef {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  /** Load the choices from another resource instead (e.g. every gallery album). */
  optionsFrom?: { path: string; labelKey: string };
}

export interface ResourceDef {
  /** Admin route, e.g. "services" -> /services, /services/new, /services/:id */
  route: string;
  /** API path under /admin, e.g. "services" */
  api: string;
  title: string;
  singular: string;
  description: string;
  feature: FeatureKey;
  fields: FieldDef[];
  columns: ColumnDef[];
  filters?: FilterDef[];
  searchable?: boolean;
  reorderable?: boolean;
  categoryFilter?: boolean;
  bulkDelete?: boolean;
  bulkStatus?: boolean;
  /** Values a brand-new record starts with. */
  defaults: Record<string, unknown>;
  deleteRoles?: Role[];
  emptyText?: string;
  editLabel?: (row: Row) => string;
  /** Maps a loaded record to form values when they differ (e.g. categories -> categoryIds). */
  toForm?: (row: Row) => Record<string, unknown>;
}
