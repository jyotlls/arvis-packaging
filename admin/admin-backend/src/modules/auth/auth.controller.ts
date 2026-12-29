import { Body, Controller, HttpCode, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { isIP } from "node:net";
import { Public } from "../../common/decorators/public.decorator";
import { CurrentUser, type AuthUser } from "../../common/decorators/current-user.decorator";
import { AuthService } from "./auth.service";
import { ChangePasswordDto, ForgotPasswordDto, LoginDto, ResetPasswordDto, VerifyLoginDto } from "./dto/login.dto";

const COOKIE = "refresh_token";
const BROWSER_COOKIE = "admin_trusted_browser";

/** Sign-ins allowed per minute and IP. Keep it low in production; raise it only for automated test runs. */
const loginLimit = () => Number(process.env.LOGIN_RATE_LIMIT ?? 5);

@ApiTags("auth")
@Controller("admin/auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("change-password")
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.changePassword(user.id, dto.currentPassword, dto.password);
    res.clearCookie(COOKIE, { path: this.cookiePath(), domain: this.config.get("COOKIE_DOMAIN") || undefined });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("forgot-password")
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.auth.sendPasswordReset(dto.email);
    return { accepted: true };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("reset-password")
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto.token, dto.password);
    return { reset: true };
  }

  @Public()
  @Throttle({ default: { limit: loginLimit, ttl: 60_000 } })
  @Post("login")
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token: unknown = req.cookies?.[this.browserCookieName()];
    const browserToken = typeof token === "string" && /^[a-f0-9]{64}$/.test(token)
      ? token
      : undefined;
    const result = await this.auth.login(dto.email, dto.password, this.meta(req), browserToken);
    return "challengeId" in result ? { challengeId: result.challengeId } : this.respond(res, result);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("login/verify")
  @HttpCode(200)
  async verifyLogin(
    @Body() dto: VerifyLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { session, browserTrust } = await this.auth.verifyLogin(
      dto.challengeId,
      dto.code,
      this.meta(req),
    );
    if (browserTrust) {
      res.cookie(this.browserCookieName(), browserTrust.token, {
        httpOnly: true,
        sameSite: "strict",
        secure: this.secureCookies(),
        path: "/",
        expires: browserTrust.expiresAt,
      });
    }
    return this.respond(res, session);
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.refresh(
      req.cookies?.[COOKIE],
      this.meta(req),
    );
    return this.respond(res, result);
  }

  @Public()
  @Post("logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[COOKIE]);
    // Keep the browser trust cookie so a normal sign-out preserves the OTP window.
    res.clearCookie(COOKIE, { path: this.cookiePath() });
  }

  private respond(
    res: Response,
    {
      refreshToken,
      refreshMaxAgeMs,
      ...body
    }: Awaited<ReturnType<AuthService["refresh"]>>,
  ) {
    res.cookie(COOKIE, refreshToken, {
      httpOnly: true,
      secure: this.secureCookies(),
      sameSite: "strict",
      domain: this.config.get("COOKIE_DOMAIN") || undefined,
      path: this.cookiePath(),
      maxAge: refreshMaxAgeMs,
    });
    return body;
  }

  private cookiePath() {
    return `/${this.config.getOrThrow("API_PREFIX")}/admin/auth`;
  }

  private secureCookies() {
    return this.config.get("COOKIE_SECURE") === "true";
  }

  private browserCookieName() {
    return this.secureCookies() ? `__Host-${BROWSER_COOKIE}` : BROWSER_COOKIE;
  }

  private meta(req: Request) {
    const ip = req.ip?.toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
    return { ip: ip && isIP(ip) ? ip : undefined, userAgent: req.headers["user-agent"] };
  }
}
