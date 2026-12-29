import { z } from "zod";
import { optText, optUrl, safeUrl } from "../../common/zod";

const phone = z.object({
  countryCode: z.string().max(8).default("+91"),
  number: z.string().min(3).max(20),
  label: optText(60),
});

const smsNumber = z.string().trim()
  .transform((value) => {
    const compact = value.replace(/[\s()-]/g, "");
    return compact;
  })
  .pipe(z.string().regex(/^\d{10}$/, "Enter a 10-digit mobile number"));

const hexColor = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #1a2b3c")
    .optional(),
);

const inquiryEmailFields = {
  inquiryEmailEnabled: z.boolean().default(true),
  inquiryEmail: z.preprocess((value) => value === "" ? undefined : value, z.email().optional()),
  inquiryEmails: z.array(z.string().trim().pipe(z.email())).optional(),
};

function inquiryRecipients({ inquiryEmail, inquiryEmails }: z.output<typeof inquiryEmailRecipientsInput>) {
  const recipients = inquiryEmails ?? (inquiryEmail ? [inquiryEmail] : []);
  return [...new Map(recipients.map((email) => [email.toLowerCase(), email])).values()];
}

const inquiryEmailRecipientsInput = z.object(inquiryEmailFields);
export const inquiryEmailRecipientsSchema = inquiryEmailRecipientsInput.transform((settings) =>
  settings.inquiryEmailEnabled ? inquiryRecipients(settings) : [],
);

