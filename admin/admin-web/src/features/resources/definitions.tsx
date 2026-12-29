import { ActiveDot, RelationName, StatusBadge, Thumb } from "./cells";
import { joinList, text } from "./cell-utils";
import type { FieldDef, FilterDef, ResourceDef } from "./types";
import { mediaSrc } from "@/lib/media";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft (hidden)" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];
const statusFilter: FilterDef = {
  name: "status",
  label: "All statuses",
  options: STATUS_OPTIONS.map((o) => ({
    value: o.value,
    label: o.label.split(" ")[0],
  })),
};
const albumFilter: FilterDef = {
  name: "albumId",
  label: "All albums",
  options: [],
  optionsFrom: { path: "gallery-albums", labelKey: "name" },
};
const activeFilter: FilterDef = {
  name: "isActive",
  label: "Active & hidden",
  options: [
    { value: "true", label: "Active" },
    { value: "false", label: "Hidden" },
  ],
};

const sortOrder: FieldDef = {
  name: "sortOrder",
  label: "Sort order",
  type: "number",
  half: true,
  help: "Lower numbers first. You can also drag rows in the list.",
};
const isActive: FieldDef = {
  name: "isActive",
  label: "Active",
  type: "switch",
  help: "Inactive items are hidden on the website",
};
const slugField: FieldDef = {
  name: "slug",
  label: "URL slug",
  type: "text",
  half: true,
  help: "Leave blank to generate it from the title.",
  placeholder: "auto-generated",
};

