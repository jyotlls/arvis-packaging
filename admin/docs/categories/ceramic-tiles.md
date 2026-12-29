# Ceramic / Tiles industry — reusable admin features

Category preset: `ceramic_tiles` (`admin-backend/src/common/features/industry-presets.ts`)
enables **Products, Categories, Attributes, Variants and E-catalogue** modules by default.

All of the features below are general for ceramic/tile businesses and are
available to any future ceramic client without re-development.

## 1. Category tree = Collections → Sizes

- Main categories are **collections**; sub-categories are **sizes** (optional third level).
- Public URL convention: `/<collection-slug>/<size-slug>`.
- Main category fields: Thickness, Pcs/Box, Coverage Area (auto adds `m²` when a plain number is entered),
  Show in website footer, image + alt, description, sort order, active status.
- Rich-text tabs on **main categories only**:
  - **Technical Specification** (`technicalSpecification`)
  - **Packing Details** (`packingDetails`)
  (API rejects these on sub-categories; public API returns them only for main categories.)
- Category list: filter by main category / search name+slug / filter level (Main/Sub/Sub-sub),
  collapsible tree, product counts, inline specifications preview, image preview modal.
- Category SEO fields: meta title, meta keywords, meta description.
- API: `admin-backend/src/modules/products/categories.service.ts`, `products.schemas.ts`
- Web: `admin-web/src/features/catalogue/categories-page.tsx`
- Migration: `prisma/migrations/20261209040000_category_technical_specification`,
  `20261209050000_category_packing_details`

## 2. Product slugs unique per size (not globally)

- A design name may repeat across collections/sizes (e.g. `IMPALA` as slab and tile).
- `Product.slug` is no longer globally unique; uniqueness is enforced in
  `ProductsService.save()` within the product's assigned category scope.
- Slug generation in batch image upload also scopes taken slugs to the chosen size path.
- Migration: `20261208010000_product_slug_unique_per_size`.

## 3. Product image workflow (drag & drop / batch)

- **Products → New product** opens the image-first form (`ProductImagesForm`):
  choose category path (Main → Sub → Sub-sub) and attributes, then drag-and-drop up to
  200 main images; each image creates a separate product in that category.
- **Edit → Edit Main Images** reopens the same form for an existing product:
  rename/slug, category path, attributes, preview image, main images (replace/remove),
  gallery images (drop zone, up to 30, alt text).
- Main images support a drag/drop upload zone, preview thumbnails, replace and remove.
- Preview image is separate from main/cover image; cover is the first main image.
- Existing full product editor keeps video embed/file URL and PDF catalogue fields.
- Backend: `POST /admin/products/from-images`, `mainImages`, `previewImage`.
- Web: `product-images-form.tsx`, `product-main-images.tsx`,
  `product-image-drop-zone.tsx`, `product-editor-page.tsx`.

## 4. Product list & bulk management

- Product list shows image, preview image, name, categories, attribute summary, status,
  related image count; filters by category path and attribute values.
- Page sizes 50–1000 (custom too); numbered pagination.
- Bulk actions (ADMIN): activate/deactivate/delete selected, or **Select all N** filtered products
  (`{ all: true }` / `ids`), with image cleanup.
- Backend: `PUT /admin/products/bulk-status`, `POST /admin/products/bulk-delete`,
  product list limit raised to 1000.
- Web: `admin-web/src/features/catalogue/products-page.tsx`.

## 5. Attributes → Series & Colours managed pages

- Attributes have Active/Inactive status; inactive attributes are hidden from product form/ filters.
- Attribute values can be managed on dedicated pages:
  - `/attribute-values/:slug` (legacy slugs `/series` and `/color`).
  - Search, select, bulk activate/deactivate/delete, preview image per value,
    colour swatch (`colorHex`) for colour attributes, sort order.
- Product attribute fields are multi-select checkboxes (one product may hold several values
  of the same attribute, e.g. a design in Carving and Glossy series).
- Backend: existing `/admin/attributes/managed/:slug` endpoints + bulk endpoints.
- Web: `series-page.tsx`, `attributes-page.tsx`, `product-attribute-fields.tsx`.

## 6. E-catalogue (PDF brochures by category)

- Catalogues can be assigned to a category (`catalog-category` field) and filtered by
  main/sub category; category filter includes descendant categories.
- List shows cover, title, PDF "View PDF" link, main category, subcategory, downloads count, size, status.
- Bulk delete/status actions enabled for catalogues.
- Web: `resource-list-page.tsx`, `field-input.tsx` (`CatalogCategorySelect`), `definitions.tsx`.

## 7. Shared ceramic-friendly building blocks (core)

- **Rich text editor**: H1–H6, tables, code blocks, horizontal rule, link dialog with
  title/id/CSS class/target/rel and CTA button class presets, image width/height/align/alt options,
  HTML source mode, preserved `class` attributes on blocks/spans.
- **XSS-safe HTML**: API sanitizer (`common/zod.ts` `cleanHtml`) allows tables/classes/styles used by the editor.
- **Settings tabs**: Google Maps directions + embed URL, Website tags, Sitemaps visibility,
  Homepage lightbox (images + YouTube), multiple inquiry emails + SMS notifications.
- **Menus**: edit header and footer together; shared URLs update in both.
- **Auth**: email OTP two-factor sign-in, trusted browser/IP window, forgot/reset password,
  change password, per-user 2FA toggle (super admin only), password change revokes sessions.
- **Media**: untracked files view, larger page sizes, upload-new in picker with alt text,
  SVG support, retry on temporary gateway outage, product upload folder.
- **Inquiries**: delivery status/details for email & SMS, auto-refresh pending delivery,
  select + bulk delete.
- **Users**: Active + Two-factor switches.

## 8. Client-specific items intentionally left out of the base

These belong to the Megan Surfaces client project only and are **not** in this base theme:

- Brand/domain text and page list specific to Megan (e.g. fixed SEO page keys
  `why-megan`, `megansurfaces.com` placeholders, Lookbook/Certificates naming hints).
- `seed-megan-*.mjs` scripts and JSON content (`megan-*.json`) in `megan-admin/admin-backend/prisma`.
- The client's Next.js website (`website/`), its theme/layout/components and content.
- Client deployment files (`deploy.sh`, `upgrade.sh`, vhost config, `.deploy`, `.run`, client `.env` files).

If a future ceramic client wants a predefined SEO page dropdown, customise
`admin-web/src/features/resources/definitions.tsx` per site instead of hardcoding a client's pages here.
