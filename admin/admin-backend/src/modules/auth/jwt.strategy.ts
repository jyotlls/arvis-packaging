import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Role } from "../../generated/prisma/client";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { AuthUser } from "../../common/decorators/current-user.decorator";
import { passwordVersion } from "./auth.service";

interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  passwordVersion?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow("JWT_ACCESS_SECRET"),
    });
  }

  /** Re-check the user each request so deactivation takes effect immediately. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user?.isActive || payload.passwordVersion !== passwordVersion(user.passwordHash)) {
      throw new UnauthorizedException();
    }
    return { id: user.id, email: user.email, role: user.role };
  }
}
