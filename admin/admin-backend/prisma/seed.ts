import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import * as argon2 from "argon2";
import {
  LeadStatus,
  MenuItemType,
  MenuLocation,
  PrismaClient,
  PublishStatus,
  Role,
} from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(process.env.DATABASE_URL as string),
});

// Safe to re-run: keyed rows use upsert, keyless tables are only filled when empty.
async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password)
    throw new Error("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set");

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Super Admin",
      role: Role.SUPER_ADMIN,
      passwordHash: await argon2.hash(password),
    },
  });

  // Demo staff share the seed password; remove them before going to production.
  const demoPasswordHash = await argon2.hash(password);
  for (const u of [
    { email: "admin@demo.test", name: "Demo Admin", role: Role.ADMIN },
    { email: "editor@demo.test", name: "Demo Editor", role: Role.EDITOR },
  ]) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash: demoPasswordHash },
    });
  }

  const services = [
    [
      "web-development",
      "Web Development",
      "Fast, accessible websites built on modern stacks.",
    ],
    ["mobile-apps", "Mobile Apps", "Cross-platform apps for iOS and Android."],
    [
      "seo-marketing",
      "SEO & Marketing",
      "Technical SEO, content and campaign management.",
    ],
    [
      "ui-ux-design",
      "UI/UX Design",
      "Research-led interface design and prototyping.",
    ],
  ];
  for (const [i, [slug, title, summary]] of services.entries()) {
    await prisma.service.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title,
        summary,
        content: `${summary}\n\nTell us about your project and we will propose a plan.`,
        status: PublishStatus.PUBLISHED,
        sortOrder: i,
        seoTitle: `${title} | Agency`,
        seoDesc: summary,
      },
    });
  }

  const posts = [
    [
      "why-performance-matters",
      "Why Website Performance Matters",
      PublishStatus.PUBLISHED,
    ],
    [
      "choosing-a-tech-stack",
      "Choosing the Right Tech Stack",
      PublishStatus.PUBLISHED,
    ],
    ["our-2027-roadmap", "Our 2027 Roadmap (draft)", PublishStatus.DRAFT],
  ] as const;
  for (const [slug, title, status] of posts) {
    await prisma.post.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title,
        excerpt: `${title} — a short summary for listing pages.`,
        content: `# ${title}\n\nSample article body written in Markdown.`,
        status,
        publishedAt: status === PublishStatus.PUBLISHED ? new Date() : null,
      },
    });
  }

  if ((await prisma.testimonial.count()) === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          author: "Priya Sharma",
          company: "Northwind",
          quote: "Delivered ahead of schedule and the quality was outstanding.",
          rating: 5,
          status: PublishStatus.PUBLISHED,
        },
        {
          author: "Daniel Okafor",
          company: "Contoso",
          quote: "Clear communication throughout the whole project.",
          rating: 5,
          status: PublishStatus.PUBLISHED,
        },
        {
          author: "Mei Tanaka",
          company: "Globex",
          quote: "Great results, would work with them again.",
          rating: 4,
          status: PublishStatus.DRAFT,
        },
      ],
    });
  }

  if ((await prisma.inquiry.count()) === 0) {
    await prisma.inquiry.createMany({
      data: [
        {
          name: "Alice Johnson",
          email: "alice@example.com",
          phone: "5550101",
          countryCode: "+1",
          message: "We need a new marketing website.",
          status: LeadStatus.NEW,
          sourcePage: "/contact",
        },
        {
          name: "Bob Smith",
          email: "bob@example.com",
          phone: "9876543210",
          message: "Quote for a mobile app, please.",
          status: LeadStatus.CONTACTED,
          isRead: true,
          sourcePage: "/contact",
        },
        {
          name: "Carla Gomez",
          email: "carla@example.com",
          phone: "600000000",
          countryCode: "+34",
          message: "Looking for SEO help for our shop.",
          status: LeadStatus.QUALIFIED,
          isRead: true,
          sourcePage: "/services/seo",
        },
        {
          name: "Dev Patel",
          email: "dev@example.com",
          phone: "9123456780",
          message: "Redesign of our dashboard.",
          status: LeadStatus.CLOSED,
          isRead: true,
          sourcePage: "/contact",
        },
        {
          name: "Spam Bot",
          email: "buy-now@example.net",
          phone: "000000",
          message: "CHEAP WATCHES!!!",
          status: LeadStatus.SPAM,
          isRead: true,
          sourcePage: "/contact",
        },
      ],
    });
  }

  await seedSiteContent();
  await seedPagesAndMenus();
  await seedCatalogue();
}