const youtubeUrl = z.string().trim().max(2048).pipe(z.url()).transform((value) => {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) return "";
  const [kind, id] = url.pathname.split("/").filter(Boolean);
  if (url.hostname === "youtu.be") return kind ?? "";
  if (!["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) return "";
  if (kind === "watch") return url.searchParams.get("v") ?? "";
  return kind && ["shorts", "live", "embed"].includes(kind) ? id ?? "" : "";
}).pipe(z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Enter a YouTube video URL"))
  .transform((id) => `https://www.youtube.com/watch?v=${id}`);

const lightboxItem = z.discriminatedUnion("type", [
  z.object({
    id: z.uuid(),
    type: z.literal("image"),
    url: safeUrl.refine((value) => /^(\/(?!\/)|https?:\/\/)/i.test(value), "Enter an image URL or upload an image"),
    alt: z.string().trim().max(200),
  }),
  z.object({
    id: z.uuid(),
    type: z.literal("youtube"),
    url: youtubeUrl,
  }),
]);

const websiteTagSchema = z.object({
  name: z.string().trim().min(1).max(120),
  script: z.string().max(50_000).refine((script) => !!script.trim(), "Enter a script"),
  placement: z.enum(["head", "body"]),
  enabled: z.boolean(),
});

export const websiteTagsSchema = z.union([
  z.array(websiteTagSchema),
  z.object({
    enabled: z.boolean(),
    head: z.string().max(50_000),
    body: z.string().max(50_000),
  }).transform(({ enabled, head, body }) =>
    (["head", "body"] as const).flatMap((placement) => {
      const script = placement === "head" ? head : body;
      return script.trim()
        ? [{ name: placement === "head" ? "Existing head tags" : "Existing body tags", script, placement, enabled }]
        : [];
    }),
  ),
]);

/** One schema per settings key; the same shapes are what the website's /public/site returns. */
export const SETTING_SCHEMAS = {
  company_data: z.object({
    title: z.string().max(120).default(""),
    tagline: optText(200),
    logo: optUrl,
    favicon: optUrl,
    siteUrl: optUrl,
    headerButtonLabel: optText(40),
    headerButtonUrl: optUrl,
    footerNote: optText(200),
  }),
  contact_details: z.object({
    mapUrl: z.string().trim().max(2048).regex(/^https:\/\/(?:maps\.app\.goo\.gl\/|(?:www\.)?google\.com\/maps\/|maps\.google\.com\/)[^\s]+$/, "Enter a Google Maps link").or(z.literal("")).optional(),
    mapEmbedUrl: z.string().trim().max(8192).regex(/^https:\/\/www\.google\.com\/maps\/embed\?[^\s]+$/, "Enter the Google Maps iframe src URL").or(z.literal("")).optional(),
    phones: z.array(phone).max(10).default([]),
    whatsapps: z.array(phone).max(10).default([]),
    emails: z
      .array(z.object({ email: z.email(), label: optText(60) }))
      .max(10)
      .default([]),
    address: z
      .object({
        line1: optText(200),
        city: optText(100),
        state: optText(100),
        country: optText(100),
        postalCode: optText(20),
      })
      .default({}),
  }),
  social_links: z
    .array(
      z.object({
        platform: z.enum([
          "facebook",
          "x",
          "instagram",
          "pinterest",
          "linkedin",
          "youtube",
        ]),
        url: z.url().max(2048),
      }),
    )
    .max(12),
  seo_defaults: z.object({
    noIndexNoFollow: z.boolean().default(true),
    siteName: optText(120),
    defaultMetaTitle: optText(200),
    defaultMetaDescription: optText(320),
    defaultOgImage: optUrl,
    googleSiteVerification: optText(200),
    gtmId: optText(40),
  }),
  // Brand colours as #rrggbb; the website derives its tints and shades from them. Empty = the built-in look.
  theme: z.object({
    primaryColor: hexColor,
    accentColor: hexColor,
    highlightColor: hexColor,
  }),
  website_tags: websiteTagsSchema,
  homepage_lightbox: z.object({
    enabled: z.boolean().default(false),
    frequency: z.enum(["daily", "always"]).default("daily"),
    items: z.array(lightboxItem).default([]),
  }).refine(({ enabled, items }) => !enabled || items.length > 0, {
    path: ["items"],
    message: "Add an image or YouTube video before enabling the lightbox",
  }),
  sitemap: z.object({
    hiddenUrls: z.array(z.url().max(2048)).max(10_000).default([])
      .transform((urls) => [...new Set(urls)]),
  }),
  notifications: z.object({
    ...inquiryEmailFields,
    smsEnabled: z.boolean().default(false),
    smsNumbers: z.array(smsNumber).transform((numbers) => [...new Set(numbers)]).default([]),
  }).refine(({ smsEnabled, smsNumbers }) => !smsEnabled || smsNumbers.length > 0, {
    path: ["smsNumbers"],
    message: "Add at least one mobile number to enable SMS",
  }).transform(({ inquiryEmail, inquiryEmails, inquiryEmailEnabled, ...sms }) => ({
    ...sms,
    inquiryEmailEnabled,
    inquiryEmails: inquiryRecipients({ inquiryEmail, inquiryEmails, inquiryEmailEnabled }),
  })),
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;
export const SETTING_KEYS = Object.keys(SETTING_SCHEMAS) as SettingKey[];

/** Empty-but-valid value shown before anything has been saved. */
export const SETTING_DEFAULTS: Record<SettingKey, unknown> = {
  company_data: { title: "" },
  contact_details: { phones: [], whatsapps: [], emails: [], address: {} },
  social_links: [],
  seo_defaults: { noIndexNoFollow: true },
  theme: {},
  website_tags: [],
  homepage_lightbox: { enabled: false, frequency: "daily", items: [] },
  sitemap: { hiddenUrls: [] },
  notifications: { inquiryEmailEnabled: true, inquiryEmails: [], smsEnabled: false, smsNumbers: [] },
};

/** Keys the website may read. `notifications` stays private (it holds an internal mailbox). */
export const PUBLIC_SETTING_KEYS: SettingKey[] = [
  "company_data",
  "contact_details",
  "social_links",
  "seo_defaults",
  "theme",
  "homepage_lightbox",
  "sitemap",
];
