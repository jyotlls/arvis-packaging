# Reusable feature categories

This base admin panel is shared by every client site. Features are grouped so
development is done once and reused per industry category:

| Category | What belongs here | Where it lives |
| --- | --- | --- |
| **Core (all sites)** | Admin panel capabilities useful for any website (auth, media, settings, menus, rich text, resources, inquiries, SEO, modules). | `admin-backend/src/common`, `admin-backend/src/modules`, `admin-web/src/components`, `admin-web/src/features` |
| **Ceramic / Tiles** | Industry features for tile/ceramic/slab businesses: Collections → Sizes category tree, Technical Specification & Packing Details, per-size product slugs, multi-image product batches, Series & Colour attribute values, catalogue category/download tracking. | [`ceramic-tiles.md`](./ceramic-tiles.md) |
| **Client-specific** | Data, branding, page lists and UI that belong to one client only. These stay in the client repository and are **not** copied into the base. | Client project only |

## Category presets

When the setup wizard runs with category `ceramic_tiles`, the API applies the
ceramic module preset from `admin-backend/src/common/features/industry-presets.ts`
(products, categories, attributes, variants, catalogues ON by default).
Everything can still be changed later in **Modules**.

To add a new category (e.g. interior, clinic, education):

1. Add its preset to `INDUSTRY_CATEGORY_PRESETS` (if it needs non-default modules).
2. Add `docs/categories/<category>.md` listing its reusable features and file map.
3. Keep client-only content out of the base.

## Adding features back from a client project

1. Compare the client project with this base and list the new reusable changes.
2. Separate **reusable** features from **client-specific** data/branding/UI.
3. Port backend schema/migration, validation, service and controllers first; then the
   admin-web screens/components.
4. If the feature is industry-specific, add it to the matching
   `docs/categories/<category>.md` (and preset if it affects modules).
5. Build both apps (`npm run build` in `admin-backend` and `admin-web`) before sharing.
