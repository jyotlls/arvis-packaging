-- products.slug is no longer globally unique.
--
-- A design name may legitimately repeat across collections: IMPALA is both a
-- large-format slab and a 600x1200 porcelain tile. The public URL is
-- /<collection>/<size>/<design> and ProductsService.publicGet() already scopes its
-- lookup to the size, so uniqueness only has to hold per size -- which
-- ProductsService.save() now enforces in application code.
--
-- The global constraint is what forced uniqueSlug() to mint "impala-2",
-- "colarado-white-3" and the other numeric suffixes in the public URLs.
--
-- Idempotent: safe to re-run, and safe if a partial earlier attempt already
-- dropped the unique index.
DROP INDEX IF EXISTS `products_slug_key` ON `products`;
CREATE INDEX IF NOT EXISTS `products_slug_idx` ON `products`(`slug`);
