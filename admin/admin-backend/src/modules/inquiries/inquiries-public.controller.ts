import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { Feature } from "../../common/features/feature.decorator";
import { InquiriesService } from "./inquiries.service";
import {
  publicInquirySchema,
  type PublicInquiryInput,
} from "./inquiries.schemas";

const SUCCESS = { message: "Inquiry submitted successfully." };

/** Website contact / product enquiry form. */
@ApiTags("public")
@Public()
@Feature("inquiries")
@Controller("public/inquiries")
export class InquiriesPublicController {
  constructor(
    private readonly inquiries: InquiriesService,
    private readonly config: ConfigService,
  ) {}

  /** Google reCAPTCHA (v2 checkbox or v3). Not configured = skipped; configured = fails closed. */
  private async recaptchaOk(token: unknown, ip: string | undefined) {
    const secret = this.config.get<string>("RECAPTCHA_SECRET_KEY");
    if (!secret) return true;
    if (
      typeof token !== "string" ||
      token.length === 0 ||
      token.length > 4096
    ) {
      return false;
    }
    try {
      const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret,
          response: token,
          ...(ip && { remoteip: ip }),
        }),
        signal: AbortSignal.timeout(5000),
      });
      const body = (await res.json()) as { success?: boolean; score?: number };
      // v3 returns a score; v2 does not.
      return (
        body.success === true && (body.score === undefined || body.score >= 0.5)
      );
    } catch {
      // Google unreachable: fail closed, the visitor can retry.
      return false;
    }
  }

  /** Cloudflare Turnstile. Not configured = no captcha (the honeypot and rate limit still apply). */
  private async captchaOk(token: unknown, ip: string | undefined) {
    const secret = this.config.get<string>("TURNSTILE_SECRET_KEY");
    if (!secret) return true;
    if (
      typeof token !== "string" ||
      token.length === 0 ||
      token.length > 4096
    ) {
      return false;
    }
    try {
      const res = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret,
            response: token,
            ...(ip && { remoteip: ip }),
          }),
          signal: AbortSignal.timeout(5000),
        },
      );
      const body = (await res.json()) as { success?: boolean };
      return body.success === true;
    } catch {
      // Cloudflare unreachable: fail closed, the visitor can retry.
      return false;
    }
  }

  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async submit(
    @Body() raw: Record<string, unknown> | undefined,
    @Req() req: Request,
  ) {
    // Honeypot: bots fill the hidden field; pretend it worked.
    const trap = raw?.website_url;
    if (typeof trap === "string" && trap.length > 0) return SUCCESS;

    // The website form sends its token as `captchaToken`; `recaptchaToken` is accepted as an alias.
    const recaptchaToken = raw?.recaptchaToken ?? raw?.captchaToken;
    if (
      !(await this.captchaOk(raw?.captchaToken, req.ip)) ||
      // Turnstile and reCAPTCHA tokens are not interchangeable: only check reCAPTCHA when Turnstile is off.
      (!this.config.get("TURNSTILE_SECRET_KEY") &&
        !(await this.recaptchaOk(recaptchaToken, req.ip)))
    ) {
      throw new BadRequestException(
        "captcha: Please confirm you are not a robot and try again.",
      );
    }

    const parsed = publicInquirySchema.safeParse(raw ?? {});
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues
          .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
          .slice(0, 12),
      );
    }
    const dto: PublicInquiryInput = parsed.data;
    const userAgent = req.headers["user-agent"];
    await this.inquiries.submit(dto, {
      ipAddress: req.ip,
      userAgent:
        typeof userAgent === "string" ? userAgent.slice(0, 500) : undefined,
    });
    return SUCCESS;
  }
}