/** Settings, module switches and the small marketing modules (all idempotent). */
async function seedSiteContent() {
  const setting = (key: string, value: object) =>
    prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });

  // Development database: every module on so the whole panel can be explored.
  await setting("features", {
    pages: true,
    menus: true,
    sliders: true,
    gallery: true,
    services: true,
    testimonials: true,
    blog: true,
    blog_categories: true,
    news_events: true,
    catalogs: true,
    products: true,
    categories: true,
    attributes: true,
    variants: true,
    inquiries: true,
    seo: true,
    contact_details: true,
    access_log: true,
  });
  await setting("company_data", {
    title: "Agency",
    tagline: "We build things that work",
  });
  await setting("contact_details", {
    phones: [{ countryCode: "+91", number: "9876543210", label: "Sales" }],
    whatsapps: [{ countryCode: "+91", number: "9876543210", label: "Chat" }],
    emails: [{ email: "hello@example.com", label: "General" }],
    address: {
      line1: "12 Example Street",
      city: "Mumbai",
      state: "MH",
      country: "India",
      postalCode: "400001",
    },
  });
  await setting("social_links", [
    { platform: "linkedin", url: "https://linkedin.com/company/example" },
    { platform: "instagram", url: "https://instagram.com/example" },
  ]);
  await setting("seo_defaults", {
    siteName: "Agency",
    defaultMetaTitle: "Agency | We build things that work",
    defaultMetaDescription: "Websites, apps and growth for ambitious teams.",
  });
  await setting("notifications", { inquiryEmail: "leads@example.com" });

  if ((await prisma.slider.count()) === 0) {
    await prisma.slider.createMany({
      data: [
        {
          title: "We build things that work",
          description: "Websites, apps and growth.",
          imageUrl: "https://picsum.photos/seed/slide1/1600/600",
          imageAlt: "Team at work",
          redirectUrl: "/contact",
          sortOrder: 0,
        },
        {
          title: "Our latest projects",
          description: "See what we shipped.",
          imageUrl: "https://picsum.photos/seed/slide2/1600/600",
          imageAlt: "Project showcase",
          redirectUrl: "/services",
          sortOrder: 1,
        },
      ],
    });
  }
  if ((await prisma.catalog.count()) === 0) {
    await prisma.catalog.create({
      data: {
        title: "Company brochure",
        coverImage: "https://picsum.photos/seed/cat1/400/560",
        coverAlt: "Brochure cover",
        pdfFile: "https://example.com/brochure.pdf",
        fileSizeKb: 1200,
        sortOrder: 0,
      },
    });
  }
  if ((await prisma.galleryAlbum.count()) === 0) {
    const album = await prisma.galleryAlbum.create({
      data: { name: "Office", slug: "office", description: "Our workspace" },
    });
    await prisma.galleryImage.createMany({
      data: [1, 2, 3].map((n) => ({
        albumId: album.id,
        imageUrl: `https://picsum.photos/seed/office${n}/800/600`,
        alt: `Office photo ${n}`,
        sortOrder: n,
      })),
    });
  }
  for (const [page, title] of [
    ["home", "Home"],
    ["about", "About us"],
    ["contact", "Contact"],
  ] as const) {
    await prisma.pageMeta.upsert({
      where: { page },
      update: {},
      create: {
        page,
        title: `${title} | Agency`,
        description: `${title} page of Agency.`,
      },
    });
  }
  await prisma.publicContact.upsert({
    where: { type: "HEAD_OFFICE" },
    update: {},
    create: {
      type: "HEAD_OFFICE",
      phones: ["+91 9876543210"],
      emails: ["hello@example.com"],
      whatsapps: [],
      address: "12 Example Street\nMumbai 400001",
      showMap: false,
    },
  });
  await prisma.blogCategory.upsert({
    where: { slug: "news" },
    update: {},
    create: { name: "News", slug: "news", sortOrder: 0 },
  });
  await prisma.blogCategory.upsert({
    where: { slug: "guides" },
    update: {},
    create: { name: "Guides", slug: "guides", sortOrder: 1 },
  });
}

