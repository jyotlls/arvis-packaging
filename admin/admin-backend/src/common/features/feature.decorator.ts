import { SetMetadata } from "@nestjs/common";
import type { FeatureKey } from "./feature-defs";

export const FEATURE_KEY = "feature";

/** Hides a controller (404) when its module is switched off for this site. */
export const Feature = (key: FeatureKey) => SetMetadata(FEATURE_KEY, key);
