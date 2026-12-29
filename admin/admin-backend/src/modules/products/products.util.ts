import { ConflictException } from "@nestjs/common";

/**
 * Finds a free slug. A slug an editor typed explicitly on update is never silently
 * changed (409); otherwise a numeric suffix is appended.
 */
export async function uniqueSlug(
  taken: (candidate: string) => Promise<boolean>,
  base: string,
  isUpdate: boolean,
  maxAttempts = 199,
): Promise<string> {
  for (let n = 1; n <= maxAttempts; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (!(await taken(candidate))) return candidate;
    if (isUpdate) throw new ConflictException(`slug "${base}" is already used`);
  }
  throw new ConflictException("Could not find a free slug");
}