type SeedBlock = { id: string; type: string; data: Record<string, unknown> };

async function seedPagesAndMenus() {
  const pages: {
    slug: string;
    title: string;
    isHome?: boolean;
    blocks: SeedBlock[];
  }[] = [
    {
      slug: "home",
      title: "Home",
      isHome: true,
      blocks: [
        {
          id: "h1",
          type: "hero",
          data: {
            heading: "We build things that work",
            subheading: "Websites, apps and growth for ambitious teams.",
            ctaLabel: "Get a quote",
            ctaUrl: "/contact",
            align: "center",
          },
        },
        {
          id: "h2",
          type: "cards",
          data: {
            title: "What we do",
            items: [
              {
                title: "Web Development",
                text: "Fast, accessible websites.",
                linkUrl: "/services/web-development",
              },
              {
                title: "Mobile Apps",
                text: "iOS and Android apps.",
                linkUrl: "/services/mobile-apps",
              },
              {
                title: "SEO & Marketing",
                text: "Be found by the right people.",
              },
            ],
          },
        },
        {
          id: "h3",
          type: "cta",
          data: {
            heading: "Ready to start?",
            text: "Tell us about your project.",
            buttonLabel: "Contact us",
            buttonUrl: "/contact",
          },
        },
      ],
    },
    {
      slug: "about",
      title: "About us",
      blocks: [
        {
          id: "a1",
          type: "hero",
          data: {
            heading: "About us",
            subheading: "A small team with big ideas.",
            align: "left",
          },
        },
        {
          id: "a2",
          type: "richText",
          data: {
            html: "<p>We are a digital agency focused on <strong>quality</strong> and clear communication.</p>",
          },
        },
      ],
    },
    {
      slug: "services",
      title: "Services",
      blocks: [
        {
          id: "s1",
          type: "hero",
          data: { heading: "Our services", align: "center" },
        },
        {
          id: "s2",
          type: "cards",
          data: {
            items: [
              {
                title: "Web Development",
                linkUrl: "/services/web-development",
              },
              { title: "Mobile Apps", linkUrl: "/services/mobile-apps" },
            ],
          },
        },
      ],
    },
    {
      slug: "services/web-development",
      title: "Web Development",
      blocks: [
        {
          id: "w1",
          type: "hero",
          data: { heading: "Web Development", align: "left" },
        },
        {
          id: "w2",
          type: "richText",
          data: { html: "<p>Modern, fast websites built with Next.js.</p>" },
        },
        {
          id: "w3",
          type: "faq",
          data: {
            title: "FAQ",
            items: [
              {
                question: "How long does a site take?",
                answer: "Most sites launch in 4 to 8 weeks.",
              },
            ],
          },
        },
      ],
    },
    {
      slug: "services/mobile-apps",
      title: "Mobile Apps",
      blocks: [
        {
          id: "m1",
          type: "hero",
          data: { heading: "Mobile Apps", align: "left" },
        },
        {
          id: "m2",
          type: "richText",
          data: { html: "<p>Cross-platform apps for iOS and Android.</p>" },
        },
      ],
    },
    {
      slug: "contact",
      title: "Contact",
      blocks: [
        {
          id: "c1",
          type: "hero",
          data: { heading: "Contact us", align: "center" },
        },
        {
          id: "c2",
          type: "richText",
          data: {
            html: '<p>Email <a href="mailto:hello@example.com">hello@example.com</a></p>',
          },
        },
      ],
    },
    {
      slug: "privacy",
      title: "Privacy policy",
      blocks: [
        {
          id: "p1",
          type: "richText",
          data: {
            html: "<h2>Privacy policy</h2><p>Replace this text with your policy.</p>",
          },
        },
      ],
    },
  ];

  const idBySlug = new Map<string, string>();
  for (const p of pages) {
    const row = await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        isHome: !!p.isHome,
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date(),
        blocks: p.blocks as never,
        seoTitle: p.title,
      },
    });
    idBySlug.set(p.slug, row.id);
  }

  type SeedItem = {
    label: string;
    slug?: string;
    url?: string;
    group?: boolean;
    children?: SeedItem[];
  };
  const build = async (
    location: MenuLocation,
    name: string,
    items: SeedItem[],
  ) => {
    const menu = await prisma.menu.upsert({
      where: { location },
      update: {},
      create: { location, name },
    });
    if ((await prisma.menuItem.count({ where: { menuId: menu.id } })) > 0)
      return;
    const add = async (list: SeedItem[], parentId: string | null) => {
      for (const [sortOrder, it] of list.entries()) {
        const row = await prisma.menuItem.create({
          data: {
            menuId: menu.id,
            parentId,
            sortOrder,
            label: it.label,
            type: it.group
              ? MenuItemType.GROUP
              : it.slug
                ? MenuItemType.PAGE
                : MenuItemType.URL,
            pageId: it.slug ? idBySlug.get(it.slug) : null,
            url: it.url ?? null,
          },
        });
        if (it.children) await add(it.children, row.id);
      }
    };
    await add(items, null);
  };

  await build(MenuLocation.HEADER, "Header menu", [
    { label: "Home", slug: "home" },
    { label: "About", slug: "about" },
    {
      label: "Services",
      slug: "services",
      children: [
        { label: "Web Development", slug: "services/web-development" },
        { label: "Mobile Apps", slug: "services/mobile-apps" },
      ],
    },
    { label: "Contact", slug: "contact" },
  ]);
  await build(MenuLocation.FOOTER, "Footer menu", [
    {
      label: "Company",
      group: true,
      children: [
        { label: "About", slug: "about" },
        { label: "Contact", slug: "contact" },
      ],
    },
    {
      label: "Legal",
      group: true,
      children: [{ label: "Privacy policy", slug: "privacy" }],
    },
  ]);
}

