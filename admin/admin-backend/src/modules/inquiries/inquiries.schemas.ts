import { z } from "zod";
import { InquiryType, LeadStatus } from "../../generated/prisma/client";

const trimmed = (max: number) => z.string().trim().min(1).max(max);

export const publicInquirySchema = z
  .object({
    type: z.enum(InquiryType).default(InquiryType.CONTACT),
    name: trimmed(255),
    email: z.string().trim().max(255).pipe(z.email()),
    countryCode: z
      .string()
      .trim()
      .regex(/^\+\d{1,4}$/, "Must look like +91")
      .default("+91"),
    // An empty phone box means "not provided" (it is optional for product enquiries).
    phone: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.string().trim().min(3).max(30).optional(),
    ),
    message: trimmed(5000),
    productId: z.uuid().optional(),
    sourcePage: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.type !== InquiryType.CONTACT || !!v.phone, {
    path: ["phone"],
    message: "Phone is required for contact enquiries",
  });
export type PublicInquiryInput = z.infer<typeof publicInquirySchema>;

const queryBool = z.enum(["true", "false"]).transform((v) => v === "true");

export const inquiryListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.enum(InquiryType).optional(),
  isRead: queryBool.optional(),
  status: z.enum(LeadStatus).optional(),
  from: z.iso.datetime({ offset: true }).or(z.iso.date()).optional(),
  to: z.iso.datetime({ offset: true }).or(z.iso.date()).optional(),
  search: z.string().trim().max(200).optional(),
});
export type InquiryListQuery = z.infer<typeof inquiryListQuerySchema>;

export const updateInquirySchema = z
  .object({
    isRead: z.boolean().optional(),
    status: z.enum(LeadStatus).optional(),
  })
  .refine((v) => v.isRead !== undefined || v.status !== undefined, {
    message: "Provide isRead or status",
  });
export type UpdateInquiryInput = z.infer<typeof updateInquirySchema>;

export const bulkReadSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(200),
  isRead: z.boolean(),
});
export type BulkReadInput = z.infer<typeof bulkReadSchema>;

export const bulkDeleteSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(200),
});
export type BulkDeleteInput = z.infer<typeof bulkDeleteSchema>;
