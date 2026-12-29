import { BadRequestException, PipeTransform } from "@nestjs/common";
import type { z } from "zod";

/** Validates a request body against a zod schema and returns the parsed (cleaned) value. */
export class ZodBodyPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;
    throw new BadRequestException(
      result.error.issues
        .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
        .slice(0, 12),
    );
  }
}