/** Sample catalogue: category tree, attributes, products (spec + variant mode) and news. */
async function seedCatalogue() {
  if ((await prisma.productCategory.count()) === 0) {
    const web = await prisma.productCategory.create({
      data: { name: "Web", slug: "web", path: "", sortOrder: 0 },
    });
    await prisma.productCategory.update({
      where: { id: web.id },
      data: { path: `${web.id}/` },
    });
    const themes = await prisma.productCategory.create({
      data: {
        name: "Themes",
        slug: "themes",
        parentId: web.id,
        path: "",
        sortOrder: 0,
      },
    });
    await prisma.productCategory.update({
      where: { id: themes.id },
      data: { path: `${web.id}/${themes.id}/` },
    });
    const apps = await prisma.productCategory.create({
      data: { name: "Apps", slug: "apps", path: "", sortOrder: 1 },
    });
    await prisma.productCategory.update({
      where: { id: apps.id },
      data: { path: `${apps.id}/` },
    });

    const size = await prisma.attribute.create({
      data: {
        name: "Size",
        slug: "size",
        type: "SELECT",
        isFilterable: true,
        isVariantOption: true,
        sortOrder: 0,
        values: {
          create: [
            { value: "Small", sortOrder: 0 },
            { value: "Large", sortOrder: 1 },
          ],
        },
      },
      include: { values: true },
    });
    const color = await prisma.attribute.create({
      data: {
        name: "Color",
        slug: "color",
        type: "COLOR_SWATCH",
        isFilterable: true,
        isVariantOption: true,
        sortOrder: 1,
        values: {
          create: [
            { value: "Black", colorHex: "#111111", sortOrder: 0 },
            { value: "White", colorHex: "#FFFFFF", sortOrder: 1 },
          ],
        },
      },
      include: { values: true },
    });
    const license = await prisma.attribute.create({
      data: {
        name: "License",
        slug: "license",
        type: "SELECT",
        isFilterable: true,
        sortOrder: 2,
        values: { create: [{ value: "Single site" }, { value: "Unlimited" }] },
      },
      include: { values: true },
    });

    const starter = await prisma.product.create({
      data: {
        name: "Starter Website Theme",
        slug: "starter-website-theme",
        shortDescription: "A clean multi-purpose theme.",
        description: "<p>A clean, fast theme for small businesses.</p>",
        coverImage: "https://picsum.photos/seed/theme/800/600",
        galleryImages: [
          {
            url: "https://picsum.photos/seed/theme2/800/600",
            alt: "Theme preview",
          },
        ],
        categories: { connect: [{ id: themes.id }] },
        sortOrder: 0,
      },
    });
    await prisma.productAttributeValue.create({
      data: {
        productId: starter.id,
        attributeId: license.id,
        attributeValueId: license.values[0].id,
      },
    });

    const tee = await prisma.product.create({
      data: {
        name: "Agency Tee",
        slug: "agency-tee",
        shortDescription: "Soft cotton tee with our logo.",
        hasVariants: true,
        coverImage: "https://picsum.photos/seed/tee/800/600",
        categories: { connect: [{ id: apps.id }] },
        sortOrder: 1,
      },
    });
    for (const [i, [s, c]] of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ].entries()) {
      await prisma.productVariant.create({
        data: {
          productId: tee.id,
          sku: `TEE-${size.values[s].value[0]}-${color.values[c].value[0]}`,
          title: `${size.values[s].value} / ${color.values[c].value}`,
          price: 19 + i,
          values: {
            create: [
              { attributeValueId: size.values[s].id },
              { attributeValueId: color.values[c].id },
            ],
          },
        },
      });
    }
  }

  // Second spec-mode product so faceted filtering (OR within an attribute, AND across) has data.
  if (
    !(await prisma.product.findUnique({ where: { slug: "pro-website-theme" } }))
  ) {
    const license = await prisma.attribute.findUnique({
      where: { slug: "license" },
      include: { values: true },
    });
    const color = await prisma.attribute.findUnique({
      where: { slug: "color" },
      include: { values: true },
    });
    // A category slug is unique per main category (not globally), so look the top-level one up explicitly.
    const themes = await prisma.productCategory.findFirst({
      where: { slug: "themes", parentId: null },
    });
    if (license && color && themes) {
      const pro = await prisma.product.create({
        data: {
          name: "Pro Website Theme",
          slug: "pro-website-theme",
          shortDescription: "Everything in Starter, plus more.",
          coverImage: "https://picsum.photos/seed/pro/800/600",
          categories: { connect: [{ id: themes.id }] },
          sortOrder: 2,
        },
      });
      await prisma.productAttributeValue.createMany({
        data: [
          {
            productId: pro.id,
            attributeId: license.id,
            attributeValueId: license.values.find(
              (v) => v.value === "Unlimited",
            )!.id,
          },
          {
            productId: pro.id,
            attributeId: color.id,
            attributeValueId: color.values.find((v) => v.value === "Black")!.id,
          },
        ],
      });
    }
  }

  if ((await prisma.newsEvent.count()) === 0) {
    const now = new Date();
    await prisma.newsEvent.createMany({
      data: [
        {
          type: "NEWS",
          slug: "we-launched-a-new-site",
          title: "We launched a new site",
          excerpt: "Our new website is live.",
          content: "<h2>Hello</h2><p>Our new website is live.</p>",
          status: "PUBLISHED",
          publishedAt: now,
        },
        {
          type: "EVENT",
          slug: "open-house-2027",
          title: "Open house 2027",
          excerpt: "Join us at the studio.",
          content: "<p>Come and meet the team.</p>",
          status: "PUBLISHED",
          publishedAt: now,
          eventStartsAt: new Date(now.getTime() + 30 * 86_400_000),
          location: "Mumbai studio",
        },
      ],
    });
  }

  const guides = await prisma.blogCategory.findUnique({
    where: { slug: "guides" },
  });
  if (guides) {
    await prisma.post.updateMany({
      where: { slug: "choosing-a-tech-stack", categories: { none: {} } },
      data: {},
    });
    const post = await prisma.post.findUnique({
      where: { slug: "choosing-a-tech-stack" },
    });
    if (post)
      await prisma.post.update({
        where: { id: post.id },
        data: { categories: { connect: [{ id: guides.id }] } },
      });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
