import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { cleanHtml, optText, optUrl, safeUrl } from "../../common/zod";

const id = z.string().min(1).max(64);

const hero = z.object({
  id,
  type: z.literal("hero"),
  data: z.object({
    eyebrow: optText(120),
    heading: z.string().min(1).max(200),
    subheading: optText(1000),
    imageUrl: optUrl,
    ctaLabel: optText(60),
    ctaUrl: optUrl,
    secondaryLabel: optText(60),
    secondaryUrl: optUrl,
    stats: z
      .array(
        z.object({
          value: z.string().min(1).max(40),
          label: z.string().min(1).max(80),
        }),
      )
      .max(8)
      .default([]),
    align: z.enum(["left", "center"]).default("center"),
  }),
});

const richText = z.object({
  id,
  type: z.literal("richText"),
  data: z.object({ html: z.string().max(100_000).transform(cleanHtml) }),
});

const image = z.object({
  id,
  type: z.literal("image"),
  data: z.object({
    url: safeUrl,
    alt: z.string().max(200).default(""),
    caption: optText(300),
  }),
});

const cards = z.object({
  id,
  type: z.literal("cards"),
  data: z.object({
    title: optText(200),
    items: z
      .array(
        z.object({
          title: z.string().min(1).max(120),
          text: optText(500),
          imageUrl: optUrl,
          linkUrl: optUrl,
        }),
      )
      .max(24),
  }),
});

const cta = z.object({
  id,
  type: z.literal("cta"),
  data: z.object({
    heading: z.string().min(1).max(200),
    eyebrow: optText(120),
    text: optText(500),
    buttonLabel: z.string().min(1).max(60),
    buttonUrl: safeUrl,
  }),
});

const faq = z.object({
  id,
  type: z.literal("faq"),
  data: z.object({
    title: optText(200),
    items: z
      .array(
        z.object({
          question: z.string().min(1).max(300),
          answer: z.string().min(1).max(2000),
        }),
      )
      .max(50),
  }),
});

const tone = z.enum(["light", "muted", "dark"]).default("light");

/** Optional HTML field: "" / null mean "not set"; everything else is sanitised. */
const optHtml = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.string().max(max).transform(cleanHtml).optional(),
  );

const section = z.object({
  id,
  type: z.literal("section"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    tone,
    body: optHtml(100_000),
    imageUrl: optUrl,
    imageAlt: optText(200),
    imageSide: z.enum(["left", "right"]).default("right"),
    layout: z.enum(["stacked", "split"]).optional(),
    display: z
      .enum([
        "none",
        "cards",
        "bullets",
        "checklist",
        "steps",
        "numbered",
        "list",
        "stats",
        "people",
        "links",
        "tiles",
        "grid",
      ])
      .default("none"),
    items: z
      .array(
        z.object({
          title: z.string().min(1).max(200),
          text: optText(2000),
          tag: optText(120),
          meta: optText(120),
          imageUrl: optUrl,
          linkUrl: optUrl,
        }),
      )
      .max(60)
      .default([]),
    footer: optHtml(20_000),
    ctaLabel: optText(60),
    ctaUrl: optUrl,
  }),
});

const table = z.object({
  id,
  type: z.literal("table"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    tone,
    columns: z.array(z.string().max(120)).min(1).max(12),
    rows: z.array(z.array(z.string().max(1000)).max(12)).max(200),
  }),
});

const contact = z.object({
  id,
  type: z.literal("contact"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    text: optText(1000),
    formTitle: optText(120),
    showDetails: z.boolean().default(true),
    tone,
  }),
});

const products = z.object({
  id,
  type: z.literal("products"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    text: optText(1000),
    variant: z.enum(["catalogue", "featured"]).default("featured"),
    limit: z.coerce.number().int().min(1).max(100).default(6),
    tone,
    linkLabel: optText(60),
    linkUrl: optUrl,
  }),
});

const VIDEO_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "vimeo.com",
  "www.vimeo.com",
  "player.vimeo.com",
];

const video = z.object({
  id,
  type: z.literal("video"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    url: safeUrl.refine((v) => {
      try {
        const u = new URL(v);
        return u.protocol === "https:" && VIDEO_HOSTS.includes(u.hostname);
      } catch {
        return false;
      }
    }, "Use a YouTube or Vimeo link (https://…)"),
    tone,
  }),
});

