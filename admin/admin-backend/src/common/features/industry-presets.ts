import type { FeatureKey } from "./feature-defs";

/**
 * Reusable module presets per client industry category.
 *
 * The base admin panel stays the same for every site; a category preset only
 * switches the modules a typical project of that category needs ON by default
 * when the setup wizard creates the database. Everything can still be changed
 * later in Admin -> Modules.
 *
 * Future categories are added here (and documented under docs/categories/).
 */
export const INDUSTRY_CATEGORY_PRESETS = {
  ceramic_tiles: {
    label: "Ceramic / Tiles",
    features: {
      products: true,
      categories: true,
      attributes: true,
      variants: true,
      catalogs: true,
    },
    docs: "docs/categories/ceramic-tiles.md",
  },
} as const satisfies Record<
  string,
  { label: string; features: Partial<Record<FeatureKey, boolean>>; docs: string }
>;

export type IndustryCategoryKey = keyof typeof INDUSTRY_CATEGORY_PRESETS;

/** Feature overrides a project category wants switched on. Unknown/other categories get {}. */
export function categoryFeaturePreset(category?: string): Partial<Record<FeatureKey, boolean>> {
  if (!category) return {};
  const preset = INDUSTRY_CATEGORY_PRESETS[category as IndustryCategoryKey];
  return preset ? { ...preset.features } : {};
}
