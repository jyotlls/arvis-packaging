import type { Paginated, User } from "@/types/api";

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api/v1";

export class ApiError extends Error {
  status: number;
  /** Individual validation messages ("field: problem") when the API returned several. */
  issues: string[];

  constructor(status: number, message: string, issues: string[] = []) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: Paginated<unknown>["meta"];
  message?: string | string[];
}

interface Session {
  accessToken: string;
  user: User;
}

// The access token lives only in memory; the refresh token is an httpOnly cookie.
let accessToken: string | null = null;
let onSessionLost: (() => void) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionLostHandler = (fn: (() => void) | null) => {
  onSessionLost = fn;
};

let refreshing: Promise<Session> | null = null;

/**
 * Single-flight: the backend rotates refresh tokens and treats reuse as theft,
 * so concurrent callers (e.g. React StrictMode) must share one request.
 */
export function refreshSession(): Promise<Session> {
  refreshing ??= raw<Session>("/admin/auth/refresh", { method: "POST" })
    .then((res) => {
      accessToken = res.data.accessToken;
      return res.data;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function raw<T>(
  path: string,
  init: RequestInit = {},
): Promise<Envelope<T>> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (res.status === 204) return { success: true, data: undefined as T };

  const body = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !body?.success) {
    const issues = Array.isArray(body?.message) ? body.message : [];
    const message = issues.length
      ? issues.join(", ")
      : (body?.message as string | undefined);
    throw new ApiError(res.status, message ?? res.statusText, issues);
  }
  return body;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<Envelope<T>> {
  try {
    return await raw<T>(path, init);
  } catch (err) {
    const isAuthCall = path.startsWith("/admin/auth/");
    if (!(err instanceof ApiError) || err.status !== 401 || isAuthCall)
      throw err;
    try {
      await refreshSession();
    } catch {
      accessToken = null;
      onSessionLost?.();
      throw err;
    }
    return raw<T>(path, init);
  }
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

export const api = {
  get: async <T>(path: string) => (await request<T>(path)).data,
  list: async <T>(path: string): Promise<Paginated<T>> => {
    const res = await request<T[]>(path);
    return { items: res.data, meta: res.meta! };
  },
  post: async <T>(path: string, body?: unknown) =>
    (
      await request<T>(path, {
        method: "POST",
        ...(body === undefined ? {} : json(body)),
      })
    ).data,
  put: async <T>(path: string, body: unknown) =>
    (await request<T>(path, { method: "PUT", ...json(body) })).data,
  patch: async <T>(path: string, body: unknown) =>
    (await request<T>(path, { method: "PATCH", ...json(body) })).data,
  delete: async <T = void>(path: string) =>
    (await request<T>(path, { method: "DELETE" })).data,
  login: async (email: string, password: string) => {
    const res = await raw<Session | { challengeId: string }>("/admin/auth/login", {
      method: "POST",
      ...json({ email, password }),
    });
    if ("accessToken" in res.data) accessToken = res.data.accessToken;
    return res.data;
  },
  verifyLogin: async (challengeId: string, code: string) => {
    const res = await raw<Session>("/admin/auth/login/verify", {
      method: "POST",
      ...json({ challengeId, code }),
    });
    accessToken = res.data.accessToken;
    return res.data;
  },
  logout: async () => {
    try {
      await raw("/admin/auth/logout", { method: "POST" });
    } finally {
      accessToken = null;
    }
  },
};
