import { z } from "zod";
import { PublishStatus } from "../../generated/prisma/client";
import { toUpdateSchema } from "../../common/zod";
import {
  contentFields,
  pageQuery,
  sortQuery,
} from "../../common/content/content.schemas";

export const createPostSchema = z.object({
  ...contentFields,
  categoryIds: z.array(z.uuid()).max(50).optional(),
});
export const updatePostSchema = toUpdateSchema(createPostSchema);

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;

const search = z.preprocess(
  (v) => (v === "" ? undefined : v),
  z.string().trim().max(200).optional(),
);

export const adminListQuerySchema = z.object({
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(PublishStatus).optional(),
  categoryId: z.uuid().optional(),
  search,
  sort: sortQuery,
});
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;

export const publicListQuerySchema = z.object({
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(10),
  category: z
    .string()
    .max(200)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});
export type PublicListQuery = z.infer<typeof publicListQuerySchema>;