const testimonials = z.object({
  id,
  type: z.literal("testimonials"),
  data: z.object({
    eyebrow: optText(120),
    title: optText(200),
    limit: z.coerce.number().int().min(1).max(24).default(6),
    tone,
  }),
});

/** The original design's home page: one block holding every editable text, number, list, image and link. */
const heading = { eyebrow: optText(120), title: z.string().min(1).max(200) };
const link = { linkLabel: optText(80), linkUrl: optUrl };
const homePage = z.object({
  id,
  type: z.literal("homePage"),
  data: z.object({
    hero: z
      .object({
        eyebrow: optText(120),
        headingLine1: z.string().min(1).max(120),
        headingHighlight: optText(120),
        text: optText(600),
        imageUrl: optUrl,
        imageAlt: optText(200),
        primaryLabel: optText(60),
        primaryUrl: optUrl,
        secondaryLabel: optText(60),
        secondaryUrl: optUrl,
        stats: z
          .array(
            z.object({
              value: z.string().min(1).max(30),
              label: z.string().min(1).max(60),
            }),
          )
          .max(4)
          .default([]),
      })
      .optional(),
    intro: z
      .object({
        ...heading,
        titleMuted: optText(200),
        imageUrl: optUrl,
        imageAlt: optText(200),
        badgeValue: optText(20),
        badgeLabel: optText(40),
        paragraphs: z
          .array(z.string().max(3000).transform(cleanHtml))
          .max(8)
          .default([]),
        ...link,
      })
      .optional(),
    capabilities: z
      .object({
        ...heading,
        items: z
          .array(
            z.object({ title: z.string().min(1).max(120), body: optText(400) }),
          )
          .max(12)
          .default([]),
      })
      .optional(),
    inAction: z
      .object({
        ...heading,
        items: z
          .array(
            z.object({
              imageUrl: optUrl,
              title: z.string().min(1).max(120),
              body: optText(400),
            }),
          )
          .max(6)
          .default([]),
      })
      .optional(),
    products: z
      .object({
        ...heading,
        text: optText(600),
        items: z
          .array(
            z.object({
              product: z.string().min(1).max(120),
              cas: optText(40),
              use: optText(60),
            }),
          )
          .max(12)
          .default([]),
        ...link,
      })
      .optional(),
    highlights: z
      .object({
        ...heading,
        items: z.array(z.string().min(1).max(240)).max(16).default([]),
      })
      .optional(),
    leadership: z
      .object({
        ...heading,
        people: z
          .array(
            z.object({
              name: z.string().min(1).max(120),
              role: optText(80),
              initials: optText(4),
            }),
          )
          .max(9)
          .default([]),
        ...link,
      })
      .optional(),
    esg: z
      .object({
        ...heading,
        text: optText(600),
        ...link,
        pillars: z.array(z.string().min(1).max(80)).max(8).default([]),
      })
      .optional(),
    faq: z
      .object({
        ...heading,
        items: z
          .array(
            z.object({
              question: z.string().min(1).max(300),
              answer: z.string().min(1).max(2000),
            }),
          )
          .max(20)
          .default([]),
      })
      .optional(),
    consultation: z.object({ ...heading, text: optText(600) }).optional(),
    cta: z
      .object({ ...heading, buttonLabel: optText(60), buttonUrl: optUrl })
      .optional(),
  }),
});

const block = z.discriminatedUnion("type", [
  hero,
  richText,
  image,
  cards,
  cta,
  faq,
  section,
  table,
  contact,
  products,
  video,
  testimonials,
  homePage,
]);
const blocks = z.array(block).max(60);

export type Block = z.infer<typeof block>;
export const BLOCK_TYPES = [
  "hero",
  "richText",
  "image",
  "cards",
  "cta",
  "faq",
  "section",
  "table",
  "contact",
  "products",
  "video",
  "testimonials",
  "homePage",
] as const;

/** Validates and normalises (sanitises rich text, trims empties) an untrusted blocks array. */
export function parseBlocks(input: unknown): Block[] {
  const result = blocks.safeParse(input);
  if (result.success) return result.data;
  throw new BadRequestException(
    result.error.issues
      .map((i) => `blocks.${i.path.join(".")}: ${i.message}`)
      .slice(0, 10),
  );
}
