import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Request } from "express";
import { Observable, tap } from "rxjs";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VERBS: Record<string, string> = {
  POST: "create",
  PUT: "update",
  PATCH: "update",
  DELETE: "delete",
};

/** A successful login has no `req.user` yet; read the id from the response instead. */
const loginUserId = (body: unknown): string | undefined => {
  const data =
    (body as { data?: { user?: { id?: unknown } } } | null)?.data ??
    (body as { user?: { id?: unknown } } | null);
  const id = (data as { user?: { id?: unknown } } | null | undefined)?.user?.id;
  return typeof id === "string" ? id : undefined;
};

/**
 * Writes one access-log row for every state-changing admin request (and every login attempt),
 * whether it succeeded or failed. Request bodies are never stored.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request & { user?: { id: string } }>();
    const segments = req.path.split("/").filter(Boolean);
    const adminAt = segments.indexOf("admin");
    if (!MUTATING.has(req.method) || adminAt < 0) return next.handle();

    const [entity = "admin", ...rest] = segments.slice(adminAt + 1);
    if (entity === "auth" && rest[0] === "refresh") return next.handle(); // background noise
    const res = http.getResponse<{ statusCode: number }>();

    const write = (statusCode: number, loggedInUserId?: string) =>
      void this.prisma.auditLog
        .create({
          data: {
            userId: req.user?.id ?? loggedInUserId ?? null,
            action:
              entity === "auth"
                ? `auth.${rest[0] ?? "request"}`
                : (VERBS[req.method] ?? req.method.toLowerCase()),
            entity,
            entityId: rest.find((s) => UUID_RE.test(s)) ?? null,
            method: req.method,
            path: req.path,
            statusCode,
            ip: req.ip,
            userAgent: req.headers["user-agent"]?.slice(0, 500),
            // Failed or anonymous logins have no user yet, so keep who tried.
            meta:
              entity === "auth" && typeof req.body?.email === "string"
                ? { email: req.body.email }
                : undefined,
          },
        })
        .catch((err: unknown) =>
          this.logger.warn(`access log write failed: ${String(err)}`),
        );

    return next.handle().pipe(
      tap({
        next: (body: unknown) => write(res.statusCode, loginUserId(body)),
        error: (err: { status?: number }) => write(err?.status ?? 500),
      }),
    );
  }
}