export const services: ResourceDef = {
  route: "services",
  api: "services",
  title: "Services",
  singular: "Service",
  description: "What you offer. Each service can have its own page content.",
  feature: "services",
  searchable: true,
  reorderable: true,
  filters: [statusFilter],
  defaults: { status: "DRAFT", sortOrder: 0, gallery: [] },
  fields: [
    { name: "title", label: "Title", type: "text", required: true, half: true },
    slugField,
    { name: "summary", label: "Short summary", type: "textarea" },
    {
      name: "icon",
      label: "Icon name",
      type: "text",
      half: true,
      help: "Optional, e.g. a lucide icon name the website maps to an icon.",
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      half: true,
      options: STATUS_OPTIONS,
    },
    { name: "coverMedia", label: "Cover image", type: "image" },
    { name: "content", label: "Full description", type: "richtext" },
    { name: "gallery", label: "Gallery", type: "images" },
    sortOrder,
    { name: "seoTitle", label: "SEO title", type: "text", half: true },
    { name: "seoDesc", label: "SEO description", type: "textarea" },
  ],
  columns: [
    {
      key: "coverMedia",
      label: "",
      render: (r) => <Thumb src={r.coverMedia} />,
    },
    {
      key: "title",
      label: "Title",
      render: (r) => <span className="font-medium">{text(r, "title")}</span>,
    },
    {
      key: "slug",
      label: "URL",
      render: (r) => <span className="text-slate-500">/{text(r, "slug")}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
  ],
};

export const sliders: ResourceDef = {
  route: "sliders",
  api: "sliders",
  title: "Home sliders",
  singular: "Slider",
  description:
    "Banners that rotate at the top of the home page, shown in this order.",
  feature: "sliders",
  reorderable: true,
  filters: [activeFilter],
  defaults: { isActive: true, sortOrder: 0 },
  fields: [
    { name: "title", label: "Title", type: "text", half: true },
    {
      name: "redirectUrl",
      label: "Link (where the banner goes)",
      type: "text",
      half: true,
      placeholder: "/contact or https://…",
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      help: "Line 1 = the sub-heading under the title. Line 2 (optional) = the button text; if empty the button says \"Explore Now\". The button only appears when a Link is set.",
    },
    { name: "imageUrl", label: "Banner image", type: "image", required: true },
    { name: "imageAlt", label: "Image alt text (for SEO)", type: "text" },
    sortOrder,
    isActive,
  ],
  columns: [
    { key: "imageUrl", label: "", render: (r) => <Thumb src={r.imageUrl} /> },
    {
      key: "title",
      label: "Title",
      render: (r) => <span className="font-medium">{text(r, "title")}</span>,
    },
    { key: "redirectUrl", label: "Links to" },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

export const catalogs: ResourceDef = {
  route: "catalogs",
  api: "catalogs",
  title: "E-catalogue",
  singular: "Catalogue",
  description: "Downloadable PDF brochures (up to 100 MB each).",
  feature: "catalogs",
  searchable: true,
  reorderable: true,
  categoryFilter: true,
  bulkDelete: true,
  bulkStatus: true,
  filters: [activeFilter],
  defaults: { isActive: true, sortOrder: 0 },
  fields: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "coverImage", label: "Cover image", type: "image", required: true },
    { name: "categoryId", label: "Category", type: "catalog-category" },
    { name: "coverAlt", label: "Cover alt text", type: "text", half: true },
    {
      name: "redirectUrl",
      label: "External link (optional)",
      type: "text",
      half: true,
    },
    {
      name: "pdfFile",
      label: "PDF file",
      type: "file",
      required: true,
      sizeField: "fileSizeKb",
    },
    { name: "fileSizeKb", label: "File size (KB)", type: "number", half: true },
    sortOrder,
    isActive,
  ],
  columns: [
    {
      key: "coverImage",
      label: "Cover image",
      render: (r) => <Thumb src={r.coverImage} alt={typeof r.coverAlt === "string" ? r.coverAlt : undefined} />,
    },
    {
      key: "title",
      label: "Title",
      render: (r) => <span className="font-medium">{text(r, "title")}</span>,
    },
    {
      key: "pdfFile",
      label: "PDF",
      render: (r) => typeof r.pdfFile === "string" && r.pdfFile ? (
        <a
          href={mediaSrc(r.pdfFile)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex whitespace-nowrap rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          aria-label={`View PDF for ${text(r, "title")} (opens in new tab)`}
        >
          View PDF
        </a>
      ) : "—",
    },
    { key: "mainCategory", label: "Category", render: (r) => r.mainCategory ? String(r.mainCategory) : "—" },
    { key: "subcategory", label: "Subcategory", render: (r) => r.subcategory ? String(r.subcategory) : "—" },
    { key: "downloadCount", label: "Downloads", render: (r) => Number(r.downloadCount ?? 0).toLocaleString() },
    {
      key: "fileSizeKb",
      label: "Size",
      render: (r) =>
        r.fileSizeKb ? `${(Number(r.fileSizeKb) / 1024).toFixed(1)} MB` : "—",
    },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

export const galleryAlbums: ResourceDef = {
  route: "gallery/albums",
  api: "gallery-albums",
  title: "Gallery albums",
  singular: "Album",
  description: "Group gallery images into albums.",
  feature: "gallery",
  searchable: true,
  reorderable: true,
  filters: [activeFilter],
  defaults: { isActive: true, sortOrder: 0 },
  fields: [
    { name: "name", label: "Name", type: "text", required: true, half: true },
    slugField,
    { name: "description", label: "Description", type: "textarea" },
    { name: "coverImage", label: "Cover image", type: "image" },
    sortOrder,
    isActive,
  ],
  columns: [
    {
      key: "coverImage",
      label: "",
      render: (r) => <Thumb src={r.coverImage} />,
    },
    {
      key: "name",
      label: "Album",
      render: (r) => <span className="font-medium">{text(r, "name")}</span>,
    },
    {
      key: "images",
      label: "Images",
      render: (r) =>
        String((r._count as { images?: number } | undefined)?.images ?? 0),
    },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

export const galleryImages: ResourceDef = {
  route: "gallery",
  api: "gallery-images",
  title: "Image gallery",
  singular: "Image",
  description: "Photos shown in the website gallery. Albums are optional.",
  feature: "gallery",
  searchable: true,
  reorderable: true,
  filters: [albumFilter, activeFilter],
  defaults: { isActive: true, sortOrder: 0, albumId: null },
  fields: [
    { name: "imageUrl", label: "Image", type: "image", required: true },
    { name: "alt", label: "Alt text", type: "text", half: true },
    { name: "caption", label: "Caption", type: "text", half: true },
    {
      name: "albumId",
      label: "Album",
      type: "relation",
      half: true,
      relation: { path: "gallery-albums", labelKey: "name" },
    },
    sortOrder,
    isActive,
  ],
  columns: [
    { key: "imageUrl", label: "", render: (r) => <Thumb src={r.imageUrl} /> },
    { key: "caption", label: "Caption", render: (r) => text(r, "caption") },
    {
      key: "albumId",
      label: "Album",
      render: (r) => (
        <RelationName path="gallery-albums" labelKey="name" id={r.albumId} />
      ),
    },
    { key: "alt", label: "Alt text", render: (r) => text(r, "alt") },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

export const testimonials: ResourceDef = {
  route: "testimonials",
  api: "testimonials",
  title: "Testimonials",
  singular: "Testimonial",
  description: "Customer quotes shown on the website.",
  feature: "testimonials",
  searchable: true,
  filters: [statusFilter],
  defaults: { status: "DRAFT" },
  fields: [
    {
      name: "author",
      label: "Author",
      type: "text",
      required: true,
      half: true,
    },
    { name: "company", label: "Company", type: "text", half: true },
    { name: "quote", label: "Quote", type: "textarea", required: true },
    { name: "rating", label: "Rating (1-5)", type: "number", half: true },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      half: true,
      options: STATUS_OPTIONS,
    },
  ],
  columns: [
    {
      key: "author",
      label: "Author",
      render: (r) => <span className="font-medium">{text(r, "author")}</span>,
    },
    { key: "company", label: "Company", render: (r) => text(r, "company") },
    {
      key: "rating",
      label: "Rating",
      render: (r) => (r.rating ? "★".repeat(Number(r.rating)) : "—"),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
  ],
};

export const blogCategories: ResourceDef = {
  route: "blog-categories",
  api: "blog-categories",
  title: "Blog categories",
  singular: "Category",
  description: "Group blog posts into categories.",
  feature: "blog_categories",
  searchable: true,
  reorderable: true,
  filters: [activeFilter],
  defaults: { isActive: true, sortOrder: 0 },
  fields: [
    { name: "name", label: "Name", type: "text", required: true, half: true },
    slugField,
    { name: "description", label: "Description", type: "textarea" },
    sortOrder,
    isActive,
  ],
  columns: [
    {
      key: "name",
      label: "Name",
      render: (r) => <span className="font-medium">{text(r, "name")}</span>,
    },
    {
      key: "slug",
      label: "Slug",
      render: (r) => <span className="text-slate-500">{text(r, "slug")}</span>,
    },
    {
      key: "posts",
      label: "Posts",
      render: (r) =>
        String((r._count as { posts?: number } | undefined)?.posts ?? 0),
    },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

const CONTACT_TYPES = [
  { value: "HEAD_OFFICE", label: "Head office" },
  { value: "BRANCH", label: "Branch" },
  { value: "SALES", label: "Sales" },
  { value: "SUPPORT", label: "Support" },
];

export const contactLocations: ResourceDef = {
  route: "contact-locations",
  api: "contact-locations",
  title: "Contact details",
  singular: "Location",
  description:
    "Your offices and support desks. Only one location of each type is allowed.",
  feature: "contact_details",
  defaults: { showMap: false, phones: [], emails: [], whatsapps: [] },
  fields: [
    {
      name: "type",
      label: "Type",
      type: "select",
      required: true,
      options: CONTACT_TYPES,
      half: true,
    },
    {
      name: "phones",
      label: "Phone numbers (with country code)",
      type: "list",
      placeholder: "+91 98765 43210",
    },
    {
      name: "whatsapps",
      label: "WhatsApp numbers (with country code)",
      type: "list",
      placeholder: "+91 98765 43210",
    },
    {
      name: "emails",
      label: "Email addresses",
      type: "list",
      placeholder: "sales@example.com",
    },
    { name: "address", label: "Address", type: "textarea" },
    { name: "mapUrl", label: "Google Maps embed URL", type: "text" },
    { name: "showMap", label: "Show the map on the website", type: "switch" },
  ],
  columns: [
    {
      key: "type",
      label: "Type",
      render: (r) => (
        <span className="font-medium">
          {CONTACT_TYPES.find((t) => t.value === r.type)?.label ??
            text(r, "type")}
        </span>
      ),
    },
    { key: "phones", label: "Phones", render: (r) => joinList(r, "phones") },
    { key: "emails", label: "Emails", render: (r) => joinList(r, "emails") },
  ],
};

export const seoPages: ResourceDef = {
  route: "seo",
  api: "seo/pages",
  title: "Meta data (SEO)",
  singular: "Page meta",
  description:
    "Search-engine title, description and structured data for each page.",
  feature: "seo",
  searchable: true,
  defaults: {},
  fields: [
    {
      name: "page",
      label: "Page identifier",
      type: "text",
      required: true,
      half: true,
      createOnly: true,
      help: "e.g. home, about, contact, products, blogs. Use a CMS page URL for custom pages.",
    },
    { name: "title", label: "Meta title", type: "text", half: true },
    {
      name: "keywords",
      label: "Meta keywords (comma separated)",
      type: "textarea",
    },
    { name: "description", label: "Meta description", type: "textarea" },
    { name: "ogImage", label: "Social share image", type: "image" },
    {
      name: "pageSchema",
      label: "Page schema (JSON-LD)",
      type: "json",
      placeholder: '{ "@context": "https://schema.org", ... }',
    },
    {
      name: "breadcrumbSchema",
      label: "Breadcrumb schema (JSON-LD)",
      type: "json",
    },
  ],
  columns: [
    {
      key: "page",
      label: "Page",
      render: (r) => <span className="font-medium">{text(r, "page")}</span>,
    },
    { key: "title", label: "Meta title", render: (r) => text(r, "title") },
    {
      key: "description",
      label: "Description",
      render: (r) => (
        <span className="line-clamp-1 max-w-md text-slate-500">
          {text(r, "description")}
        </span>
      ),
    },
  ],
};

export const redirects: ResourceDef = {
  route: "redirects",
  api: "redirects",
  title: "Redirects",
  singular: "Redirect",
  description:
    "Send visitors from an old address to a new page. Use after changing a page URL or moving a site.",
  feature: "redirects",
  searchable: true,
  filters: [activeFilter],
  defaults: { permanent: true, isActive: true },
  fields: [
    {
      name: "fromPath",
      label: "Old address",
      type: "text",
      required: true,
      half: true,
      placeholder: "/old-page",
      help: "Starts with /. No domain, no ? or #.",
    },
    {
      name: "toPath",
      label: "New address",
      type: "text",
      required: true,
      half: true,
      placeholder: "/new-page or https://…",
    },
    {
      name: "permanent",
      label: "Permanent (301)",
      type: "switch",
      help: "Keep on for moved pages; search engines transfer the ranking. Turn off for a temporary (302) redirect.",
    },
    isActive,
  ],
  columns: [
    {
      key: "fromPath",
      label: "Old address",
      render: (r) => <span className="font-medium">{text(r, "fromPath")}</span>,
    },
    { key: "toPath", label: "New address", render: (r) => text(r, "toPath") },
    {
      key: "permanent",
      label: "Type",
      render: (r) => (r.permanent ? "301 permanent" : "302 temporary"),
    },
    {
      key: "isActive",
      label: "Status",
      render: (r) => <ActiveDot active={r.isActive} />,
    },
  ],
};

const PUBLISH_OPTIONS = [
  { value: "DRAFT", label: "Draft (hidden)" },
  { value: "SCHEDULED", label: "Scheduled (goes live at the date below)" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];
const publishFilter: FilterDef = {
  name: "status",
  label: "All statuses",
  options: [
    { value: "DRAFT", label: "Draft" },
    { value: "SCHEDULED", label: "Scheduled" },
    { value: "PUBLISHED", label: "Published" },
    { value: "ARCHIVED", label: "Archived" },
  ],
};
const dateCell = (value: unknown) =>
  value ? new Date(String(value)).toLocaleDateString() : "—";

/** Fields shared by blog posts and news items (same editor, same SEO and scheduling rules). */
const articleFields = (extra: FieldDef[] = []): FieldDef[] => [
  { name: "title", label: "Title", type: "text", required: true, half: true },
  {
    name: "slug",
    label: "URL slug",
    type: "text",
    half: true,
    help: "Leave blank to generate it. Changing it later keeps the old URL working (301 redirect).",
  },
  ...extra,
  { name: "excerpt", label: "Excerpt (short summary)", type: "textarea" },
  { name: "content", label: "Content", type: "richtext", required: true },
  { name: "coverMedia", label: "Featured image", type: "image" },
  {
    name: "featuredAlt",
    label: "Featured image alt text",
    type: "text",
    half: true,
  },
  { name: "authorName", label: "Author", type: "text", half: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    half: true,
    options: PUBLISH_OPTIONS,
  },
  {
    name: "publishedAt",
    label: "Publish date & time",
    type: "datetime",
    half: true,
    help: "Required for scheduled items; defaults to now when publishing.",
  },
  { name: "seoTitle", label: "SEO title", type: "text", half: true },
  {
    name: "metaKeywords",
    label: "SEO keywords (comma separated)",
    type: "text",
    half: true,
  },
  { name: "seoDesc", label: "SEO description", type: "textarea" },
  { name: "ogImage", label: "Social share image", type: "image" },
  {
    name: "noindex",
    label: "Hide from search engines (noindex)",
    type: "switch",
  },
];

export const blogPosts: ResourceDef = {
  route: "blog",
  api: "blog",
  title: "Blog",
  singular: "Post",
  description:
    "Articles with SEO fields, scheduling and a generated table of contents.",
  feature: "blog",
  searchable: true,
  filters: [publishFilter],
  defaults: { status: "DRAFT", noindex: false, categoryIds: [] },
  toForm: (row) => ({
    categoryIds: ((row.categories as { id: string }[] | undefined) ?? []).map(
      (c) => c.id,
    ),
  }),
  fields: articleFields([
    {
      name: "categoryIds",
      label: "Categories",
      type: "multirelation",
      feature: "blog_categories",
      relation: { path: "blog-categories", labelKey: "name" },
    },
  ]),
  columns: [
    {
      key: "coverMedia",
      label: "",
      render: (r) => <Thumb src={r.coverMedia} />,
    },
    {
      key: "title",
      label: "Title",
      render: (r) => <span className="font-medium">{text(r, "title")}</span>,
    },
    {
      key: "categories",
      label: "Categories",
      render: (r) =>
        ((r.categories as { name: string }[] | undefined) ?? [])
          .map((c) => c.name)
          .join(", ") || "—",
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "publishedAt",
      label: "Date",
      render: (r) => dateCell(r.publishedAt),
    },
  ],
};

export const newsEvents: ResourceDef = {
  route: "news",
  api: "news",
  title: "News & events",
  singular: "News item",
  description: "Announcements and upcoming events.",
  feature: "news_events",
  searchable: true,
  filters: [
    publishFilter,
    {
      name: "type",
      label: "News and events",
      options: [
        { value: "NEWS", label: "News" },
        { value: "EVENT", label: "Events" },
      ],
    },
  ],
  defaults: { type: "NEWS", status: "DRAFT", noindex: false },
  fields: articleFields([
    {
      name: "type",
      label: "Type",
      type: "select",
      required: true,
      half: true,
      options: [
        { value: "NEWS", label: "News" },
        { value: "EVENT", label: "Event" },
      ],
    },
    { name: "location", label: "Event location", type: "text", half: true },
    {
      name: "eventStartsAt",
      label: "Event starts",
      type: "datetime",
      half: true,
    },
    { name: "eventEndsAt", label: "Event ends", type: "datetime", half: true },
  ]),
  columns: [
    {
      key: "coverMedia",
      label: "",
      render: (r) => <Thumb src={r.coverMedia} />,
    },
    {
      key: "title",
      label: "Title",
      render: (r) => <span className="font-medium">{text(r, "title")}</span>,
    },
    {
      key: "type",
      label: "Type",
      render: (r) => String(r.type ?? "").toLowerCase(),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "publishedAt",
      label: "Date",
      render: (r) => dateCell(r.publishedAt),
    },
  ],
};

export const RESOURCE_DEFS: ResourceDef[] = [
  blogPosts,
  newsEvents,
  services,
  sliders,
  catalogs,
  galleryImages,
  galleryAlbums,
  testimonials,
  blogCategories,
  contactLocations,
  seoPages,
  redirects,
];
