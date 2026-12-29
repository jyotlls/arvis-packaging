import {
  BarChart3,
  BookOpen,
  Boxes,
  FileText,
  FolderTree,
  Image,
  FolderOpen,
  ImagePlay,
  Inbox,
  LayoutDashboard,
  ListTree,
  MessageSquareQuote,
  Route,
  Newspaper,
  Phone,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  SwatchBook,
  ToggleRight,
  Users,
  Wrench,
  Tags,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types/api";
import type { FeatureKey } from "@/types/modules";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Hidden when this module is switched off for the site. Omit for always-on core areas. */
  feature?: FeatureKey;
  roles?: Role[];
  /** Sub-links shown indented under the item (e.g. inquiry types). */
  children?: { to: string; label: string }[];
  badge?: "inquiries";
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export function attributeValuesPath(slug: string) {
  return slug === "series" || slug === "color" ? `/${slug}` : `/attribute-values/${encodeURIComponent(slug)}`;
}

/** Grouped like the reference admin panel; each group disappears when all its items are hidden. */
export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Leads",
    items: [
      {
        to: "/inquiries",
        label: "All inquiries",
        icon: Inbox,
        feature: "inquiries",
        badge: "inquiries",
        children: [
          { to: "/inquiries?type=CONTACT", label: "Contact inquiries" },
          { to: "/inquiries?type=PRODUCT", label: "Product inquiries" },
        ],
      },
    ],
  },
  {
    label: "Content",
    items: [
      { to: "/pages", label: "Pages", icon: FileText, feature: "pages" },
      {
        to: "/menus",
        label: "Menus",
        icon: ListTree,
        feature: "menus",
        roles: ["ADMIN"],
      },
      {
        to: "/sliders",
        label: "Home sliders",
        icon: SlidersHorizontal,
        feature: "sliders",
      },
      {
        to: "/gallery",
        label: "Image gallery",
        icon: ImagePlay,
        feature: "gallery",
      },
      {
        to: "/gallery/albums",
        label: "Gallery albums",
        icon: FolderOpen,
        feature: "gallery",
      },
      { to: "/services", label: "Services", icon: Wrench, feature: "services" },
      {
        to: "/testimonials",
        label: "Testimonials",
        icon: MessageSquareQuote,
        feature: "testimonials",
      },
      { to: "/blog", label: "Blog", icon: BookOpen, feature: "blog" },
      {
        to: "/blog-categories",
        label: "Blog categories",
        icon: Tags,
        feature: "blog_categories",
      },
      {
        to: "/news",
        label: "News & events",
        icon: Newspaper,
        feature: "news_events",
      },
      {
        to: "/catalogs",
        label: "E-catalogue",
        icon: ScrollText,
        feature: "catalogs",
      },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { to: "/products", label: "Products", icon: Boxes, feature: "products" },
      {
        to: "/categories",
        label: "Categories",
        icon: FolderTree,
        feature: "categories",
      },
      {
        to: "/attributes",
        label: "Attributes",
        icon: SwatchBook,
        feature: "attributes",
      },
    ],
  },
  {
    label: "Site",
    items: [
      { to: "/seo", label: "Meta data (SEO)", icon: Search, feature: "seo" },
      {
        to: "/redirects",
        label: "Redirects",
        icon: Route,
        feature: "redirects",
      },
      {
        to: "/contact-locations",
        label: "Contact details",
        icon: Phone,
        feature: "contact_details",
      },
    ],
  },
  {
    label: "System",
    items: [
      { to: "/media", label: "Media library", icon: Image },
      { to: "/users", label: "Users", icon: Users, roles: ["ADMIN"] },
      { to: "/settings", label: "Site settings", icon: Settings },
      {
        to: "/modules",
        label: "Modules",
        icon: ToggleRight,
        roles: ["SUPER_ADMIN"],
      },
      {
        to: "/access-log",
        label: "Access log",
        icon: BarChart3,
        feature: "access_log",
        roles: ["ADMIN"],
      },
    ],
  },
];

export interface Crumb {
  label: string;
  to?: string;
}

const pathOf = (to: string) => to.split("?")[0];

/**
 * Dashboard / <group> / <screen> [/ <leaf>] for a sidebar screen, found by its path (e.g. "/services").
 * Screens not in the sidebar (gallery albums) fall back to the first path segment's group.
 */
export function breadcrumbTrail(
  path: string,
  screenLabel: string,
  leaf?: string,
): Crumb[] {
  const wanted = "/" + path.replace(/^\//, "");
  const first = "/" + wanted.split("/")[1];
  let group: string | undefined;
  let item: NavItem | undefined;
  for (const g of NAV) {
    const hit = g.items.find((i) => pathOf(i.to) === wanted);
    if (hit) [group, item] = [g.label, hit];
  }
  if (!group)
    group = NAV.find((g) => g.items.some((i) => pathOf(i.to) === first))?.label;
  const trail: Crumb[] = [{ label: "Dashboard", to: "/" }];
  if (group && group !== "Overview") trail.push({ label: group });
  // The screen itself is a link only when a leaf follows it.
  trail.push({
    label: item?.label ?? screenLabel,
    to: leaf ? wanted : undefined,
  });
  if (leaf) trail.push({ label: leaf });
  return trail;
}

export interface CreateAction {
  label: string;
  to: string;
  keywords: string;
  feature?: FeatureKey;
  roles?: Role[];
}

/** "Create ..." entries for the command palette; every route exists in App.tsx. */
export const CREATE_ACTIONS: CreateAction[] = [
  {
    label: "Add redirect",
    to: "/redirects/new",
    keywords: "new add redirect 301 old url moved",
    feature: "redirects",
  },
  {
    label: "Create page",
    to: "/pages/new",
    keywords: "new add page",
    feature: "pages",
  },
  {
    label: "Create blog post",
    to: "/blog/new",
    keywords: "new add post article blog",
    feature: "blog",
  },
  {
    label: "Create service",
    to: "/services/new",
    keywords: "new add service",
    feature: "services",
  },
  {
    label: "Create product",
    to: "/products/new",
    keywords: "new add product catalogue",
    feature: "products",
  },
  {
    label: "Create attribute",
    to: "/attributes/new",
    keywords: "new add attribute specification",
    feature: "attributes",
  },
  {
    label: "Create news item",
    to: "/news/new",
    keywords: "new add news event",
    feature: "news_events",
  },
  {
    label: "Create testimonial",
    to: "/testimonials/new",
    keywords: "new add testimonial review quote",
    feature: "testimonials",
  },
  {
    label: "Create home slider",
    to: "/sliders/new",
    keywords: "new add slider banner hero",
    feature: "sliders",
  },
  {
    label: "Add gallery image",
    to: "/gallery/new",
    keywords: "new add gallery image photo",
    feature: "gallery",
  },
  {
    label: "Create gallery album",
    to: "/gallery/albums/new",
    keywords: "new add gallery album",
    feature: "gallery",
  },
  {
    label: "Create blog category",
    to: "/blog-categories/new",
    keywords: "new add blog category",
    feature: "blog_categories",
  },
  {
    label: "Add e-catalogue",
    to: "/catalogs/new",
    keywords: "new add catalogue catalog pdf",
    feature: "catalogs",
  },
  {
    label: "Add contact location",
    to: "/contact-locations/new",
    keywords: "new add contact location address",
    feature: "contact_details",
  },
  {
    label: "Add SEO meta data",
    to: "/seo/new",
    keywords: "new add seo meta data",
    feature: "seo",
  },
];
