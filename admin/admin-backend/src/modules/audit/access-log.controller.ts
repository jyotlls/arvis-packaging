import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { Prisma, Role } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

const int = (v: unknown, fallback: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : fallback;
};

@ApiTags("access-log")
@ApiBearerAuth()
@Feature("access_log")
@Roles(Role.ADMIN)
@Controller("admin/access-log")
export class AccessLogController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query() q: Record<string, string | undefined>) {
    const page = int(q.page, 1, 100_000);
    const limit = int(q.limit, 25, 100);
    const where: Prisma.AuditLogWhereInput = {
      ...(q.entity && { entity: q.entity }),
      ...(q.action && { action: q.action }),
      ...(q.userId && { userId: q.userId }),
      ...((q.from || q.to) && {
        createdAt: {
          ...(q.from &&
            !Number.isNaN(Date.parse(q.from)) && { gte: new Date(q.from) }),
          ...(q.to &&
            !Number.isNaN(Date.parse(q.to)) && { lte: new Date(q.to) }),
        },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  /** Values for the filter drop-downs. */
  @Get("filters")
  async filters() {
    const [entities, actions] = await Promise.all([
      this.prisma.auditLog.findMany({
        distinct: ["entity"],
        select: { entity: true },
        orderBy: { entity: "asc" },
      }),
      this.prisma.auditLog.findMany({
        distinct: ["action"],
        select: { action: true },
        orderBy: { action: "asc" },
      }),
    ]);
    return {
      entities: entities.map((e) => e.entity),
      actions: actions.map((a) => a.action),
    };
  }
}
