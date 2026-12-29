import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Role } from "../../generated/prisma/client";
import type { AuthUser } from "../../common/decorators/current-user.decorator";
import * as argon2 from "argon2";
import {
  PaginationQueryDto,
  paginated,
} from "../../common/dto/pagination-query.dto";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

// Never expose passwordHash.
const select = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  twoFactorEnabled: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PaginationQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        select,
        skip: q.skip,
        take: q.limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.user.count(),
    ]);
    return paginated(items, total, q);
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  /** Only a SUPER_ADMIN may grant SUPER_ADMIN or touch an existing SUPER_ADMIN. */
  private assertCanManage(actor: AuthUser, targetRole: Role, newRole?: Role) {
    if (actor.role === Role.SUPER_ADMIN) return;
    if (targetRole === Role.SUPER_ADMIN || newRole === Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Only a super admin can manage super admins",
      );
    }
  }

  async create(actor: AuthUser, dto: CreateUserDto) {
    this.assertCanManage(actor, dto.role, dto.role);
    const { password, ...rest } = dto;
    return this.prisma.user.create({
      data: {
        ...rest,
        email: dto.email.toLowerCase(),
        passwordHash: await argon2.hash(password),
      },
      select,
    });
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    if (dto.twoFactorEnabled !== undefined && actor.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException("Only a super admin can change two-factor authentication");
    }
    const target = await this.get(id);
    this.assertCanManage(actor, target.role, dto.role);
    const { password, ...rest } = dto;
    const twoFactorChanged = dto.twoFactorEnabled !== undefined &&
      dto.twoFactorEnabled !== target.twoFactorEnabled;
    const update = this.prisma.user.update({
      where: { id },
      data: {
        ...rest,
        ...(password && { passwordHash: await argon2.hash(password) }),
        ...(twoFactorChanged && { otpTrustHash: null, otpTrustedUntil: null }),
      },
      select,
    });
    if (!twoFactorChanged) return update;

    const [updated] = await this.prisma.$transaction([
      update,
      this.prisma.loginCode.deleteMany({ where: { userId: id } }),
    ]);
    return updated;
  }

  remove(id: string) {
    return this.prisma.user.delete({ where: { id }, select });
  }
}
