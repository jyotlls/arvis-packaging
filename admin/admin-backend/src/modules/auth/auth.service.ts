import { BadRequestException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { User } from "../../generated/prisma/client";
import * as argon2 from "argon2";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";
import { MailService } from "../../infrastructure/mail/mail.service";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

/**
 * A refresh response can be lost (tab closed or reloaded mid-request, flaky network): the server has rotated
 * the token but the browser still holds the old one. Re-presenting it within this window is treated as that
 * benign case; later reuse is treated as theft and ends every session of the user.
 */
const REUSE_LEEWAY_MS = 30_000;
const LOGIN_CODE_TTL_MS = 10 * 60_000;
const LOGIN_CODE_ATTEMPTS = 5;
const BROWSER_TRUST_TTL_MS = 24 * 60 * 60_000;
const PASSWORD_RESET_TTL_MS = 30 * 60_000;

type SessionMeta = { ip?: string; userAgent?: string };

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const passwordVersion = sha256;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  async sendPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) throw new BadRequestException("This email address is not registered.");
    if (!user.isActive) throw new BadRequestException("Your account is inactive. Please contact an administrator.");

    void this.deliverPasswordReset(user).catch(() => {
      this.logger.warn("Password reset email could not be sent");
    });
  }

  private async deliverPasswordReset(user: User) {
    const expires = Date.now() + PASSWORD_RESET_TTL_MS;
    const token = `${user.id}.${expires}.${this.resetSignature(user, expires)}`;
    const adminOrigin = this.config.get<string>("CORS_ORIGINS")?.split(",")[0]?.trim() || "http://localhost:5173";
    const url = new URL(this.config.get<string>("ADMIN_PASSWORD_RESET_URL") || "/reset-password", adminOrigin);
    url.hash = token;
    const href = url.href.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    await this.mail.send({
      to: user.email,
      subject: "Reset your admin password",
      text: `Open this link to reset your password within 30 minutes: ${url.href}\nIf you didn't request this, you can ignore this email.`,
      html: `<p><a href="${href}">Reset your admin password</a>. This link expires in 30 minutes.</p><p>If you didn't request this, you can ignore this email.</p>`,
    });
  }

  async resetPassword(token: string, password: string) {
    const invalid = () => new BadRequestException("This reset link is invalid or expired. Request a new link.");
    const [id, expiry, signature] = token.split(".");
    const expires = Number(expiry);
    if (!Number.isSafeInteger(expires) || expires <= Date.now() || !/^[a-f0-9]{64}$/.test(signature ?? "")) {
      throw invalid();
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user?.isActive || !timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(this.resetSignature(user, expires), "hex"))) {
      throw invalid();
    }
    await this.replacePassword(user, password, invalid, expires);
  }

  async changePassword(id: string, currentPassword: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user?.isActive || !(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new BadRequestException("Current password is incorrect.");
    }
    if (password === currentPassword) {
      throw new BadRequestException("Choose a different new password.");
    }
    await this.replacePassword(user, password, () => new BadRequestException("Your account changed. Please sign in again."));
  }

  private async replacePassword(user: User, password: string, invalid: () => BadRequestException, expires?: number) {
    const { id } = user;
    const passwordHash = await argon2.hash(password);
    await this.prisma.$transaction(async (tx) => {
      if (expires !== undefined && expires <= Date.now()) throw invalid();
      const updated = await tx.user.updateMany({
        where: { id, email: user.email, isActive: true, passwordHash: user.passwordHash },
        data: { passwordHash, otpTrustHash: null, otpTrustedUntil: null },
      });
      if (!updated.count) throw invalid();
      await tx.refreshToken.deleteMany({ where: { userId: id } });
      await tx.loginCode.deleteMany({ where: { userId: id } });
    });
  }

  private resetSignature(user: User, expires: number) {
    return createHmac("sha256", this.config.getOrThrow<string>("JWT_ACCESS_SECRET"))
      .update(JSON.stringify(["password-reset", user.id, user.email, user.passwordHash, expires]))
      .digest("hex");
  }

  async login(email: string, password: string, meta: SessionMeta, browserToken?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    // Same error for unknown user / bad password / inactive to avoid enumeration.
    if (
      !user?.isActive ||
      !(await argon2.verify(user.passwordHash, password))
    ) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const now = new Date();
    const trustHash = meta.ip && browserToken
      ? this.hashBrowserTrust(meta.ip, browserToken, user)
      : null;
    const hasBrowserTrust =
      trustHash &&
      user.otpTrustHash === trustHash &&
      user.otpTrustedUntil &&
      user.otpTrustedUntil > now;
    if (!user.twoFactorEnabled || hasBrowserTrust) {
      const signedInUser = await this.prisma.user.update({
        where: {
          id: user.id,
          isActive: true,
          email: user.email,
          passwordHash: user.passwordHash,
          twoFactorEnabled: user.twoFactorEnabled,
          ...(user.twoFactorEnabled && {
            otpTrustHash: trustHash,
            otpTrustedUntil: { gt: now },
          }),
        },
        data: { lastLoginAt: now },
      });
      return this.issueTokens(signedInUser, meta);
    }

    const challengeId = randomBytes(32).toString("hex");
    const code = randomInt(1_000_000).toString().padStart(6, "0");
    const challenge = {
      challengeId,
      codeHash: this.hashLoginCode(challengeId, code, user),
      expiresAt: new Date(Date.now() + LOGIN_CODE_TTL_MS),
      attemptsLeft: LOGIN_CODE_ATTEMPTS,
    };
    await this.prisma.loginCode.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...challenge },
      update: challenge,
    });
    try {
      await this.mail.send({
        to: user.email,
        subject: "Your admin sign-in code",
        text: `Your admin sign-in code is ${code}. It expires in 10 minutes. If you didn't request this code, you can ignore this email.`,
        html: `<p>Your admin sign-in code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you didn't request this code, you can ignore this email.</p>`,
      });
    } catch {
      await this.prisma.loginCode.deleteMany({ where: { challengeId } });
      throw new ServiceUnavailableException("Could not send a sign-in code. Please try again.");
    }
    return { challengeId };
  }

  async verifyLogin(
    challengeId: string,
    code: string,
    meta: SessionMeta,
  ) {
    const invalidCode = "Invalid or expired sign-in code. Try again or start over.";
    const challenge = await this.prisma.loginCode.findUnique({
      where: { challengeId },
      include: { user: true },
    });
    if (!challenge?.user.isActive || !challenge.user.twoFactorEnabled) {
      throw new UnauthorizedException(invalidCode);
    }

    const { user } = challenge;
    const where = {
      challengeId,
      expiresAt: { gt: new Date() },
      attemptsLeft: { gt: 0 },
      user: { isActive: true, twoFactorEnabled: true, email: user.email, passwordHash: user.passwordHash },
    };
    const codeHash = this.hashLoginCode(challengeId, code, user);
    // Consume the challenge atomically so simultaneous requests can only sign in once.
    const consumed = await this.prisma.loginCode.deleteMany({ where: { ...where, codeHash } });
    if (!consumed.count) {
      await this.prisma.loginCode.updateMany({
        where: { ...where, codeHash: { not: codeHash } },
        data: { attemptsLeft: { decrement: 1 } },
      });
      throw new UnauthorizedException(invalidCode);
    }

    const verifiedAt = new Date();
    const browserTrust = meta.ip
      ? {
          token: randomBytes(32).toString("hex"),
          expiresAt: new Date(verifiedAt.getTime() + BROWSER_TRUST_TTL_MS),
        }
      : null;
    const signedInUser = await this.prisma.user.update({
      where: { id: user.id, isActive: true, twoFactorEnabled: true, email: user.email, passwordHash: user.passwordHash },
      data: {
        lastLoginAt: verifiedAt,
        otpTrustHash: meta.ip && browserTrust
          ? this.hashBrowserTrust(meta.ip, browserTrust.token, user)
          : null,
        otpTrustedUntil: browserTrust?.expiresAt ?? null,
      },
    });
    return { session: await this.issueTokens(signedInUser, meta), browserTrust };
  }

  private hashLoginCode(challengeId: string, code: string, user: User) {
    return createHmac("sha256", this.config.getOrThrow<string>("JWT_ACCESS_SECRET"))
      .update(JSON.stringify(["login-code", challengeId, code, user.email, user.passwordHash]))
      .digest("hex");
  }

  private hashBrowserTrust(ip: string, browserToken: string, user: User) {
    return createHmac("sha256", this.config.getOrThrow<string>("JWT_ACCESS_SECRET"))
      .update(JSON.stringify(["trusted-login-browser", ip, browserToken, user.id, user.email, user.passwordHash]))
      .digest("hex");
  }

  /** Rotating refresh: old token is revoked on use; reuse of a revoked token revokes the whole family. */
  async refresh(
    rawToken: string | undefined,
    meta: SessionMeta,
  ) {
    if (!rawToken) throw new UnauthorizedException();
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: { user: true },
    });
    if (!stored) throw new UnauthorizedException();
    const justRotated =
      !!stored.revokedAt &&
      Date.now() - stored.revokedAt.getTime() <= REUSE_LEEWAY_MS;
    if (stored.revokedAt && !justRotated) {
      await this.revokeAll(stored.userId);
      throw new UnauthorizedException();
    }
    if (stored.expiresAt < new Date() || !stored.user.isActive)
      throw new UnauthorizedException();

    if (!stored.revokedAt) {
      await this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });
    }
    return this.issueTokens(stored.user, meta);
  }

  async logout(rawToken: string | undefined) {
    if (!rawToken) return;
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  revokeAll(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(
    user: User,
    meta: SessionMeta,
  ) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      passwordVersion: passwordVersion(user.passwordHash),
    });
    const refreshToken = randomBytes(48).toString("base64url");
    const days = this.config.getOrThrow<number>("JWT_REFRESH_TTL_DAYS");
    await this.prisma.$transaction(async (tx) => {
      // Serialize session creation with the password reset and its session cleanup.
      const current = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM users
        WHERE id = ${user.id} AND isActive = 1 AND BINARY passwordHash = ${user.passwordHash}
        FOR UPDATE
      `;
      if (!current.length) throw new UnauthorizedException();
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256(refreshToken),
          ip: meta.ip,
          userAgent: meta.userAgent,
          expiresAt: new Date(Date.now() + days * 86_400_000),
        },
      });
    });
    return {
      accessToken,
      refreshToken,
      refreshMaxAgeMs: days * 86_400_000,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    };
  }
}
