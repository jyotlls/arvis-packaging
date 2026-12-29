import { BadRequestException } from "@nestjs/common";
import { PublishStatus } from "../../generated/prisma/client";

export interface PublishState {
  status: PublishStatus;
  publishedAt: Date | null;
}

/**
 * Computes the status/publishedAt columns to write. Returns an empty object when the
 * caller supplied neither, so unrelated edits never re-validate an old schedule.
 */
export function resolvePublishFields(
  status: PublishStatus | undefined,
  publishedAt: Date | undefined,
  current?: PublishState | null,
): Partial<PublishState> {
  if (status === undefined && publishedAt === undefined) {
    return current ? {} : { status: PublishStatus.DRAFT };
  }
  const effectiveStatus = status ?? current?.status ?? PublishStatus.DRAFT;
  let effectiveDate = publishedAt ?? current?.publishedAt ?? null;

  if (effectiveStatus === PublishStatus.PUBLISHED && !effectiveDate) {
    effectiveDate = new Date();
  }
  if (
    effectiveStatus === PublishStatus.SCHEDULED &&
    (!effectiveDate || effectiveDate.getTime() <= Date.now())
  ) {
    throw new BadRequestException(
      "A scheduled item needs a publishedAt date in the future",
    );
  }
  return { status: effectiveStatus, publishedAt: effectiveDate };
}

/** Live content: published, or scheduled whose time has passed (no cron needed). */
export const visibleNow = () => ({
  status: { in: [PublishStatus.PUBLISHED, PublishStatus.SCHEDULED] },
  publishedAt: { lte: new Date() },
});

export const paginationMeta = (total: number, page: number, limit: number) => ({
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
