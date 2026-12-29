import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { FeaturesService } from "../features/features.service";
import {
  PUBLIC_SETTING_KEYS,
  SETTING_DEFAULTS,
  SETTING_KEYS,
  SETTING_SCHEMAS,
  websiteTagsSchema,
  type SettingKey,
} from "./settings.schemas";

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
  ) {}

  private assertKey(key: string): asserts key is SettingKey {
    if (!(SETTING_KEYS as string[]).includes(key))
      throw new NotFoundException(`Unknown setting "${key}"`);
  }

  async getMany(keys: SettingKey[]) {
    const rows = await this.prisma.setting.findMany({
      where: { key: { in: keys } },
    });
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    if (byKey.has("website_tags")) {
      const tags = websiteTagsSchema.safeParse(byKey.get("website_tags"));
      if (tags.success) byKey.set("website_tags", tags.data);
    }
    return Object.fromEntries(
      keys.map((k) => [k, byKey.get(k) ?? SETTING_DEFAULTS[k]]),
    ) as Record<SettingKey, unknown>;
  }

  all() {
    return this.getMany(SETTING_KEYS);
  }

  async get(key: string) {
    this.assertKey(key);
    return (await this.getMany([key]))[key];
  }

  async publicTags() {
    const tags = websiteTagsSchema.safeParse(await this.get("website_tags"));
    const snippets = { head: [] as string[], body: [] as string[] };
    if (tags.success) {
      for (const tag of tags.data) {
        if (tag.enabled) snippets[tag.placement].push(tag.script);
      }
    }
    return { head: snippets.head.join("\n"), body: snippets.body.join("\n") };
  }

  async set(key: string, body: unknown) {
    this.assertKey(key);
    const parsed = SETTING_SCHEMAS[key].safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues
          .map((i) => `${i.path.join(".") || key}: ${i.message}`)
          .slice(0, 12),
      );
    }
    const value = parsed.data as Prisma.InputJsonValue;
    await this.prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
    return value;
  }

  /** Everything the website needs on every page: enabled modules plus public settings. */
  async publicSite() {
    const [features, settings] = await Promise.all([
      this.features.effective(),
      this.getMany(PUBLIC_SETTING_KEYS),
    ]);
    return { features, settings };
  }
}
