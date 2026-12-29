import { ConflictException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as argon2 from "argon2";
import { z } from "zod";
import { FEATURE_KEYS } from "../../common/features/feature-defs";
import { categoryFeaturePreset } from "../../common/features/industry-presets";
import { optText } from "../../common/zod";
import {
  MenuItemType,
  MenuLocation,
  Prisma,
  PublishStatus,
  Role,
} from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { FeaturesService } from "../features/features.service";

export const setupSchema = z.object({
  site: z.object({
    title: z.string().trim().min(1).max(120),
    tagline: optText(200),
    siteUrl: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.url().optional(),
    ),
  }),
  contact: z
    .object({
      email: z.preprocess(
        (v) => (v === "" ? undefined : v),
        z.email().optional(),
      ),
      phone: optText(30),
      address: optText(200),
      city: optText(100),
      country: optText(100),
    })
    .default({}),
  admin: z.object({
    name: z.string().trim().min(1).max(100),
    email: z.email(),
    password: z.string().min(6).max(128),
  }),
  features: z.record(z.string(), z.boolean()).default({}),
  starterPages: z.boolean().default(true),
  // New-project metadata: answers asked before the database is set up.
  projectName: optText(120),
  databaseName: optText(64),
  category: optText(200),
  targetAudience: optText(100),
  audienceDetails: optText(500),
  requirements: optText(2000),
});
export type SetupInput = z.infer<typeof setupSchema>;

const SETUP_LOCK = "admin_first_run_setup"; // MySQL named lock: serialises concurrent setup calls

@Injectable()
export class SetupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
    private readonly config: ConfigService,
  ) {}

  /** Project name from PROJECT_NAME in .env; pre-fills the wizard. */
  projectName() {
    return this.config.get<string>("PROJECT_NAME") || undefined;
  }

  /** The database this API is connected to (from DATABASE_URL). */
  databaseName() {
    const url = this.config.get<string>("DATABASE_URL");
    if (!url) return undefined;
    try {
      const name = new URL(url).pathname.replace(/^\//, "");
      return name ? decodeURIComponent(name) : undefined;
    } catch {
      return undefined;
    }
  }

  /** A database with no admin user has not been set up yet. */
  async needsSetup() {
    return (await this.prisma.user.count()) === 0;
  }

  /** Project metadata collected when this project's database was set up. Null for older databases. */
  async meta() {
    const row = await this.prisma.setting.findUnique({
      where: { key: "project_meta" },
    });
    return (row?.value as Record<string, unknown> | undefined) ?? null;
  }

  async run(input: SetupInput) {
    const unknown = Object.keys(input.features).filter(
      (k) => !(FEATURE_KEYS as string[]).includes(k),
    );
    if (unknown.length)
      throw new ConflictException(`Unknown modules: ${unknown.join(", ")}`);
    const passwordHash = await argon2.hash(input.admin.password);

    await this.prisma.$transaction(async (tx) => {
      const [{ got }] = await tx.$queryRaw<{ got: number | bigint | null }[]>`
        SELECT GET_LOCK(${SETUP_LOCK}, 10) AS got`;
      if (Number(got) !== 1)
        throw new ConflictException("Setup is already in progress");
      try {
        if ((await tx.user.count()) > 0)
          throw new ConflictException("Setup has already been completed");

        await tx.user.create({
          data: {
            email: input.admin.email.toLowerCase(),
            name: input.admin.name,
            role: Role.SUPER_ADMIN,
            passwordHash,
            // First-run admin signs in right after setup; SMTP may not be configured yet.
            // A super admin can switch 2FA on for this account later in Users.
            twoFactorEnabled: false,
          },
        });

        const put = (key: string, value: unknown) =>
          tx.setting.upsert({
            where: { key },
            update: { value: value as Prisma.InputJsonValue },
            create: { key, value: value as Prisma.InputJsonValue },
          });
        const { site, contact } = input;
        // The real database name comes from DATABASE_URL (set by the installer), not the browser.
        const meta: Record<string, string> = {};
        const fields = {
          projectName: input.projectName,
          databaseName: this.databaseName() ?? input.databaseName,
          category: input.category,
          targetAudience: input.targetAudience,
          audienceDetails: input.audienceDetails,
          requirements: input.requirements,
        };
        for (const [key, value] of Object.entries(fields)) {
          if (value) meta[key] = value;
        }
        if (Object.keys(meta).length) await put("project_meta", meta);

        await put("company_data", {
          title: site.title,
          tagline: site.tagline,
          siteUrl: site.siteUrl,
        });
        await put("seo_defaults", {
          siteName: site.title,
          defaultMetaTitle: site.title,
          defaultMetaDescription: site.tagline,
        });
        await put("contact_details", {
          phones: contact.phone
            ? [{ countryCode: "", number: contact.phone }]
            : [],
          whatsapps: [],
          emails: contact.email ? [{ email: contact.email }] : [],
          address: {
            line1: contact.address,
            city: contact.city,
            country: contact.country,
          },
        });
        if (contact.email)
          await put("notifications", { inquiryEmails: [contact.email] });
        // Category-wise reusable defaults (e.g. ceramic_tiles enables the catalogue modules);
        // explicit wizard choices win for the modules the wizard shows.
        const features = {
          ...categoryFeaturePreset(input.category),
          ...input.features,
        };
        if (Object.keys(features).length)
          await put("features", await this.mergedFeatures(features));

        if (input.starterPages) await this.starterPages(tx, site.title);
      } finally {
        await tx.$queryRaw`SELECT RELEASE_LOCK(${SETUP_LOCK})`;
      }
    });

    this.features.clearCache();
    return { completed: true };
  }

  private async mergedFeatures(changes: Record<string, boolean>) {
    return { ...(await this.features.raw()), ...changes };
  }

  private async starterPages(tx: Prisma.TransactionClient, title: string) {
    const hero = (heading: string, subheading: string) => [
      {
        id: "b1",
        type: "hero",
        data: { heading, subheading, align: "center" },
      },
    ];
    const defs = [
      {
        slug: "home",
        title: "Home",
        isHome: true,
        blocks: hero(
          `Welcome to ${title}`,
          "Edit this page in the admin panel.",
        ),
      },
      {
        slug: "about",
        title: "About us",
        blocks: hero("About us", `Learn more about ${title}.`),
      },
      {
        slug: "contact",
        title: "Contact",
        blocks: [
          {
            id: "b1",
            type: "contact",
            data: {
              title: "Get in touch",
              formTitle: "Send us a message",
              showDetails: true,
            },
          },
        ],
      },
    ];
    const menu = await tx.menu.upsert({
      where: { location: MenuLocation.HEADER },
      update: {},
      create: { location: MenuLocation.HEADER, name: "Header menu" },
    });
    for (const [i, d] of defs.entries()) {
      const page = await tx.page.create({
        data: {
          slug: d.slug,
          title: d.title,
          isHome: !!d.isHome,
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          blocks: d.blocks as unknown as Prisma.InputJsonValue,
          seoTitle: d.title,
        },
      });
      await tx.menuItem.create({
        data: {
          menuId: menu.id,
          label: d.title,
          type: MenuItemType.PAGE,
          pageId: page.id,
          sortOrder: i,
        },
      });
    }
  }
}
