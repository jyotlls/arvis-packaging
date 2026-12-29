/**
 * Modules that can be switched on/off per site. The same admin code and database
 * schema are deployed everywhere; each site's own `settings.features` row decides
 * what is visible in the panel and reachable through the API.
 *
 * Always-on core (not listed): dashboard, media library, admin users, settings, modules.
 */
export const FEATURE_DEFS = [
  {
    key: "pages",
    label: "Pages",
    group: "Content",
    description: "Block-based website pages.",
    default: true,
  },
  {
    key: "menus",
    label: "Menus",
    group: "Content",
    description: "Header and footer navigation.",
    default: true,
  },
  {
    key: "sliders",
    label: "Sliders",
    group: "Content",
    description: "Home page banners.",
    default: true,
  },
  {
    key: "gallery",
    label: "Image gallery",
    group: "Content",
    description: "Gallery albums and images.",
    default: true,
  },
  {
    key: "services",
    label: "Services",
    group: "Content",
    description: "Service pages and listings.",
    default: true,
  },
  {
    key: "testimonials",
    label: "Testimonials",
    group: "Content",
    description: "Customer quotes.",
    default: true,
  },
  {
    key: "blog",
    label: "Blog",
    group: "Content",
    description: "Articles with SEO, scheduling and slug redirects.",
    default: true,
  },
  {
    key: "blog_categories",
    label: "Blog categories",
    group: "Content",
    description: "Group blog posts into categories.",
    default: false,
    requires: ["blog"],
  },
  {
    key: "news_events",
    label: "News & events",
    group: "Content",
    description: "Time-sensitive announcements and events.",
    default: true,
  },
  {
    key: "catalogs",
    label: "E-catalogue",
    group: "Content",
    description: "Downloadable PDF brochures.",
    default: true,
  },
  {
    key: "products",
    label: "Products",
    group: "Catalogue",
    description: "Product catalogue.",
    default: false,
  },
  {
    key: "categories",
    label: "Product categories",
    group: "Catalogue",
    description: "Unlimited-depth category tree.",
    default: false,
    requires: ["products"],
  },
  {
    key: "attributes",
    label: "Product attributes",
    group: "Catalogue",
    description: "Dynamic specification fields and filters.",
    default: false,
    requires: ["products"],
  },
  {
    key: "variants",
    label: "Product variants",
    group: "Catalogue",
    description: "SKU matrix built from attributes.",
    default: false,
    requires: ["products", "attributes"],
  },
  {
    key: "inquiries",
    label: "Inquiries",
    group: "Leads",
    description: "Contact and product enquiries.",
    default: true,
  },
  {
    key: "seo",
    label: "SEO / meta data",
    group: "SEO",
    description: "Per-page meta tags and structured data.",
    default: true,
  },
  {
    key: "redirects",
    label: "Redirects",
    group: "SEO",
    description:
      "301/302 redirects from old URLs, so a site move keeps its search ranking.",
    default: true,
  },
  {
    key: "contact_details",
    label: "Contact locations",
    group: "Contact",
    description: "Head office, branches, sales and support.",
    default: true,
  },
  {
    key: "access_log",
    label: "Access log",
    group: "System",
    description: "Audit trail of admin activity.",
    default: true,
  },
] as const;

export type FeatureKey = (typeof FEATURE_DEFS)[number]["key"];
export type FeatureFlags = Record<FeatureKey, boolean>;

export const FEATURE_KEYS = FEATURE_DEFS.map((d) => d.key) as FeatureKey[];
