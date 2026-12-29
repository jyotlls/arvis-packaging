import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

export interface MailJob {
  to: string;
  subject: string;
  html: string;
  /** Plain-text alternative (better deliverability, used by clients that block HTML). */
  text?: string;
  /** Visitor's address, so "Reply" in the mail client answers them. */
  replyTo?: string;
}

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 5000;
const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

/** "Name <a@b.com>" or "a@b.com" -> { name?, email } */
function parseAddress(raw: string): { name?: string; email: string } {
  const m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m
    ? { name: m[1].trim() || undefined, email: m[2].trim() }
    : { email: raw.trim() };
}

/**
 * Retries in-process and resolves with the final provider response; it rejects after the last failed attempt,
 * so callers MUST catch (or deliberately ignore) the returned promise.
 * Uses the Brevo HTTP API when BREVO_API_KEY is set (MAIL_FROM must be a sender verified in Brevo), otherwise SMTP.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    const user = config.get<string>("SMTP_USER");
    this.transport = nodemailer.createTransport({
      host: config.getOrThrow("SMTP_HOST"),
      port: config.getOrThrow<number>("SMTP_PORT"),
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
      auth: user ? { user, pass: config.get("SMTP_PASS") } : undefined,
    });
  }

  send(job: MailJob) {
    return this.deliver(job);
  }

  private async viaBrevo(apiKey: string, job: MailJob) {
    const res = await fetch(BREVO_URL, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: parseAddress(this.config.getOrThrow("MAIL_FROM")),
        to: [{ email: job.to }],
        ...(job.replyTo && { replyTo: { email: job.replyTo } }),
        subject: job.subject,
        htmlContent: job.html,
        ...(job.text && { textContent: job.text }),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const response = `Brevo HTTP ${res.status}: ${(await res.text()).slice(0, 4000)}`;
    if (!res.ok) throw new Error(response);
    return response;
  }

  private async deliver(job: MailJob): Promise<string> {
    const brevoKey = this.config.get<string>("BREVO_API_KEY");
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        if (brevoKey) return await this.viaBrevo(brevoKey, job);
        const result = await this.transport.sendMail({
          from: this.config.getOrThrow("MAIL_FROM"),
          ...job,
        });
        if (!result.accepted?.length)
          throw new Error(
            result.response ?? "SMTP did not accept the recipient",
          );
        return result.response ?? "SMTP accepted the message";
      } catch (err) {
        this.logger.warn(
          `Mail to ${job.to} failed (attempt ${attempt}/${MAX_ATTEMPTS}): ${
            err instanceof Error ? err.message : err
          }`,
        );
        if (attempt === MAX_ATTEMPTS) throw err;
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * attempt));
      }
    }
    throw new Error("Mail delivery attempts exhausted");
  }
}
