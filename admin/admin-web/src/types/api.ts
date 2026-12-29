export type Role = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Media {
  id: string;
  key: string;
  filename: string;
  mimeType: string;
  size: number;
  alt: string | null;
  url: string;
  createdAt: string;
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}
