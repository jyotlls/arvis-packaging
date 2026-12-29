import { z } from "zod";
import { NewsType, PublishStatus } from "../../generated/prisma/client";
import {
  contentFields,
  isoDate,
  pageQuery,
  sortQuery,
} from "../../common/content/content.schemas";
import { nullText, toUpdateSchema } from "../../common/zod";

const baseSchema = z.object({
  ...contentFields,
  type: z.enum(NewsType).optional(),
  eventStartsAt: isoDate.optional(),
  eventEndsAt: isoDate.optional(),
  location: nullText(300),
});

const endAfterStart = (v: { eventStartsAt?: Date; eventEndsAt?: Date }) =>
  !v.eventStartsAt || !v.eventEndsAt || v.eventEndsAt >= v.eventStartsAt;
const endMessage = {
  message: "eventEndsAt must be on or after eventStartsAt",
  path: ["eventEndsAt"],
};

export const createNewsSchema = baseSchema.refine(endAfterStart, endMessage);
export const updateNewsSchema = toUpdateSchema(baseSchema).refine(
  endAfterStart,
  endMessage,
);

export type CreateNewsInput = z.infer<typeof createNewsSchema>;
export type UpdateNewsInput = z.infer<typeof updateNewsSchema>;

export const adminListQuerySchema = z.object({
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(PublishStatus).optional(),
  type: z.enum(NewsType).optional(),
  search: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().trim().max(200).optional(),
  ),
  sort: sortQuery,
});
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;

export const publicListQuerySchema = z.object({
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
  type: z.enum(NewsType).optional(),
});
export type PublicListQuery = z.infer<typeof publicListQuerySchema>;
