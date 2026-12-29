import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import {
  FEATURE_DEFS,
  FEATURE_KEYS,
  type FeatureFlags,
  type FeatureKey,
} from "../../common/features/feature-defs";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";

const SETTING_KEY = "features";
const CACHE_MS = 15_000;

@Injectable()
export class FeaturesService {
  private cache: { at: number; raw: FeatureFlags } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /** Stored switches merged over the defaults (a fresh database falls back to the defaults). */
  async raw(): Promise<FeatureFlags> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS)
      return this.cache.raw;
    const row = await this.prisma.setting.findUnique({
      where: { key: SETTING_KEY },
    });
    const stored = (row?.value ?? {}) as Partial<Record<string, unknown>>;
    const raw = Object.fromEntries(
      FEATURE_DEFS.map((d) => [
        d.key,
        typeof stored[d.key] === "boolean" ? stored[d.key] : d.default,
      ]),
    ) as FeatureFlags;
    this.cache = { at: Date.now(), raw };
    return raw;
  }

  /** A module is only really on when everything it depends on is on too. */
  async effective(): Promise<FeatureFlags> {
    const raw = await this.raw();
    const out = {} as FeatureFlags;
    for (const d of FEATURE_DEFS) {
      const requires =
        "requires" in d ? (d.requires as readonly FeatureKey[]) : [];
      out[d.key] = raw[d.key] && requires.every((r) => raw[r]);
    }
    // Dependencies can themselves have dependencies; one more pass settles chains.
    for (const d of FEATURE_DEFS) {
      const requires =
        "requires" in d ? (d.requires as readonly FeatureKey[]) : [];
      out[d.key] = out[d.key] && requires.every((r) => out[r]);
    }
    return out;
  }

  clearCache() {
    this.cache = null;
  }

  async isEnabled(key: FeatureKey) {
    return (await this.effective())[key];
  }

  async overview() {
    return {
      definitions: FEATURE_DEFS,
      raw: await this.raw(),
      effective: await this.effective(),
    };
  }

  async update(changes: Record<string, unknown>) {
    const unknown = Object.keys(changes).filter(
      (k) => !(FEATURE_KEYS as string[]).includes(k),
    );
    if (unknown.length)
      throw new BadRequestException(`Unknown modules: ${unknown.join(", ")}`);
    const next = { ...(await this.raw()) };
    for (const [k, v] of Object.entries(changes)) {
      if (typeof v !== "boolean")
        throw new BadRequestException(`"${k}" must be true or false`);
      next[k as FeatureKey] = v;
    }
    const value = next as unknown as Prisma.InputJsonValue;
    await this.prisma.setting.upsert({
      where: { key: SETTING_KEY },
      update: { value },
      create: { key: SETTING_KEY, value },
    });
    this.cache = null;
    return this.overview();
  }
}
