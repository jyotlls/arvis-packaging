-- A category slug no longer has to be unique across the whole table: the website URL is /{main-category}/{size}, so the
-- same size slug may be used under different main categories. Uniqueness inside one main category is enforced by the
-- categories service; this index additionally protects siblings that share a parent.

-- DropIndex
DROP INDEX `product_categories_slug_key` ON `product_categories`;

-- CreateIndex
CREATE INDEX `product_categories_slug_idx` ON `product_categories`(`slug`);

-- CreateIndex
CREATE UNIQUE INDEX `product_categories_parentId_slug_key` ON `product_categories`(`parentId`, `slug`);
