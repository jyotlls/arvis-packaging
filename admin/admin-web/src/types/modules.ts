/** Mirrors FEATURE_DEFS in the backend (src/common/features/feature-defs.ts). */
export type FeatureKey =
  | "pages"
  | "menus"
  | "sliders"
  | "gallery"
  | "services"
  | "testimonials"
  | "blog"
  | "blog_categories"
  | "news_events"
  | "catalogs"
  | "products"
  | "categories"
  | "attributes"
  | "variants"
  | "inquiries"
  | "seo"
  | "redirects"
  | "contact_details"
  | "access_log";

export interface FeatureDef {
  key: FeatureKey;
  label: string;
  group: string;
  description: string;
  default: boolean;
  requires?: FeatureKey[];
}

export type FeatureFlags = Record<FeatureKey, boolean>;

export interface FeaturesOverview {
  definitions: FeatureDef[];
  /** What was switched on or off, ignoring dependencies. */
  raw: FeatureFlags;
  /** What is really available (a module needs everything it depends on). */
  effective: FeatureFlags;
}
