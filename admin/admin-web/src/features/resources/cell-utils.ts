import type { Row } from "./types";

export const text = (row: Row, key: string) =>
  row[key] == null || row[key] === "" ? "—" : String(row[key]);

export const joinList = (row: Row, key: string) =>
  Array.isArray(row[key]) && (row[key] as string[]).length
    ? (row[key] as string[]).join(", ")
    : "—";
