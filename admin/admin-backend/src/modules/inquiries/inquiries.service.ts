import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { InquiryType, Prisma } from "../../generated/prisma/client";
import { paginated } from "../../common/dto/pagination-query.dto";
import { MailService } from "../../infrastructure/mail/mail.service";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { SettingsService } from "../settings/settings.service";
import { inquiryEmailRecipientsSchema } from "../settings/settings.schemas";
import { renderInquiryEmail } from "./inquiry-email";
import { sendInquirySms } from "./inquiry-sms";
import type {
  BulkDeleteInput,
  BulkReadInput,
  InquiryListQuery,
  PublicInquiryInput,
  UpdateInquiryInput,
} from "./inquiries.schemas";

const companySchema = z.object({ title: z.string().optional() });
const smsSettingsSchema = z.object({
  smsEnabled: z.boolean().default(false),
  smsNumbers: z.array(z.string().regex(/^(?:\+91)?\d{10}$/)).default([]),
});
type Delivery = {
  channel: "EMAIL" | "SMS";
  recipient: string;
  send: () => Promise<string>;
};

const withProduct = {
  product: { select: { id: true, name: true } },
} satisfies Prisma.InquiryInclude;

@Injectable()
export class InquiriesService {
  private readonly logger = new Logger(InquiriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  async list(q: InquiryListQuery) {
    // A date-only "to" should include the whole day.
    const to = q.to && (q.to.length === 10 ? `${q.to}T23:59:59.999Z` : q.to);
    const where: Prisma.InquiryWhereInput = {
      ...(q.type && { type: q.type }),
      ...(q.isRead !== undefined && { isRead: q.isRead }),
      ...(q.status && { status: q.status }),
      ...((q.from || to) && {
        createdAt: {
          ...(q.from && { gte: new Date(q.from) }),
          ...(to && { lte: new Date(to) }),
        },
      }),
      ...(q.search && {
        OR: [
          { name: { contains: q.search } },
          { email: { contains: q.search } },
          { phone: { contains: q.search } },
          { message: { contains: q.search } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.inquiry.findMany({
        where,
        include: withProduct,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.inquiry.count({ where }),
    ]);
    return paginated(items, total, { ...q, skip: (q.page - 1) * q.limit });
  }

  async unreadCount() {
    const groups = await this.prisma.inquiry.groupBy({
      by: ["type"],
      where: { isRead: false },
      _count: { _all: true },
    });
    const count = (type: InquiryType) =>
      groups.find((g) => g.type === type)?._count._all ?? 0;
    const contact = count(InquiryType.CONTACT);
    const product = count(InquiryType.PRODUCT);
    return { total: contact + product, contact, product };
  }

  async get(id: string) {
    const inquiry = await this.prisma.inquiry.findUnique({
      where: { id },
      include: withProduct,
    });
    if (!inquiry) throw new NotFoundException("Inquiry not found");
    return inquiry;
  }

  async update(id: string, dto: UpdateInquiryInput) {
    await this.get(id);
    return this.prisma.inquiry.update({
      where: { id },
      data: {
        ...(dto.isRead !== undefined && { isRead: dto.isRead }),
        ...(dto.status && { status: dto.status }),
      },
      include: withProduct,
    });
  }

  async bulkRead(dto: BulkReadInput) {
    const { count } = await this.prisma.inquiry.updateMany({
      where: { id: { in: dto.ids } },
      data: { isRead: dto.isRead },
    });
    return { updated: count };
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.inquiry.delete({ where: { id } });
  }

  async bulkRemove(dto: BulkDeleteInput) {
    const { count } = await this.prisma.inquiry.deleteMany({
      where: { id: { in: dto.ids } },
    });
    return { deleted: count };
  }

  async submit(
    dto: PublicInquiryInput,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const isProduct = dto.type === InquiryType.PRODUCT;
    const productId = isProduct ? dto.productId : undefined;
    if (productId) {
      const product = await this.prisma.product.findUnique({
        where: { id: productId },
        select: { id: true },
      });
      if (!product) throw new BadRequestException("Product not found");
    }

    const inquiry = await this.prisma.inquiry.create({
      data: {
        type: dto.type,
        name: dto.name,
        email: dto.email,
        countryCode: dto.countryCode,
        phone: dto.phone,
        message: dto.message,
        productId,
        sourcePage: dto.sourcePage,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent?.slice(0, 500),
      },
      include: withProduct,
    });

    await this.notify(inquiry);
  }

  /** Queue delivery after the inquiry insert without waiting on either provider. */
  private async notify(
    inquiry: Prisma.InquiryGetPayload<{ include: typeof withProduct }>,
  ) {
    try {
      const settings = await this.settings.get("notifications");
      const email = inquiryEmailRecipientsSchema.safeParse(settings);
      const sms = smsSettingsSchema.safeParse(settings);
      const recipients = email.success ? email.data : [];
      const mobiles = sms.success && sms.data.smsEnabled
        ? [...new Set(sms.data.smsNumbers.map((number) => number.replace(/^\+91/, "")))]
        : [];
      if (!recipients.length && !mobiles.length) return;

      const company = companySchema.safeParse(
        await this.settings.get("company_data"),
      );
      const details = {
        brand: company.success && company.data.title ? company.data.title : "Website",
        type: inquiry.type,
        name: inquiry.name,
        email: inquiry.email,
        countryCode: inquiry.countryCode,
        phone: inquiry.phone,
        message: inquiry.message,
        productName: inquiry.product?.name,
        sourcePage: inquiry.sourcePage,
        createdAt: inquiry.createdAt,
      };
      let mail: ReturnType<typeof renderInquiryEmail> | undefined;
      const deliveries: Delivery[] = [
        ...recipients.map((recipient): Delivery => ({
          channel: "EMAIL",
          recipient,
          send: () => this.mail.send({
            to: recipient,
            replyTo: inquiry.email,
            ...(mail ??= renderInquiryEmail(details)),
          }),
        })),
        ...mobiles.map((recipient): Delivery => ({
          channel: "SMS",
          recipient,
          send: () => sendInquirySms(this.config.getOrThrow("SMS_GATEWAY_URL"), recipient, details),
        })),
      ];
      const jobs = deliveries.map((delivery) => ({ ...delivery, id: randomUUID() }));
      await this.prisma.$transaction([
        this.prisma.inquiryNotification.createMany({
          data: jobs.map(({ id, channel, recipient }) => ({ id, channel, recipient, inquiryId: inquiry.id })),
        }),
        this.prisma.inquiry.update({
          where: { id: inquiry.id },
          data: {
            ...(recipients.length && { emailStatus: "PENDING" }),
            ...(mobiles.length && { smsStatus: "PENDING" }),
          },
        }),
      ]);
      for (const channel of ["EMAIL", "SMS"] as const) {
        const channelJobs = jobs.filter((job) => job.channel === channel);
        if (channelJobs.length) void this.deliverChannel(inquiry.id, channel, channelJobs);
      }
    } catch (err) {
      this.logger.error(
        `Failed to queue inquiry notification: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private async deliverChannel(inquiryId: string, channel: Delivery["channel"], jobs: (Delivery & { id: string })[]) {
    const responses = await Promise.all(jobs.map((job) => this.deliver(job)));
    const status = responses.some((result) => result.status === "FAILED") ? "FAILED" : "SUCCESS";
    try {
      await this.prisma.inquiry.updateMany({
        where: { id: inquiryId },
        data: channel === "EMAIL"
          ? { emailStatus: status, emailResponse: responses }
          : { smsStatus: status, smsResponse: responses },
      });
    } catch (error) {
      this.logger.error(`Failed to save ${channel} summary for inquiry ${inquiryId}`, error);
    }
  }

  private async deliver({ id, recipient, send }: Delivery & { id: string }) {
    let status: "SUCCESS" | "FAILED" = "SUCCESS";
    let response: string;
    try {
      response = await send();
    } catch (error) {
      status = "FAILED";
      response = error instanceof Error ? error.message : String(error);
    }
    response = response.slice(0, 4096);
    try {
      await this.prisma.inquiryNotification.updateMany({
        where: { id },
        data: { status, response, completedAt: new Date() },
      });
    } catch (error) {
      this.logger.error(`Failed to save inquiry notification result ${id}`, error);
    }
    return { recipient, status, response };
  }
}
