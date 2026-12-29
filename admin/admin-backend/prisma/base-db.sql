-- Base database for the admin platform. MySQL 8.x / MariaDB 10.2.7+, utf8mb4. Generated from the local admin_db.
-- 1) Create an EMPTY database (collation utf8mb4_unicode_ci)  2) select it  3) import this file.
-- Contains the schema and content (pages, menus, settings, products, posts, users). No logs, sessions or inquiries.
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;
-- MySQL 8.0.13+ required: JSON columns use expression defaults, which Prisma cannot generate.
-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN', 'EDITOR') NOT NULL DEFAULT 'EDITOR',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `userAgent` TEXT NULL,
    `ip` VARCHAR(191) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `refresh_tokens_tokenHash_key`(`tokenHash`),
    INDEX `refresh_tokens_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(500) NOT NULL,
    `filename` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `alt` TEXT NULL,
    `uploadedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `media_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `testimonials` (
    `id` VARCHAR(191) NOT NULL,
    `author` VARCHAR(191) NOT NULL,
    `company` VARCHAR(191) NULL,
    `quote` TEXT NOT NULL,
    `rating` INTEGER NULL,
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `settings` (
    `key` VARCHAR(191) NOT NULL,
    `value` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pages` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `isHome` BOOLEAN NOT NULL DEFAULT false,
    `blocks` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `seoTitle` VARCHAR(191) NULL,
    `seoDesc` TEXT NULL,
    `ogImage` TEXT NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pages_slug_key`(`slug`),
    INDEX `pages_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `menus` (
    `id` VARCHAR(191) NOT NULL,
    `location` ENUM('HEADER', 'FOOTER') NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `menus_location_key`(`location`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `menu_items` (
    `id` VARCHAR(191) NOT NULL,
    `menuId` VARCHAR(191) NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `label` VARCHAR(191) NOT NULL,
    `type` ENUM('PAGE', 'URL', 'GROUP') NOT NULL DEFAULT 'PAGE',
    `pageId` VARCHAR(191) NULL,
    `url` TEXT NULL,
    `openInNewTab` BOOLEAN NOT NULL DEFAULT false,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `menu_items_menuId_parentId_sortOrder_idx`(`menuId`, `parentId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `summary` TEXT NULL,
    `content` LONGTEXT NULL,
    `icon` VARCHAR(191) NULL,
    `coverMedia` TEXT NULL,
    `gallery` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `seoTitle` VARCHAR(191) NULL,
    `seoDesc` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `services_slug_key`(`slug`),
    INDEX `services_status_sortOrder_idx`(`status`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `posts` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `excerpt` TEXT NULL,
    `content` LONGTEXT NOT NULL,
    `coverMedia` TEXT NULL,
    `featuredAlt` TEXT NULL,
    `ogImage` TEXT NULL,
    `authorName` VARCHAR(191) NULL,
    `tableOfContent` JSON NULL,
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `publishedAt` DATETIME(3) NULL,
    `seoTitle` VARCHAR(191) NULL,
    `seoDesc` TEXT NULL,
    `metaKeywords` TEXT NULL,
    `noindex` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `posts_slug_key`(`slug`),
    INDEX `posts_status_publishedAt_idx`(`status`, `publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inquiries` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('CONTACT', 'PRODUCT') NOT NULL DEFAULT 'CONTACT',
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `countryCode` VARCHAR(191) NOT NULL DEFAULT '+91',
    `phone` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `productId` VARCHAR(191) NULL,
    `sourcePage` TEXT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` TEXT NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED', 'SPAM') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `inquiries_isRead_createdAt_idx`(`isRead`, `createdAt`),
    INDEX `inquiries_type_status_idx`(`type`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entity` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `method` VARCHAR(191) NULL,
    `path` TEXT NULL,
    `statusCode` INTEGER NULL,
    `ip` VARCHAR(191) NULL,
    `userAgent` TEXT NULL,
    `meta` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entity_entityId_idx`(`entity`, `entityId`),
    INDEX `audit_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sliders` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL,
    `description` LONGTEXT NULL,
    `imageUrl` TEXT NOT NULL,
    `imageAlt` TEXT NULL,
    `redirectUrl` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `sliders_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catalogs` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `coverImage` TEXT NOT NULL,
    `coverAlt` TEXT NULL,
    `pdfFile` TEXT NOT NULL,
    `fileSizeKb` INTEGER NULL,
    `redirectUrl` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `catalogs_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `gallery_albums` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` LONGTEXT NULL,
    `coverImage` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `gallery_albums_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `gallery_images` (
    `id` VARCHAR(191) NOT NULL,
    `albumId` VARCHAR(191) NULL,
    `imageUrl` TEXT NOT NULL,
    `alt` TEXT NULL,
    `caption` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `gallery_images_albumId_sortOrder_idx`(`albumId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `public_contacts` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('HEAD_OFFICE', 'BRANCH', 'SALES', 'SUPPORT') NOT NULL,
    `phones` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `emails` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `whatsapps` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `mapUrl` TEXT NULL,
    `showMap` BOOLEAN NOT NULL DEFAULT false,
    `address` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `public_contacts_type_key`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `page_metas` (
    `id` VARCHAR(191) NOT NULL,
    `page` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL,
    `keywords` TEXT NULL,
    `description` LONGTEXT NULL,
    `pageSchema` LONGTEXT NULL,
    `breadcrumbSchema` LONGTEXT NULL,
    `ogImage` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `page_metas_page_key`(`page`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blog_categories` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` LONGTEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `blog_categories_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blog_redirects` (
    `id` VARCHAR(191) NOT NULL,
    `oldSlug` VARCHAR(191) NOT NULL,
    `postId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `blog_redirects_oldSlug_key`(`oldSlug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `news_events` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('NEWS', 'EVENT') NOT NULL DEFAULT 'NEWS',
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `excerpt` TEXT NULL,
    `content` LONGTEXT NOT NULL,
    `coverMedia` TEXT NULL,
    `featuredAlt` TEXT NULL,
    `ogImage` TEXT NULL,
    `authorName` VARCHAR(191) NULL,
    `tableOfContent` JSON NULL,
    `eventStartsAt` DATETIME(3) NULL,
    `eventEndsAt` DATETIME(3) NULL,
    `location` VARCHAR(191) NULL,
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `publishedAt` DATETIME(3) NULL,
    `seoTitle` VARCHAR(191) NULL,
    `seoDesc` TEXT NULL,
    `metaKeywords` TEXT NULL,
    `noindex` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `news_events_slug_key`(`slug`),
    INDEX `news_events_status_publishedAt_idx`(`status`, `publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_categories` (
    `id` VARCHAR(191) NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `path` VARCHAR(700) NOT NULL DEFAULT '',
    `image` TEXT NULL,
    `imageAlt` TEXT NULL,
    `description` LONGTEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `product_categories_slug_key`(`slug`),
    INDEX `product_categories_parentId_idx`(`parentId`),
    INDEX `product_categories_path_idx`(`path`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attributes` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `type` ENUM('SELECT', 'TEXT', 'NUMBER', 'COLOR_SWATCH', 'BOOLEAN') NOT NULL DEFAULT 'SELECT',
    `unit` VARCHAR(191) NULL,
    `isFilterable` BOOLEAN NOT NULL DEFAULT false,
    `isVariantOption` BOOLEAN NOT NULL DEFAULT false,
    `isRequired` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `attributes_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attribute_values` (
    `id` VARCHAR(191) NOT NULL,
    `attributeId` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `colorHex` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `attribute_values_attributeId_value_key`(`attributeId`, `value`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `shortDescription` TEXT NULL,
    `description` LONGTEXT NULL,
    `coverImage` TEXT NOT NULL,
    `coverAlt` TEXT NULL,
    `galleryImages` JSON NOT NULL DEFAULT (JSON_ARRAY()),
    `videoType` ENUM('NONE', 'EMBED_URL', 'DIRECT_UPLOAD') NOT NULL DEFAULT 'NONE',
    `videoSource` TEXT NULL,
    `pdfCatalogue` TEXT NULL,
    `hasVariants` BOOLEAN NOT NULL DEFAULT false,
    `metaTitle` VARCHAR(191) NULL,
    `metaKeywords` TEXT NULL,
    `metaDescription` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `products_slug_key`(`slug`),
    INDEX `products_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_attribute_values` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `attributeId` VARCHAR(191) NOT NULL,
    `attributeValueId` VARCHAR(191) NULL,
    `customValue` VARCHAR(191) NULL,

    INDEX `product_attribute_values_attributeId_attributeValueId_idx`(`attributeId`, `attributeValueId`),
    UNIQUE INDEX `product_attribute_values_productId_attributeId_attributeValu_key`(`productId`, `attributeId`, `attributeValueId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_variants` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `sku` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL,
    `price` DECIMAL(10, 2) NULL,
    `image` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `product_variants_productId_sku_key`(`productId`, `sku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_variant_values` (
    `variantId` VARCHAR(191) NOT NULL,
    `attributeValueId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`variantId`, `attributeValueId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `redirects` (
    `id` VARCHAR(191) NOT NULL,
    `fromPath` VARCHAR(500) NOT NULL,
    `toPath` VARCHAR(500) NOT NULL,
    `permanent` BOOLEAN NOT NULL DEFAULT true,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `redirects_fromPath_key`(`fromPath`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_BlogCategoryToPost` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_BlogCategoryToPost_AB_unique`(`A`, `B`),
    INDEX `_BlogCategoryToPost_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_ProductToProductCategory` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_ProductToProductCategory_AB_unique`(`A`, `B`),
    INDEX `_ProductToProductCategory_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `menu_items` ADD CONSTRAINT `menu_items_menuId_fkey` FOREIGN KEY (`menuId`) REFERENCES `menus`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `menu_items` ADD CONSTRAINT `menu_items_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `menu_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `menu_items` ADD CONSTRAINT `menu_items_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `pages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `gallery_images` ADD CONSTRAINT `gallery_images_albumId_fkey` FOREIGN KEY (`albumId`) REFERENCES `gallery_albums`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blog_redirects` ADD CONSTRAINT `blog_redirects_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_categories` ADD CONSTRAINT `product_categories_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `product_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attribute_values` ADD CONSTRAINT `attribute_values_attributeId_fkey` FOREIGN KEY (`attributeId`) REFERENCES `attributes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_attributeId_fkey` FOREIGN KEY (`attributeId`) REFERENCES `attributes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_attributeValueId_fkey` FOREIGN KEY (`attributeValueId`) REFERENCES `attribute_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_variants` ADD CONSTRAINT `product_variants_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_variant_values` ADD CONSTRAINT `product_variant_values_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_variant_values` ADD CONSTRAINT `product_variant_values_attributeValueId_fkey` FOREIGN KEY (`attributeValueId`) REFERENCES `attribute_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_BlogCategoryToPost` ADD CONSTRAINT `_BlogCategoryToPost_A_fkey` FOREIGN KEY (`A`) REFERENCES `blog_categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_BlogCategoryToPost` ADD CONSTRAINT `_BlogCategoryToPost_B_fkey` FOREIGN KEY (`B`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ProductToProductCategory` ADD CONSTRAINT `_ProductToProductCategory_A_fkey` FOREIGN KEY (`A`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ProductToProductCategory` ADD CONSTRAINT `_ProductToProductCategory_B_fkey` FOREIGN KEY (`B`) REFERENCES `product_categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;


-- Prisma migration bookkeeping so 'prisma migrate deploy' sees the schema as already applied
CREATE TABLE `_prisma_migrations` (
    `id` VARCHAR(36) NOT NULL,
    `checksum` VARCHAR(64) NOT NULL,
    `finished_at` DATETIME(3) NULL,
    `migration_name` VARCHAR(255) NOT NULL,
    `logs` TEXT NULL,
    `rolled_back_at` DATETIME(3) NULL,
    `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `applied_steps_count` INTEGER UNSIGNED NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES ('9d25741a-254c-4eac-b615-6d43f3557ae0', 'f8e684a868e2d47096f69d5ee580d4ddd153393e50d4d570a442486e4fcb4d4c', '2026-11-03 05:54:49.114', '20261101000000_init', NULL, NULL, '2026-11-03 05:54:47.635', 1);

-- attributes (3)
INSERT INTO `attributes` (`id`, `name`, `slug`, `type`, `unit`, `isFilterable`, `isVariantOption`, `isRequired`, `sortOrder`, `createdAt`, `updatedAt`) VALUES
('285cbd42-23df-4408-a6c9-e46cada1d0c1', 'Size', 'size', 'SELECT', NULL, 1, 1, 0, 0, '2026-10-09 11:00:59.641', '2026-10-09 11:00:59.641'),
('9b8c850f-5629-470f-bc0f-f01ead05eec9', 'License', 'license', 'SELECT', NULL, 1, 0, 0, 2, '2026-10-09 11:00:59.663', '2026-10-09 11:00:59.663'),
('cb9e4b3d-1774-4ed0-bb52-8b281ba8b223', 'Color', 'color', 'COLOR_SWATCH', NULL, 1, 1, 0, 1, '2026-10-09 11:00:59.655', '2026-10-09 11:00:59.655');

-- attribute_values (6)
INSERT INTO `attribute_values` (`id`, `attributeId`, `value`, `colorHex`, `sortOrder`, `createdAt`, `updatedAt`) VALUES
('2523130f-b65b-400e-90ad-cd4695745419', 'cb9e4b3d-1774-4ed0-bb52-8b281ba8b223', 'Black', '#111111', 0, '2026-10-09 11:00:59.655', '2026-10-09 11:00:59.655'),
('70f11456-d825-4ef7-82e3-93815f995965', '285cbd42-23df-4408-a6c9-e46cada1d0c1', 'Large', NULL, 1, '2026-10-09 11:00:59.641', '2026-10-09 11:00:59.641'),
('96ed0ce8-6d59-4fd8-9a42-7133468930dd', '285cbd42-23df-4408-a6c9-e46cada1d0c1', 'Small', NULL, 0, '2026-10-09 11:00:59.641', '2026-10-09 11:00:59.641'),
('9fc39329-60a0-4d05-b1cd-7e2a84edd943', '9b8c850f-5629-470f-bc0f-f01ead05eec9', 'Single site', NULL, 0, '2026-10-09 11:00:59.663', '2026-10-09 11:00:59.663'),
('a00970b6-0724-485b-aae5-2ac36e06d2ac', '9b8c850f-5629-470f-bc0f-f01ead05eec9', 'Unlimited', NULL, 0, '2026-10-09 11:00:59.663', '2026-10-09 11:00:59.663'),
('ad4b3442-6521-406f-96e2-a1c1c7c63713', 'cb9e4b3d-1774-4ed0-bb52-8b281ba8b223', 'White', '#FFFFFF', 1, '2026-10-09 11:00:59.655', '2026-10-09 11:00:59.655');

-- blog_categories (2)
INSERT INTO `blog_categories` (`id`, `name`, `slug`, `description`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
('0ddb423f-c776-4ba6-80a1-53f885e8fe52', 'Guides', 'guides', NULL, 0, 1, '2026-10-09 11:00:59.548', '2026-10-13 09:14:42.639'),
('c5106aec-c94c-41fe-8d73-1a811e031802', 'News', 'news', NULL, 1, 1, '2026-10-09 11:00:59.544', '2026-10-13 09:14:42.655');

-- gallery_albums (1)
INSERT INTO `gallery_albums` (`id`, `name`, `slug`, `description`, `coverImage`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
('0fdc5bce-c93d-4803-b1f0-05aca7ed755c', 'Office', 'office', 'Our workspace', NULL, 0, 1, '2026-10-09 11:00:59.510', '2026-10-09 11:00:59.510');

-- media (6)
INSERT INTO `media` (`id`, `key`, `filename`, `mimeType`, `size`, `alt`, `uploadedBy`, `createdAt`) VALUES
('1b06c89f-a0c5-494b-a0ad-65fa44a4fc8a', 'uploads/2026/3cabbb78-4f2a-4ed5-979c-91d4d6866aae.jpg', 'only_icon.jpg', 'image/jpeg', 93868, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-13 13:31:59.837'),
('61e97a25-51a0-4561-9e40-0d886ad075b7', 'uploads/2026/90d42e22-0117-48cc-a63a-74362d0a9e45.jpg', 'successful-business-partners-having-meeting-discussing-new-business-project-ideas-office.jpg', 'image/jpeg', 8295438, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-15 07:58:13.482'),
('9b15d3d3-27a4-4aa9-8443-b3d2fe9bd298', 'uploads/2026/3b913423-6303-43db-b805-b18f56a3c0bc.webp', '69d56f58cc468aeec524cb55.webp', 'image/webp', 54350, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-13 12:45:37.599'),
('a34a740e-dcc7-4ea5-b940-7b5360f41be6', 'uploads/2026/4d1c999e-1f7c-415e-a396-be1dc1674e6f.png', 'ChatGPT Image Sep 21, 2026, 11_14_50 AM.png', 'image/png', 1646593, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-13 12:31:34.621'),
('c60c399f-ed88-48cd-a587-1e0d0ec5e7f8', 'uploads/2026/79157500-3aca-4b62-bfd1-a5c9eae55ff4.jpg', 'three-developers-collaborating-code-dark-office-night.jpg', 'image/jpeg', 5188941, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-13 13:21:08.830'),
('d0642190-0f5f-44ff-b32d-16fb7eaca24e', 'uploads/2026/1e3c93dd-9fad-4d93-af36-00a7837dbb46.png', 'logo (1).png', 'image/png', 37815, NULL, '845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', '2026-10-13 13:33:07.669');

-- menus (2)
INSERT INTO `menus` (`id`, `location`, `name`, `updatedAt`) VALUES
('23a0c5ef-5f22-4b05-a115-4cce0bc190ea', 'FOOTER', 'Footer menu', '2026-10-09 10:32:15.544'),
('6439ed4c-a826-4a14-abf0-1305e9c1f94b', 'HEADER', 'Header menu', '2026-10-09 10:32:15.515');

-- menu_items (22)
INSERT INTO `menu_items` (`id`, `menuId`, `parentId`, `label`, `type`, `pageId`, `url`, `openInNewTab`, `isVisible`, `sortOrder`) VALUES
('11413d2b-299e-4b56-9efe-aaf305753364', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Industries We Serve', 'PAGE', '62005bc5-28bc-41b4-b227-de6cdb2f059f', NULL, 0, 1, 4),
('19995c14-1c18-4611-9b92-59b87f8f9d39', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'Industries We Serve', 'PAGE', '62005bc5-28bc-41b4-b227-de6cdb2f059f', NULL, 0, 1, 2),
('1bd60e3a-d634-4530-bc70-e7dec6d88df0', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Products', 'PAGE', '33fcb4ac-5f02-4729-a032-e46e7cde8bae', NULL, 0, 1, 3),
('1c3ee07f-a47e-4a8f-b189-238ea280dbb4', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', '7d872b41-be5c-450f-9ebc-ae4387042880', 'Pharmaceutical Contract Manufacturing', 'PAGE', '97aae307-a212-42a6-9110-eb7d2763bddd', NULL, 0, 1, 0),
('2087aeb1-21d3-4705-84ad-9fe284d46514', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', '7d872b41-be5c-450f-9ebc-ae4387042880', 'API & Formulation Development', 'PAGE', '38055b3b-faae-41be-9d57-9fb239e1c7a5', NULL, 0, 1, 1),
('2f120840-ace2-4694-8c27-d72c5eafd1ec', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', 'ea8b3842-b792-4ef7-9f20-ae16aaeff74a', 'API & Formulation Development', 'PAGE', '38055b3b-faae-41be-9d57-9fb239e1c7a5', NULL, 0, 1, 1),
('385a3e34-9e22-4d89-bcc4-e7e78b2854eb', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', '7d872b41-be5c-450f-9ebc-ae4387042880', 'Quality & Compliance', 'PAGE', '200c171c-76aa-41f9-8e15-81db8605ec84', NULL, 0, 1, 3),
('42acc49e-9e78-4698-b730-3f0433f95992', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Home', 'PAGE', '2738d275-6f4f-4177-94fb-fb141fc0d14b', NULL, 0, 1, 0),
('490bf133-005f-4a85-a361-a96d68dda64c', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', 'ea8b3842-b792-4ef7-9f20-ae16aaeff74a', 'Manufacturing Capabilities', 'PAGE', '31ea81da-e5ed-4ddc-aaf0-ebfaaa5deba0', NULL, 0, 1, 2),
('4f6eb7d0-7b90-49f8-b218-cce83faf8ae7', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'Resources', 'PAGE', 'a40eb23c-cd0f-4117-9695-baa1f895893a', NULL, 0, 1, 3),
('510940b1-28be-4eb8-8742-4bad4c25391d', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Contact Us', 'PAGE', 'a8ad5c91-85e0-45b8-8487-db46383fae9b', NULL, 0, 1, 6),
('5fed6889-78f7-45b2-a6eb-159622864758', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', 'ea8b3842-b792-4ef7-9f20-ae16aaeff74a', 'Quality & Compliance', 'PAGE', '200c171c-76aa-41f9-8e15-81db8605ec84', NULL, 0, 1, 3),
('7d872b41-be5c-450f-9ebc-ae4387042880', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'CDMO Services', 'PAGE', 'd799b425-e994-472b-9c34-53463ffdbd66', NULL, 0, 1, 2),
('8797ec78-2647-4c22-9ae6-08f39f8d2805', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', 'ea8b3842-b792-4ef7-9f20-ae16aaeff74a', 'Pharmaceutical Contract Manufacturing', 'PAGE', '97aae307-a212-42a6-9110-eb7d2763bddd', NULL, 0, 1, 0),
('a07b9b8f-c8cc-4c6d-98b6-494e2c64c7fd', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Tilesview URL', 'URL', NULL, 'https://tilesview.ai/', 0, 1, 7),
('a69358e7-6aba-4e13-956c-31d5c0e0f2f4', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'CDMO Services', 'PAGE', 'd799b425-e994-472b-9c34-53463ffdbd66', NULL, 0, 1, 1),
('b198e381-91d0-40e0-b7d6-af50f40feca1', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'Contact Us', 'PAGE', 'a8ad5c91-85e0-45b8-8487-db46383fae9b', NULL, 0, 1, 4),
('c4f5b5a5-a438-4f6a-a7e0-02516ed07934', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', '7d872b41-be5c-450f-9ebc-ae4387042880', 'Manufacturing Capabilities', 'PAGE', '31ea81da-e5ed-4ddc-aaf0-ebfaaa5deba0', NULL, 0, 1, 2),
('ce747732-af90-4cd7-a611-978d59e834cd', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'Resources', 'PAGE', 'a40eb23c-cd0f-4117-9695-baa1f895893a', NULL, 0, 1, 5),
('d06463c0-b08f-44c9-a3a0-eb2ba0757dfe', '6439ed4c-a826-4a14-abf0-1305e9c1f94b', NULL, 'About Antique Healthcare', 'PAGE', 'fd38e38b-e847-4703-b94d-8683b838c97c', NULL, 0, 1, 1),
('d98caa7f-918a-4c49-b3d7-ec020b23dc2f', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'About Antique Healthcare', 'PAGE', 'fd38e38b-e847-4703-b94d-8683b838c97c', NULL, 0, 1, 0),
('ea8b3842-b792-4ef7-9f20-ae16aaeff74a', '23a0c5ef-5f22-4b05-a115-4cce0bc190ea', NULL, 'CDMO Services', 'GROUP', NULL, NULL, 0, 1, 5);

-- news_events (2)
INSERT INTO `news_events` (`id`, `type`, `slug`, `title`, `excerpt`, `content`, `coverMedia`, `featuredAlt`, `ogImage`, `authorName`, `tableOfContent`, `eventStartsAt`, `eventEndsAt`, `location`, `status`, `publishedAt`, `seoTitle`, `seoDesc`, `metaKeywords`, `noindex`, `createdAt`, `updatedAt`) VALUES
('3ce5e9b6-6485-43f8-9a87-25450cbf9a36', 'NEWS', 'we-launched-a-new-site', 'We launched a new site', 'Our new website is live.', '<h2>Hello</h2><p>Our new website is live.</p>', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'PUBLISHED', '2026-10-09 11:00:59.727', NULL, NULL, NULL, 0, '2026-10-09 11:00:59.729', '2026-10-09 11:00:59.729'),
('5b1e819b-4180-4c66-ba04-b2001690a0ff', 'EVENT', 'open-house-2027', 'Open house 2027', 'Join us at the studio.', '<p>Come and meet the team.</p>', NULL, NULL, NULL, NULL, NULL, '2026-11-08 11:00:59.727', NULL, 'Mumbai studio', 'PUBLISHED', '2026-10-09 11:00:59.727', NULL, NULL, NULL, 0, '2026-10-09 11:00:59.729', '2026-10-09 11:00:59.729');

-- pages (27)
INSERT INTO `pages` (`id`, `slug`, `title`, `status`, `isHome`, `blocks`, `seoTitle`, `seoDesc`, `ogImage`, `publishedAt`, `createdAt`, `updatedAt`) VALUES
('0970e7b0-d565-4acc-9188-83e259e6b7f8', 'services', 'Services', 'PUBLISHED', 0, '[{\"id\":\"s1\",\"data\":{\"align\":\"center\",\"heading\":\"Our services\"},\"type\":\"hero\"},{\"id\":\"s2\",\"data\":{\"items\":[{\"title\":\"Web Development\",\"linkUrl\":\"/services/web-development\"},{\"title\":\"Mobile Apps\",\"linkUrl\":\"/services/mobile-apps\"}]},\"type\":\"cards\"}]', 'Services', NULL, NULL, '2026-10-09 10:32:15.500', '2026-10-09 10:32:15.501', '2026-10-09 10:32:15.501'),
('200c171c-76aa-41f9-8e15-81db8605ec84', 'quality-compliance', 'Quality & Compliance', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"CDMO Services\",\"heading\":\"Quality & Compliance\",\"subheading\":\"Quality is non-negotiable: every batch is manufactured and tested to cGMP and WHO standards before it earns the Antique name.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"Manufacturing follows cGMP- and WHO-compliant practices across every production stage, including WHO-GMP approved products.\",\"title\":\"cGMP & WHO Alignment\"},{\"text\":\"Internationally recognized equipment qualification and change-control procedures govern the manufacturing lifecycle.\",\"title\":\"Change Control & Validation\"},{\"text\":\"DMF, CTD and other technical documents are developed and maintained to support customer regulatory submissions.\",\"title\":\"Regulatory Documentation\"},{\"text\":\"Dedicated analytical, microbiology and chemical laboratories test every batch before release.\",\"title\":\"Analytical Quality Control\"}],\"title\":\"Quality systems built into every batch.\",\"ctaUrl\":\"/quality\",\"footer\":\"<p><a href=\\\"/cdmo-services\\\" rel=\\\"noopener noreferrer\\\">Back to CDMO Services</a></p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Our systems\",\"ctaLabel\":\"View full quality & regulatory details\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Quality & Compliance', 'Quality systems, regulatory documentation and change control that govern manufacturing at Antique Healthcare, aligned to cGMP, WHO and ICH standards.', NULL, '2026-10-13 05:48:28.329', '2026-10-13 05:48:28.329', '2026-10-13 06:10:43.433'),
('260c3463-5ef1-4a24-aba5-b552f3e8c12c', 'esg', 'ESG', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"ESG\",\"heading\":\"Our ESG Goals\",\"subheading\":\"We strive to reach higher levels of excellence every day.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<h3>Environmental Stewardship</h3><p>Reducing our environmental footprint across operations.</p><ul><li>100% renewable power — 2033</li><li>Carbon neutrality in direct operations (Scope 1 &amp; 2 emissions) — 2033</li><li>12.5% reduction in indirect carbon emissions (Scope 3 emissions) — 2033</li><li>Become water positive — 2025</li></ul><h3>Access &amp; Affordability</h3><p>Making our products accessible and affordable to patients.</p><ul><li>Serve 1.5 billion patients — 2030</li><li>25% of new launches to be first-to-market — 2027</li><li>3 innovative solutions to improve standard of treatment, every year from — 2027</li></ul><h3>Equity, Diversity &amp; Inclusion</h3><p>Contributing to a fairer and more socially inclusive world.</p><ul><li>At least 35% women in senior leadership — 2030</li><li>Gender parity — 2035</li><li>At least 3% persons with disabilities (PwD) in our workforce — 2030</li><li>100% living wages for our on-premise extended workforce — 2025</li></ul><h3>Trust &amp; Governance</h3><p>Enhancing trust with our stakeholders.</p><ul><li>Meet the highest standards on compliance and ethics, backed by robust corporate governance — Ongoing</li><li>Progressively enhance ESG disclosures to reach top quartile — 2025</li><li>100% strategic suppliers compliant with our ESG framework — 2030</li></ul>\",\"tone\":\"light\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'ESG', NULL, NULL, '2026-10-13 05:48:28.269', '2026-10-13 05:48:28.270', '2026-10-13 06:10:43.281'),
('2738d275-6f4f-4177-94fb-fb141fc0d14b', 'home', 'Home', 'PUBLISHED', 1, '[{\"id\":\"home\",\"data\":{\"cta\":{\"title\":\"Have an API or contract manufacturing brief?\",\"eyebrow\":\"Let\'s talk\",\"buttonUrl\":\"/contact-us\",\"buttonLabel\":\"Start a conversation\"},\"esg\":{\"text\":\"Responsible manufacturing means full compliance on paper. We hold ourselves to environmental, social and governance standards that protect our people and the planet.\",\"title\":\"Committed to ESG excellence.\",\"eyebrow\":\"Responsibility\",\"linkUrl\":\"/esg\",\"pillars\":[\"Environmental Stewardship\",\"Access & Affordability\",\"Equity, Diversity & Inclusion\",\"Trust & Governance\"],\"linkLabel\":\"Read our ESG commitments\"},\"faq\":{\"items\":[{\"answer\":\"We manufacture a commercialized portfolio of active pharmaceutical ingredients and intermediates across anticonvulsant, antibiotic, iron-replacement and anti-Alzheimer\'s therapeutic areas. See our full product catalog for CAS numbers and specifications.\",\"question\":\"What products do you manufacture?\"},{\"answer\":\"Yes. Our plant became a GMP-certified facility, and specific products such as Nitrofurantoin have received WHO-GMP approval. Manufacturing across the site follows cGMP- and WHO-compliant practices.\",\"question\":\"Is your facility cGMP and WHO compliant?\"},{\"answer\":\"Yes. Our regulatory team develops DMFs, CTDs and other technical documents, and maintains dossiers to support customer regulatory submissions.\",\"question\":\"Do you provide DMF and CTD documentation?\"},{\"answer\":\"Our facility runs 27 reactors with a combined capacity of over 138 KL, plus dedicated hydrogenation autoclaves, and was recently upscaled to 72 KL of manufacturing capacity.\",\"question\":\"What is your current manufacturing capacity?\"},{\"answer\":\"Yes. We offer CMO services backed by technologically oriented infrastructure, taking a process from kilo-lab development through pilot and commercial-scale production.\",\"question\":\"Can you support contract manufacturing and scale-up?\"}],\"title\":\"Answers to your manufacturing questions.\",\"eyebrow\":\"FAQ\"},\"hero\":{\"text\":\"Integrated API manufacturing and pharmaceutical contract manufacturing for partners who demand rigorous processes, responsive support and dependable delivery.\",\"stats\":[{\"label\":\"R&D center founded\",\"value\":\"2011\"},{\"label\":\"Manufacturing capacity\",\"value\":\"72 KL\"},{\"label\":\"GMP aligned\",\"value\":\"WHO\"}],\"eyebrow\":\"API Manufacturing · India · Est. 2016\",\"imageAlt\":\"Precision laboratory equipment representing API manufacturing\",\"imageUrl\":\"http://localhost:9100/media/uploads/2026/90d42e22-0117-48cc-a63a-74362d0a9e45.jpg\",\"primaryUrl\":\"/core-competencies\",\"headingLine1\":\"Science at scale.\",\"primaryLabel\":\"Explore products\",\"secondaryUrl\":\"/contact-us\",\"secondaryLabel\":\"Partner with us\",\"headingHighlight\":\"Quality without compromise.\"},\"intro\":{\"title\":\"An integrated API manufacturing partner —\",\"eyebrow\":\"Adding to life care\",\"linkUrl\":\"/about-us\",\"imageAlt\":\"Antique Healthcare scientists reviewing R&D data in the laboratory\",\"imageUrl\":\"/images/about-rnd.jpg\",\"linkLabel\":\"Read our story\",\"badgeLabel\":\"Years of R&D\",\"badgeValue\":\"15+\",\"paragraphs\":[\"From setting up an R&amp;D center in 2011, our founder Jayantibhai Padsumbiya has helped Antique Healthcare grow into a vertically integrated API and bulk drugs manufacturing business with economies of scale.\",\"Our skilled team enables timely delivery of quality products at affordable prices, and we foster excellence through innovation supported by strong R&amp;D capabilities.\",\"Every batch moves through our own <a href=\\\"/core-competencies\\\" rel=\\\"noopener noreferrer\\\">active pharmaceutical ingredients</a> production line, supported by dedicated <a href=\\\"/infrastructure\\\" rel=\\\"noopener noreferrer\\\">API manufacturing infrastructure</a> and <a href=\\\"/quality\\\" rel=\\\"noopener noreferrer\\\">quality and regulatory support</a>, end to end.\"],\"titleMuted\":\"built on R&D, scale and an extremely skilled team.\"},\"inAction\":{\"items\":[{\"body\":\"Moving a validated lab process into pilot and commercial-scale production without losing yield or purity.\",\"title\":\"Kilo-to-Pilot Scale-Up\",\"imageUrl\":\"/images/infrastructure-plant.jpg\"},{\"body\":\"In-house R&D refines every process for scale-up and large-scale cGMP production.\",\"title\":\"Process Optimization for Niche APIs\",\"imageUrl\":\"/images/hero-manufacturing.jpg\"},{\"body\":\"R&D, quality and production teams working from the same batch record, from lab bench to plant floor.\",\"title\":\"Cross-Functional R&D Collaboration\",\"imageUrl\":\"/images/leadership-meeting.jpg\"}],\"title\":\"Capabilities in action.\",\"eyebrow\":\"Our work\"},\"products\":{\"text\":\"5 commercialized active pharmaceutical ingredients and 9 intermediates, across anticonvulsant, antibiotic, iron-replacement and anti-Alzheimer\'s therapeutic areas.\",\"items\":[{\"cas\":\"181289-15-6\",\"use\":\"Anticonvulsant\",\"product\":\"Gabapentin\"},{\"cas\":\"67-20-9\",\"use\":\"Antibiotic\",\"product\":\"Nitrofurantoin\"},{\"cas\":\"9007-72-1\",\"use\":\"Iron Replacement\",\"product\":\"Ferric Carboxymaltose\"},{\"cas\":\"129101-54-8\",\"use\":\"Anti-Alzheimer\'s\",\"product\":\"Rivastigmine Tartrate\"}],\"title\":\"A growing API portfolio.\",\"eyebrow\":\"Our products\",\"linkUrl\":\"/products\",\"linkLabel\":\"View full product catalog\"},\"highlights\":{\"items\":[\"Dedicated analytical, micro and chemical labs\",\"Internationally recognized equipment qualification & change control\",\"Kilo and pilot scale facilities for cGMP synthesis of niche API\",\"Fully segregated RM and finished API warehousing\",\"Integrated R&D center for seamless technology transfer\",\"DMF, CTD and regulatory documentation\",\"27 reactors with a combined capacity of over 138 KL, plus dedicated hydrogenation autoclaves\",\"HVAC-controlled manufacturing per ICH guidelines\"],\"title\":\"Built for stringent global standards.\",\"eyebrow\":\"Key highlights\"},\"leadership\":{\"title\":\"Committed and experienced management.\",\"people\":[{\"name\":\"Jayantibhai Padsumbiya\",\"role\":\"Founder\",\"initials\":\"JP\"},{\"name\":\"Sagar Kundariya\",\"role\":\"Chairman\",\"initials\":\"SK\"},{\"name\":\"Dr. Manish Shukla, PhD\",\"role\":\"Director, R&D\",\"initials\":\"MS\"}],\"eyebrow\":\"Leadership\",\"linkUrl\":\"/core-management-team\",\"linkLabel\":\"Meet the full leadership team\"},\"capabilities\":{\"items\":[{\"body\":\"Technologically oriented infrastructure and team offering CMO services to global pharmaceutical formulation partners.\",\"title\":\"Contract Manufacturing\"},{\"body\":\"Dossier maintenance and full documentation support, governed by our highest QA policies.\",\"title\":\"Regulatory Expertise\"},{\"body\":\"Every product manufactured in a state-of-the-art facility, compliant with cGMP and WHO standards.\",\"title\":\"Quality Certified\"},{\"body\":\"Creating and delivering tangible value is the first priority of our business and teams.\",\"title\":\"Customer Value\"},{\"body\":\"In-house R&D for process optimization, scale up and large-scale cGMP production.\",\"title\":\"Operational Efficiency\"},{\"body\":\"Our people — and the service they provide — are the measure of everything we ship.\",\"title\":\"Quality of People\"}],\"title\":\"Six disciplines, one operating standard.\",\"eyebrow\":\"Our capabilities\"},\"consultation\":{\"text\":\"Tell us about your requirement and our team will get back to you to discuss scope, scale and timelines.\",\"title\":\"Schedule a manufacturing consultation.\",\"eyebrow\":\"Get started\"}},\"type\":\"homePage\"}]', 'API Manufacturer India', 'India-based API manufacturing and pharmaceutical contract manufacturing, supported by integrated R&D, scalable facilities and regulatory documentation.', '', '2026-10-09 10:32:15.489', '2026-10-09 10:32:15.493', '2026-10-15 07:58:16.180'),
('31ea81da-e5ed-4ddc-aaf0-ebfaaa5deba0', 'manufacturing-capabilities', 'Manufacturing Capabilities', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"CDMO Services\",\"heading\":\"Pharmaceutical Manufacturing Capabilities at Antique Healthcare\",\"subheading\":\"A GMP certified pharma manufacturing facility in India, built on validated pharma production infrastructure and drug manufacturing capabilities that scale with our clients.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Antique Healthcare functions with strong pharmaceutical manufacturing facilities to cater to the strict demands of the international pharmaceutical sector. Our facilities, processes, and systems are developed to provide quality and scalability to pharmaceutical companies in the global market. Being a pharmaceutical manufacturing company in India, we have developed strong infrastructure and processes to ensure efficiency in our manufacturing operations.</p>\",\"tone\":\"light\",\"items\":[],\"title\":\"Advanced Pharmaceutical Manufacturing Infrastructure\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Overview\",\"imageAlt\":\"Antique Healthcare pharmaceutical manufacturing plant infrastructure\",\"imageUrl\":\"/images/infrastructure-plant.jpg\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"body\":\"<p>Our manufacturing process is carried out in a GMP-certified pharmaceutical manufacturing facility. This ensures that our activities are in compliance with Good Manufacturing Practices. Good Manufacturing Practices are the cornerstone of our manufacturing philosophy and ensure that our products are consistently manufactured and controlled according to quality standards.</p><p>Good Manufacturing Practices, as followed by Antique Healthcare, include:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Established standard operating procedures (SOPs)\"},{\"title\":\"Trained and qualified personnel\"},{\"title\":\"Controlled manufacturing environments\"},{\"title\":\"Validated processes and equipment\"},{\"title\":\"Comprehensive quality monitoring\"}],\"title\":\"GMP Certified Pharmaceutical Manufacturing Facility\",\"footer\":\"<p>These practices ensure that we are always audit-ready and in compliance with regulations.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"GMP compliance\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"body\":\"<p>Antique Healthcare\'s pharmaceutical manufacturing infrastructure is designed to support organized workflows, minimize risk, and maintain consistent product quality.</p><h3>Production Units</h3><p>Our production units are designed for efficient process flow and segregation wherever necessary. Each production unit operates in a defined set of manufacturing procedures to ensure consistency in batches and avoid cross-contamination.</p><p>The design of the production units concentrates on:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Material and personnel flow\"},{\"title\":\"Access control and safety provisions\"},{\"title\":\"Effective production planning\"},{\"title\":\"GMP layout requirements\"}],\"title\":\"Manufacturing Infrastructure Overview\",\"layout\":\"stacked\",\"display\":\"bullets\",\"eyebrow\":\"Infrastructure\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"body\":\"<h3>Controlled Manufacturing Environments</h3><p>Controlled environments are critical in pharmaceutical manufacturing. Antique Healthcare maintains defined environmental conditions such as temperature, humidity, and cleanliness to protect product quality throughout the manufacturing process.</p><p>These controls support:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Product stability and safety\"},{\"title\":\"Compliance with regulatory requirements\"},{\"title\":\"Reduction of contamination risks\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<h3>Equipment &amp; Manufacturing Technology</h3><p>Antique Healthcare utilizes validated manufacturing equipment and modern technology to ensure accuracy, efficiency, and repeatability. Equipment qualification and routine maintenance programs ensure consistent performance and compliance.</p><p>Our equipment strategy includes:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Equipment qualification and validation\"},{\"title\":\"Preventive maintenance programs\"},{\"title\":\"Calibration and performance monitoring\"},{\"title\":\"Process optimization through technology\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"body\":\"<p>Quality control is a critical part of our manufacturing capacity. Antique Healthcare has its own quality control laboratories to support in-process testing and finished product testing.</p><p>The quality control process includes:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Raw material testing\"},{\"title\":\"In-process testing\"},{\"title\":\"Finished product testing\"},{\"title\":\"Stability testing\"}],\"title\":\"Quality Control Laboratories\",\"footer\":\"<p>The above process ensures that the products meet the predetermined quality specifications.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Quality control\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b8\",\"data\":{\"body\":\"<p>Quality assurance (QA) oversees compliance, documentation accuracy, and continuous improvement across manufacturing operations. Our QA systems ensure that GMP guidelines are consistently followed and deviations are promptly addressed.</p><p>Key QA functions include:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"SOP management and documentation control\"},{\"title\":\"Deviation and change control\"},{\"title\":\"CAPA implementation\"},{\"title\":\"Audit preparation and support\"}],\"title\":\"Quality Assurance Systems\",\"ctaUrl\":\"/quality-compliance\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Quality assurance\",\"ctaLabel\":\"Detailed framework available on Quality & Compliance page\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b9\",\"data\":{\"body\":\"<p>Antique Healthcare maintains audit-ready systems across all manufacturing operations. Our compliance framework supports internal audits, client audits, and regulatory inspections.</p><p>Regulatory compliance activities include:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Documentation management\"},{\"title\":\"Audit preparedness programs\"},{\"title\":\"Corrective and preventive actions\"},{\"title\":\"Continuous compliance monitoring\"}],\"title\":\"Regulatory Compliance & Audit Readiness\",\"footer\":\"<p>Our proactive compliance approach reduces regulatory risk and ensures uninterrupted manufacturing operations.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Compliance\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b10\",\"data\":{\"body\":\"<p>Our production facilities are intended to facilitate scalable pharmaceutical manufacturing, enabling clients to scale their businesses without sacrificing quality or regulatory compliance.</p><p>The advantages of scalability include the following:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Flexible production scheduling\"},{\"title\":\"Effective scale-up procedures\"},{\"title\":\"Consistent batch production\"},{\"title\":\"Resource optimization\"}],\"title\":\"Scalable Pharmaceutical Manufacturing Capabilities\",\"footer\":\"<p>Scalability will benefit both new pharmaceutical firms and established brands with expanding product portfolios.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Scalability\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b11\",\"data\":{\"body\":\"<p>Antique Healthcare\'s manufacturing capabilities are fully integrated with our CDMO services and pharmaceutical contract manufacturing operations. This integration ensures seamless coordination between development, manufacturing, and quality functions.</p><p>Integrated operations provide:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Reduced technology transfer risks\"},{\"title\":\"Faster commercialization timelines\"},{\"title\":\"Consistent quality outcomes\"}],\"title\":\"Integration With CDMO & Contract Manufacturing Services\",\"ctaUrl\":\"/cdmo-services\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Integration\",\"ctaLabel\":\"Learn more on CDMO Services page\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b12\",\"data\":{\"body\":\"<p>Safety and sustainability are integral to our manufacturing operations. Antique Healthcare implements safety protocols and responsible manufacturing practices to protect personnel, products, and the environment.</p><p>Our operational excellence initiatives focus on:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Workplace safety\"},{\"title\":\"Efficient resource utilization\"},{\"title\":\"Waste minimization\"},{\"title\":\"Continuous process improvement\"}],\"title\":\"Safety, Sustainability & Operational Excellence\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Safety\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b13\",\"data\":{\"body\":\"<p>Antique Healthcare offers manufacturing capabilities that combine infrastructure strength with disciplined execution and quality-driven operations.</p><p>Why clients choose us:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"GMP-certified manufacturing facilities\"},{\"title\":\"Advanced equipment and controlled environments\"},{\"title\":\"Robust QC and QA systems\"},{\"title\":\"Scalable production capacity\"},{\"title\":\"Regulatory compliance focus\"}],\"title\":\"Why Choose Antique Healthcare for Manufacturing Capabilities\",\"footer\":\"<p>We work as a reliable manufacturing partner supporting long-term pharmaceutical growth.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Why us\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b14\",\"data\":{\"text\":\"If you are seeking a pharmaceutical manufacturing partner in India with proven infrastructure, regulatory compliance, and scalability, Antique Healthcare provides the manufacturing capabilities needed to support your business objectives.\\n\\nContact our team to discuss your pharmaceutical manufacturing requirements.\",\"heading\":\"Partner With a Capable Pharmaceutical Manufacturer\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Contact Us\"},\"type\":\"cta\"}]', 'Pharmaceutical Manufacturing Capabilities', 'Antique Healthcare operates a GMP certified pharma manufacturing facility in India, with pharma production infrastructure and drug manufacturing capabilities built for a scalable pharmaceutical manufacturing company.', NULL, '2026-10-13 05:48:28.304', '2026-10-13 05:48:28.305', '2026-10-13 06:10:43.398'),
('33fcb4ac-5f02-4729-a032-e46e7cde8bae', 'products', 'Products', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"Products\",\"heading\":\"Active Pharmaceutical Ingredients, Made with Intent\",\"subheading\":\"A commercialized portfolio of APIs and intermediates across anticonvulsant, anti-Alzheimer\'s, antibiotic and iron-replacement therapeutic areas.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"limit\":8,\"variant\":\"catalogue\"},\"type\":\"products\"},{\"id\":\"b3\",\"data\":{\"rows\":[[\"Trans-4-Amino Cyclohexanol (4-TACH)\",\"27489-62-9\",\"Ambroxol HCl\",\"Commercialized\"],[\"3-(4-Fluorophenyl)-3-oxo Propanenitrile\",\"4640-67-9\",\"Blonanserin\",\"Commercialized\"],[\"4-(4-Fluorophenyl)-5,6,7,8,9,10-hexahydrocycloocta[b]pyridin-2(1H)-one\",\"132812-72-7\",\"Blonanserin\",\"Commercialized\"],[\"2-Chloro-4-(4-fluorophenyl)-5,6,7,8,9,10-hexahydrocycloocta[b]pyridine\",\"132813-14-0\",\"Blonanserin\",\"Commercialized\"],[\"1-Aminohydantoin Hydrochloride\",\"2827-56-7\",\"Nitrofurantoin\",\"Commercialized\"],[\"6-Chloro-1,3-dimethylpyrimidine-2,4(1H,3H)-dione\",\"6972-27-6\",\"Urapidil\",\"Commercialized\"],[\"6-[(3-Chloropropyl)amino]-1,3-dimethylpyrimidine-2,4(1H,3H)-dione\",\"34654-81-4\",\"Urapidil\",\"Commercialized\"],[\"1-(3-Methoxyphenyl)Ethanamine\",\"129101-54-8\",\"Rivastigmine Tartrate\",\"Commercialized\"],[\"3-[(1S)-1-(Dimethylamino)ethyl]phenol HCl\",\"894079-56-2\",\"Rivastigmine Tartrate\",\"Commercialized\"]],\"tone\":\"muted\",\"title\":\"Pharmaceutical Intermediates\",\"columns\":[\"Intermediate\",\"CAS No.\",\"API\",\"Status\"],\"eyebrow\":\"Intermediates\"},\"type\":\"table\"},{\"id\":\"b4\",\"data\":{\"text\":\"Review our quality documentation process or reach out directly for technical packages.\",\"heading\":\"Need specifications or a DMF for one of these products?\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Request technical information\"},\"type\":\"cta\"}]', 'API Products & Bulk Drugs', 'Active pharmaceutical ingredients and intermediates manufactured by Antique Healthcare, with CAS numbers, therapeutic use, grade and DMF availability.', NULL, '2026-10-13 05:48:28.321', '2026-10-13 05:48:28.323', '2026-10-13 06:10:43.424'),
('38055b3b-faae-41be-9d57-9fb239e1c7a5', 'api-formulation-development', 'API & Formulation Development', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"CDMO Services\",\"heading\":\"API & Pharmaceutical Formulation Development Services\",\"subheading\":\"Pharma R&D services spanning active pharmaceutical ingredient manufacturing, formulation development, and drug development and scale-up, from an experienced API manufacturing company in India.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Antique Healthcare offers end-to-end API and formulation development services as part of our holistic CDMO offering. Our development expertise is structured to meet the needs of pharmaceutical companies at different stages of their product life cycle, whether it is development, scale-up, or commercial manufacturing.</p><p>At Antique Healthcare, we are committed to helping our clients convert their pharmaceutical ideas into regulatory-compliant and commercial-ready products.</p>\",\"tone\":\"light\",\"items\":[],\"title\":\"Integrated API & Formulation Development Services\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Overview\",\"imageAlt\":\"Antique Healthcare scientists reviewing API and formulation development data\",\"imageUrl\":\"/images/about-rnd.jpg\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"body\":\"<p>As an experienced API manufacturing company in India, Antique Healthcare supports the development and manufacturing of active pharmaceutical ingredients (APIs) that meet quality, safety, and regulatory standards.</p><p>Our API development process focuses on the following:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Robustness and reproducibility of the process\"},{\"title\":\"Quality consistency and purity\"},{\"title\":\"Scalability of the process for commercial manufacturing\"},{\"title\":\"Documentation of the process that meets regulatory standards\"}],\"title\":\"API Manufacturing & Development Capabilities\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"API development\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"body\":\"<h3>API Process Development</h3><p>We work on the development and optimization of API production processes to make them efficient and scalable. Our technical experts assess raw materials, process variables, and critical quality attributes to design efficient and scalable API processes.</p><p>Process development involves:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Reaction condition optimization\"},{\"title\":\"Yield and efficiency enhancement\"},{\"title\":\"Batch-to-batch consistency improvement\"},{\"title\":\"Manufacturing variability reduction\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"body\":\"<h3>API Process Optimization &amp; Scale-Up</h3><p>Antique Healthcare offers support in scale-up for APIs, which helps in a seamless transition from laboratory-scale or pilot-scale production to commercial production. Scale-up work is also planned in a manner that helps in maintaining product and process quality.</p><p>Our scale-up services include the following:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Risk assessment and mitigation\"},{\"title\":\"Process validation support\"},{\"title\":\"Equipment compatibility evaluation\"},{\"title\":\"Batch-to-batch consistency monitoring\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<p>Our pharmaceutical formulation development services are designed to create stable, effective, and manufacturable drug products. We focus on formulations that meet therapeutic requirements while being suitable for large-scale manufacturing.</p><p>Formulation development services include:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Formulation design and optimization\"},{\"title\":\"Excipient compatibility studies\"},{\"title\":\"Process validation and optimization\"},{\"title\":\"Technology transfer support\"}],\"title\":\"Pharmaceutical Formulation Development Services\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Formulation development\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"body\":\"<h3>Formulation Design &amp; Optimization</h3><p>Antique Healthcare works closely with clients to design pharmaceutical formulations that balance efficacy, stability, and manufacturability. We optimize formulation composition and processing parameters to ensure consistent product performance.</p>\",\"tone\":\"light\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b8\",\"data\":{\"body\":\"<h3>Stability Studies &amp; Shelf-Life Evaluation</h3><p>Stability testing is a critical component of formulation development. We conduct stability studies to evaluate product performance under defined storage conditions, supporting shelf-life determination and regulatory submissions.</p><p>Stability activities support:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Product safety and efficacy\"},{\"title\":\"Regulatory compliance\"},{\"title\":\"Commercial viability\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b9\",\"data\":{\"body\":\"<p>The R&amp;D and technical staff of Antique Healthcare contribute significantly to improvement and innovation. Our cross-functional teams work together in API development, formulation development, manufacturing, and quality departments.</p><p>Our R&amp;D areas of interest are:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Process optimization\"},{\"title\":\"Quality improvement\"},{\"title\":\"Cost-effectiveness improvement\"},{\"title\":\"Risk minimization in scale-up\"}],\"title\":\"R&D & Technical Expertise\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"R&D\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b10\",\"data\":{\"body\":\"<p>Regulatory documentation is essential for successful pharmaceutical development. Antique Healthcare provides technical and development documentation required to support regulatory filings, audits, and client reviews.</p><p>Documentation support includes:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Process development reports\"},{\"title\":\"Stability study documentation\"},{\"title\":\"Validation and scale-up records\"},{\"title\":\"Batch manufacturing records\"}],\"title\":\"Documentation & Regulatory Support\",\"ctaUrl\":\"/quality-compliance\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Regulatory support\",\"ctaLabel\":\"Compliance framework detailed on Quality & Compliance page\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b11\",\"data\":{\"body\":\"<p>Our API and formulation development services are fully integrated with our manufacturing capabilities and CDMO services, ensuring seamless transition from development to commercial production.</p><p>This integration provides:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Reduced technology transfer risk\"},{\"title\":\"Faster commercialization timelines\"},{\"title\":\"Consistent quality across development and manufacturing\"}],\"title\":\"Integration With Manufacturing & CDMO Services\",\"ctaUrl\":\"/cdmo-services\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Integration\",\"ctaLabel\":\"Learn more about CDMO Services\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b12\",\"data\":{\"body\":\"<p>Outsourcing development activities to an experienced partner like Antique Healthcare provides several advantages.</p><p>Key benefits include:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Access to technical expertise\"},{\"title\":\"Reduced development timelines\"},{\"title\":\"Regulatory-aligned processes\"},{\"title\":\"Scalability for future growth\"},{\"title\":\"Cost-efficient development model\"}],\"title\":\"Benefits of Outsourcing API & Formulation Development\",\"footer\":\"<p>Our development services adapt to evolving project requirements and market needs.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Advantages\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b13\",\"data\":{\"body\":\"<p>Our API and formulation development services support:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Pharmaceutical companies\"},{\"title\":\"Research-driven organizations\"},{\"title\":\"Export-oriented pharma brands\"},{\"title\":\"Healthcare product developers\"}],\"title\":\"Industries & Clients We Support\",\"footer\":\"<p>We tailor development strategies to meet specific regulatory and commercial goals.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Who we serve\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b14\",\"data\":{\"body\":\"<p>Antique Healthcare combines technical strength, regulatory discipline, and a partnership-driven approach.</p><p>Why clients choose us:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Integrated development and manufacturing support\"},{\"title\":\"GMP-aligned development processes\"},{\"title\":\"Experienced technical teams\"},{\"title\":\"Scalable manufacturing readiness\"},{\"title\":\"Transparent collaboration\"}],\"title\":\"Why Choose Antique Healthcare for API & Formulation Development\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Why us\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b15\",\"data\":{\"text\":\"If you are seeking a reliable partner for API and pharmaceutical formulation development, Antique Healthcare offers the expertise, infrastructure, and compliance assurance required to support your product pipeline.\\n\\nContact our team to discuss your API and formulation development requirements.\",\"heading\":\"Partner With Antique Healthcare for Development Services\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Contact Us\"},\"type\":\"cta\"}]', 'API & Formulation Development Services', 'Antique Healthcare is an API manufacturing company in India offering active pharmaceutical ingredient manufacturing, pharmaceutical formulation development, pharma R&D services, and drug development and scale-up support.', NULL, '2026-10-13 05:48:28.124', '2026-10-13 05:48:28.126', '2026-10-13 06:10:43.108'),
('3eddbf06-73b9-4046-875d-69f520c50551', 'services/mobile-apps', 'Mobile Apps', 'PUBLISHED', 0, '[{\"id\":\"m1\",\"data\":{\"align\":\"left\",\"heading\":\"Mobile Apps\"},\"type\":\"hero\"},{\"id\":\"m2\",\"data\":{\"html\":\"<p>Cross-platform apps for iOS and Android.</p>\"},\"type\":\"richText\"}]', 'Mobile Apps', NULL, NULL, '2026-10-09 10:32:15.505', '2026-10-09 10:32:15.505', '2026-10-09 10:32:15.505'),
('62005bc5-28bc-41b4-b227-de6cdb2f059f', 'industries-we-serve', 'Industries We Serve', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"Industries We Serve\",\"heading\":\"Trusted across the pharmaceutical value chain.\",\"subheading\":\"From formulation partners to generics manufacturers, Antique Healthcare supplies APIs and contract manufacturing services across a range of industries.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"APIs and intermediates supplied to formulation partners producing finished-dose medicines.\",\"title\":\"Pharmaceutical Formulation\"},{\"text\":\"Cost-efficient, quality-consistent API supply for generic drug manufacturers competing at scale.\",\"title\":\"Generics Manufacturers\"},{\"text\":\"Contract manufacturing support for niche and specialty active pharmaceutical ingredients.\",\"title\":\"Biotech & Specialty Pharma\"},{\"text\":\"Process development and scale-up partnership for CROs progressing candidates toward commercial supply.\",\"title\":\"Contract Research Organizations\"}],\"title\":\"Industries that rely on Antique Healthcare.\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Who we work with\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Industries We Serve', 'Antique Healthcare supports pharmaceutical formulation, generics, biotech and specialty manufacturing partners worldwide.', NULL, '2026-10-13 05:48:28.276', '2026-10-13 05:48:28.277', '2026-10-13 06:10:43.349'),
('71a91861-ab2a-429d-a6cc-61f28ec19279', 'board-of-directors', 'Board of Directors', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"Board of Directors\",\"heading\":\"Board of Directors\",\"subheading\":\"The governance body responsible for our long-term direction, oversight, and integrity.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Board member profiles and governance details are coming soon.</p>\",\"tone\":\"light\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Board of Directors', NULL, NULL, '2026-10-13 05:48:28.135', '2026-10-13 05:48:28.136', '2026-10-13 06:10:43.133'),
('7e00f10c-900a-48e1-8388-ef9ba9ae415e', 'contact', 'Contact', 'PUBLISHED', 0, '[{\"id\":\"c1\",\"data\":{\"align\":\"center\",\"heading\":\"Contact us\"},\"type\":\"hero\"},{\"id\":\"c2\",\"data\":{\"html\":\"<p>Email <a href=\\\"mailto:hello@example.com\\\">hello@example.com</a></p>\"},\"type\":\"richText\"}]', 'Contact', NULL, NULL, '2026-10-09 10:32:15.507', '2026-10-09 10:32:15.507', '2026-10-09 10:32:15.507'),
('8dcaa50f-a722-48c5-be8a-8d3177c8463c', 'infrastructure', 'Infrastructure', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Infrastructure\",\"heading\":\"API Manufacturing Infrastructure, From Laboratory to Scale\",\"subheading\":\"A cGMP- and WHO-compliant manufacturing facility built for scale, from kilo lab to bulk production.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"Manufacturing takes place in a controlled environment maintained by an HVAC system, operated per ICH guidelines.\",\"title\":\"HVAC-Controlled Production\"},{\"text\":\"An extensive range of kilo and pilot-scale facilities supports cGMP synthesis of niche APIs, from first batches to scale-up.\",\"title\":\"Kilo Lab & Pilot-Scale Development\"},{\"text\":\"27 glass-lined and stainless-steel reactors with a combined capacity of over 138 KL, plus 3 dedicated hydrogenation autoclaves totaling 12 KL.\",\"title\":\"Reactors & High-Pressure Autoclaves\"},{\"text\":\"Our integrated R&D center enables maximum interaction between teams, ensuring seamless process technology transfer from laboratory to plant.\",\"title\":\"Integrated R&D & Technology Transfer\"},{\"text\":\"Dedicated analytical instrumentation, microbiology and chemical laboratories operate under internationally recognized equipment qualification and change-control procedures.\",\"title\":\"Analytical, Micro & Chemical Labs\"},{\"text\":\"Raw materials and finished API are stored in fully segregated warehousing, keeping incoming and outgoing material streams clearly separated.\",\"title\":\"Segregated Warehousing\"}],\"layout\":\"stacked\",\"display\":\"cards\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"rows\":[[\"Glass Lined Reactor\",\"7\",\"20.98 KL\"],[\"Stainless Steel Reactor\",\"20\",\"117.28 KL\"],[\"Autoclave (Hydrogenator)\",\"3\",\"12 KL\"],[\"Centrifuge with Bag Lifter\",\"5\",\"24\\\" / 36\\\" / 48\\\"\"],[\"Sparkler Filter\",\"4\",\"—\"],[\"Nautch Filter\",\"1\",\"2 KL\"],[\"Candle Filter\",\"1\",\"5 L\"],[\"Leaf Filter\",\"1\",\"25 L\"],[\"Dryer (FBD)\",\"3\",\"490 Kg\"],[\"ANFD\",\"3\",\"13 KL\"],[\"Blender\",\"2\",\"2 KL & 200 L\"],[\"Sifter\",\"2\",\"30\\\" and 48\\\"\"],[\"Multi Mill\",\"1\",\"500 kg/hr\"],[\"Tray Dryer\",\"1\",\"6 Tray\"]],\"tone\":\"muted\",\"title\":\"Reactors, Filtration & Drying Equipment\",\"columns\":[\"Equipment\",\"No(s)\",\"Total Capacity\"],\"eyebrow\":\"Manufacturing Capabilities\"},\"type\":\"table\"},{\"id\":\"b4\",\"data\":{\"tone\":\"muted\",\"items\":[{\"title\":\"Alkylation\"},{\"title\":\"Friedel-Crafts Acylation\"},{\"title\":\"Nitration\"},{\"title\":\"Halogenation\"},{\"title\":\"Hoffmann Reaction\"},{\"title\":\"Oxidation\"},{\"title\":\"Reduction\"},{\"title\":\"Condensation\"},{\"title\":\"Grignard Reaction\"},{\"title\":\"Catalytic Reduction / High-Pressure Reaction\"}],\"layout\":\"stacked\",\"display\":\"bullets\",\"eyebrow\":\"Reaction Capabilities\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"tone\":\"light\",\"items\":[{\"title\":\"Equipped to carry out numerous types of organic reactions, with process development up to 5 kg scale\"},{\"title\":\"Scientists holding Doctorate and Master\'s degrees in Chemistry\"},{\"title\":\"0.25 KL & 0.63 KL glass-lined and stainless-steel reactors with full utilities\"},{\"title\":\"Pilot plant controlled with an HVAC system\"},{\"title\":\"Autoclaves of 2 L and 25 L, plus glass assembly from 1 L to 100 L\"},{\"title\":\"Dedicated vacuum and recovery systems\"},{\"title\":\"24\\\" centrifuge and filtration, with a 24-tray VTD\"}],\"title\":\"From Lab Bench to Pilot Plant\",\"layout\":\"stacked\",\"display\":\"list\",\"eyebrow\":\"R&D & Technology Transfer\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<p>Our QC laboratory covers sample receipt, analysis and reporting, sampling procedures, equipment qualification, analytical method validation, impurity profiling, stability testing, reference and working standard management, calibration, and resolution of out-of-specification results.</p>\",\"tone\":\"muted\",\"items\":[],\"title\":\"Instrumentation per 21 CFR Part 11 & cGMP\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Quality Control Laboratory\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"rows\":[[\"HPLC\",\"02\"],[\"HSGC\",\"02\"],[\"Vacuum Oven\",\"01\"],[\"IR\",\"01\"],[\"UV Spectrophotometer\",\"01\"],[\"Polarimeter\",\"01\"],[\"K.F. Titrator\",\"01\"],[\"M.P. Apparatus\",\"01\"],[\"pH Meter\",\"02\"],[\"Conductivity Meter\",\"01\"],[\"Hot Air Oven & Vacuum Oven\",\"03\"],[\"Digital Balance (up to 5 digit)\",\"03\"],[\"BOD\",\"02\"],[\"Autoclave\",\"02\"],[\"Stability Chamber\",\"03\"]],\"tone\":\"muted\",\"columns\":[\"Instrument\",\"No(s)\"]},\"type\":\"table\"},{\"id\":\"b8\",\"data\":{\"rows\":[[\"HVAC / AHU\",\"6 Nos\"],[\"FAU\",\"11 Nos\"],[\"EAU\",\"9 Nos\"],[\"Steam Boiler\",\"3000 Kg/hr\"],[\"Chilling Plant\",\"120 TR\"],[\"Brine Plant\",\"2 Nos, 30 TR up to -30°C\"],[\"Water Injector Pump (incl. High Vacuum)\",\"6 Nos, 5 Kg/hr\"],[\"Cooling Tower\",\"4 Nos, 60–600 TR\"],[\"Purified Water Plant (HSED)\",\"1000 L/hr\"],[\"Scrubber\",\"Amine and Alkali\"],[\"DG Set\",\"625 KVA\"],[\"Air Compressor\",\"2 Nos\"]],\"tone\":\"light\",\"title\":\"Facility Utilities & Support Systems\",\"columns\":[\"Utility\",\"Capacity\"],\"eyebrow\":\"Utilities\"},\"type\":\"table\"},{\"id\":\"b9\",\"data\":{\"body\":\"<p>Every facility system above feeds directly into our regulatory documentation process, so DMFs, CTDs and other technical packages are backed by traceable, qualified equipment and change-control records.</p><p>See what this infrastructure produces in our <a href=\\\"/core-competencies\\\" rel=\\\"noopener noreferrer\\\">API portfolio</a>, or <a href=\\\"/contact-antique-healthcare\\\" rel=\\\"noopener noreferrer\\\">discuss scale-up or production</a> requirements with our team.</p>\",\"tone\":\"dark\",\"items\":[],\"title\":\"Built to support DMF and CTD documentation from day one\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Regulatory Documentation\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'API Manufacturing Facility India', 'Review Antique Healthcare\'s API manufacturing infrastructure, integrated R&D, analytical laboratories, pilot capacity and production equipment.', NULL, '2026-10-13 05:48:28.288', '2026-10-13 05:48:28.289', '2026-10-13 06:10:43.371'),
('95f770ee-49c3-4fea-a2f2-b134e3029d9c', 'services/web-development', 'Web Development', 'PUBLISHED', 0, '[{\"id\":\"w1\",\"data\":{\"align\":\"left\",\"heading\":\"Web Development\"},\"type\":\"hero\"},{\"id\":\"w2\",\"data\":{\"html\":\"<p>Modern, fast websites built with Next.js.</p>\"},\"type\":\"richText\"},{\"id\":\"w3\",\"data\":{\"items\":[{\"answer\":\"Most sites launch in 4 to 8 weeks.\",\"question\":\"How long does a site take?\"}],\"title\":\"FAQ\"},\"type\":\"faq\"}]', 'Web Development', NULL, NULL, '2026-10-09 10:32:15.502', '2026-10-09 10:32:15.503', '2026-10-09 10:32:15.503'),
('97aae307-a212-42a6-9110-eb7d2763bddd', 'pharmaceutical-contract-manufacturing', 'Pharmaceutical Contract Manufacturing', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"CDMO Services\",\"heading\":\"Pharmaceutical Contract Manufacturing Company in India\",\"subheading\":\"Reliable, compliant, and scalable third party pharmaceutical manufacturing for companies and healthcare brands that need a GMP pharmaceutical manufacturer they can grow with.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Antique Healthcare is a pharmaceutical contract manufacturing company in India providing reliable, compliant, and scalable third-party manufacturing solutions to pharmaceutical companies and healthcare brands. Our contract manufacturing services are designed to help clients optimize costs, reduce operational complexity, and ensure consistent product quality while meeting regulatory requirements.</p><p>By leveraging GMP-compliant infrastructure, experienced technical teams, and structured quality systems, Antique Healthcare enables pharmaceutical companies to focus on brand building, marketing, and distribution while we manage manufacturing and compliance.</p>\",\"tone\":\"light\",\"items\":[],\"title\":\"Reliable Pharmaceutical Contract Manufacturing Partner\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Overview\",\"imageAlt\":\"Antique Healthcare pharmaceutical contract manufacturing production line\",\"imageUrl\":\"/images/hero-manufacturing2.jpg\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"body\":\"<p>Pharma contract manufacturing is the process of subcontracting the manufacturing of pharmaceutical products to a dedicated manufacturer. This allows companies to sidestep high capital expenditure on manufacturing equipment while leveraging compliant infrastructure and expertise.</p><p>As a reliable pharma contract manufacturing company, Antique Healthcare handles:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Manufacturing and production\"},{\"title\":\"Quality and quality control\"},{\"title\":\"Documentation and regulatory affairs\"},{\"title\":\"Batch traceability\"}],\"title\":\"What Is Pharmaceutical Contract Manufacturing?\",\"footer\":\"<p>This process enables companies to enhance efficiency, speed up time-to-market, and minimize regulatory hurdles.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Understanding contract manufacturing\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"body\":\"<p>Antique Healthcare offers flexible and customized contract manufacturing services to meet diverse pharmaceutical business requirements.</p><h3>Third Party Pharmaceutical Manufacturing</h3><p>We offer third-party pharmaceutical manufacturing services to companies looking for reliable manufacturing without the need to own manufacturing facilities. Our products are manufactured based on client specifications while adhering to GMP guidelines.</p><p>Key Benefits:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Consistent Product Quality\"},{\"title\":\"Confidential Manufacturing Processes\"},{\"title\":\"Reliable Batch-to-Batch Consistency\"},{\"title\":\"Timely Production and Delivery\"}],\"title\":\"Our Pharmaceutical Contract Manufacturing Services\",\"layout\":\"stacked\",\"display\":\"bullets\",\"eyebrow\":\"Our services\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"body\":\"<h3>Custom Pharmaceutical Manufacturing</h3><p>Our customized pharmaceutical manufacturing services are designed according to specific formulation needs, dosage forms, and regulatory requirements. We work in close coordination with our clients to ensure technical correctness and commercial viability at every stage of the manufacturing process.</p>\",\"tone\":\"light\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<h3>Private Label Pharma Manufacturing</h3><p>Antique Healthcare supports private label pharmaceutical manufacturing for companies looking to launch or expand branded product portfolios. We ensure compliant manufacturing aligned with brand positioning and market requirements.</p>\",\"tone\":\"light\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"body\":\"<p>Our pharmaceutical contract manufacturing process is structured, transparent, and quality-driven to ensure reliable outcomes.</p>\",\"tone\":\"dark\",\"items\":[{\"text\":\"Understanding product specifications, regulatory requirements, and volume expectations.\",\"title\":\"Requirement Assessment\"},{\"text\":\"Production planning aligned with GMP standards and quality benchmarks.\",\"title\":\"Manufacturing Planning\"},{\"text\":\"Controlled production using validated equipment and trained personnel.\",\"title\":\"Manufacturing Execution\"},{\"text\":\"In-process checks, finished product testing, and batch release verification.\",\"title\":\"Quality Assurance & Control\"},{\"text\":\"Secure handling, coordination, and adherence to delivery timelines.\",\"title\":\"Packaging & Dispatch\"}],\"title\":\"Contract Manufacturing Process at Antique Healthcare\",\"layout\":\"stacked\",\"display\":\"steps\",\"eyebrow\":\"How we work\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b8\",\"data\":{\"body\":\"<p>Quality is central to our pharmaceutical contract manufacturing operations. Antique Healthcare follows Good Manufacturing Practices (GMP) across all manufacturing activities, ensuring compliance with regulatory standards and client expectations.</p><p>Our quality framework includes:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Documented SOPs\"},{\"title\":\"In-process quality monitoring\"},{\"title\":\"Finished product testing\"},{\"title\":\"Batch traceability and documentation\"},{\"title\":\"Audit readiness and compliance support\"}],\"title\":\"GMP Compliance & Quality Assurance\",\"ctaUrl\":\"/quality-compliance\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Quality\",\"ctaLabel\":\"Detailed framework available on Quality & Compliance page\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b9\",\"data\":{\"body\":\"<p>Antique Healthcare\'s manufacturing facilities are designed to support consistent, compliant pharmaceutical production. Our infrastructure enables efficient scale-up while maintaining product integrity.</p><p>Infrastructure highlights:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"GMP-certified manufacturing units\"},{\"title\":\"Controlled production environments\"},{\"title\":\"Validated equipment and technology\"},{\"title\":\"Quality control laboratories\"}],\"title\":\"Manufacturing Infrastructure & Capabilities\",\"ctaUrl\":\"/manufacturing-capabilities\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Infrastructure\",\"ctaLabel\":\"Learn more on Manufacturing Capabilities page\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b10\",\"data\":{\"body\":\"<p>Pharmaceutical manufacturing outsourcing to a reliable partner such as Antique Healthcare has strategic benefits.</p><p>The key benefits are:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Lower capital outlay\"},{\"title\":\"Shorter commercialization timelines\"},{\"title\":\"Technical and regulatory knowledge\"},{\"title\":\"Scalable manufacturing capacity\"},{\"title\":\"Enhanced focus on operations\"}],\"title\":\"Advantages of Outsourcing Pharmaceutical Manufacturing\",\"footer\":\"<p>Our contract manufacturing solution is responsive to changing business requirements and market development strategies.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Advantages\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b11\",\"data\":{\"body\":\"<p>Our pharmaceutical contract manufacturing services support:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Pharmaceutical companies\"},{\"title\":\"Pharma marketing organizations\"},{\"title\":\"Export-oriented businesses\"},{\"title\":\"Healthcare brands\"}],\"title\":\"Who We Work With\",\"footer\":\"<p>We tailor our manufacturing approach based on client business models and regulatory goals.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Who we serve\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b12\",\"data\":{\"body\":\"<p>Antique Healthcare combines manufacturing expertise with a partnership-driven approach, making us a preferred pharmaceutical contract manufacturing company in India.</p><p>Why clients choose us:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"GMP-compliant manufacturing facilities\"},{\"title\":\"Flexible and scalable production\"},{\"title\":\"Strong quality and documentation systems\"},{\"title\":\"Transparent communication\"},{\"title\":\"Long-term partnership focus\"}],\"title\":\"Why Choose Antique Healthcare for Contract Manufacturing\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Why us\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b13\",\"data\":{\"body\":\"<p>We believe successful contract manufacturing relationships are built on trust, consistency, and shared growth objectives. Antique Healthcare works as an extension of our clients\' operations, supporting long-term manufacturing requirements.</p>\",\"tone\":\"muted\",\"items\":[],\"title\":\"Long-Term Manufacturing Partnerships\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Partnership\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b14\",\"data\":{\"text\":\"If you are looking for a reliable pharmaceutical contract manufacturing partner in India, Antique Healthcare offers the infrastructure, expertise, and compliance assurance needed for sustainable growth.\\n\\nContact our team to discuss your contract manufacturing requirements.\",\"heading\":\"Start Your Contract Manufacturing Project\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Contact Us\"},\"type\":\"cta\"}]', 'Pharmaceutical Contract Manufacturing Company', 'Antique Healthcare is a pharmaceutical contract manufacturing company in India offering third party pharmaceutical manufacturing, private label pharma manufacturing and outsourced pharmaceutical manufacturing under GMP compliance.', NULL, '2026-10-13 05:48:28.312', '2026-10-13 05:48:28.313', '2026-10-13 06:10:43.410'),
('9b016b5b-d88d-491d-95a5-0b4cea8e291d', 'privacy', 'Privacy policy', 'PUBLISHED', 0, '[{\"id\":\"p1\",\"data\":{\"html\":\"<h2>Privacy policy</h2><p>Replace this text with your policy.</p>\"},\"type\":\"richText\"}]', 'Privacy policy', NULL, NULL, '2026-10-09 10:32:15.509', '2026-10-09 10:32:15.510', '2026-10-09 10:32:15.510'),
('9c063b50-2770-41c2-b982-7e7c4a59c0e4', 'about', 'About us', 'PUBLISHED', 0, '[{\"id\":\"a1\",\"data\":{\"align\":\"left\",\"heading\":\"About us\",\"subheading\":\"A small team with big ideas.\"},\"type\":\"hero\"},{\"id\":\"a2\",\"data\":{\"html\":\"<p>We are a digital agency focused on <strong>quality</strong> and clear communication.</p>\"},\"type\":\"richText\"}]', 'About us', NULL, NULL, '2026-10-09 10:32:15.498', '2026-10-09 10:32:15.499', '2026-10-09 10:32:15.499'),
('9dbddde2-7882-46c4-9db5-1030922964b3', 'recruitment', 'Recruitment', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Recruitment\",\"heading\":\"Careers at Antique Healthcare\",\"subheading\":\"Empowered people, exceptional results. Join a growing team of chemists, quality professionals, and manufacturing specialists.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Talented people have played a major role in powering and defining the growth of Antique over the years, supported by an environment that buoys individual ability while fostering teamwork and shared success. We believe that when people with diverse skills are bound together by a common purpose and value system, they can make magic. As a member of our team, you will:</p>\",\"tone\":\"light\",\"items\":[{\"text\":\"Every day, patients across the world trust us with their health. We have earned this trust through integrity, quality and transparency.\",\"title\":\"Make the world a healthier place\"},{\"text\":\"We are committed to each other\'s safety and well-being. Collectively, we are committed to taking care of the communities where we operate.\",\"title\":\"Become part of a team that cares\"},{\"text\":\"We provide the space and freedom for you to experiment, innovate and put your talents to work, and to unleash your potential.\",\"title\":\"Enjoy professional freedom to create impact\"},{\"text\":\"You will be exposed to some of the finest thinking in the field, actively supported in your development, with access to cutting-edge resources.\",\"title\":\"Learn continually, excel and grow\"},{\"text\":\"We believe in respecting every individual, regardless of position. You will be heard, and have the freedom to interact with our leaders.\",\"title\":\"Expect to be treated with respect\"}],\"layout\":\"stacked\",\"display\":\"numbered\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"tone\":\"muted\",\"items\":[{\"text\":\"Our employees can take up to 5 days of fully paid marriage leave to celebrate their big day.\",\"title\":\"Marriage Leave Benefit\"},{\"text\":\"A long-term family care leave provision for when the demands of family require your undivided attention.\",\"title\":\"Family Care Leave Benefit\"},{\"text\":\"The choice to bring your child to work and use the crèche facility while you work.\",\"title\":\"Child Care Support\"},{\"text\":\"Fully paid maternity leave of up to 26 weeks, with continued support to transition back into the professional track. Paternity leave for all new fathers.\",\"title\":\"Maternity & Paternity Benefits\"},{\"text\":\"Apply for higher education courses related to your area of work, and the organization will reimburse your fee within reasonable limits.\",\"title\":\"Higher Education Benefit\"},{\"text\":\"Depending on the nature of your role, plan your work timings to suit your personal commitments.\",\"title\":\"Flexible Working Hours\"}],\"title\":\"Balancing work and life in ways that bring out the best in us\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Our Key Benefits\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"tone\":\"light\",\"items\":[{\"tag\":\"3-5 Years\",\"meta\":\"BSC/MSC-Chemistry, M.Pharm/B.Pharm\",\"text\":\"Officer / Sr. Officer\",\"title\":\"QC Lab\"},{\"tag\":\"1-5 Years\",\"meta\":\"BSC/MSC-Chemistry, M.Pharm/B.Pharm\",\"text\":\"Officer / Sr. Officer\",\"title\":\"QA\"},{\"tag\":\"1-5 Years\",\"meta\":\"BSC/MSC / B.Com / M.Com\",\"text\":\"Officer\",\"title\":\"RM Store\"},{\"tag\":\"1-5 Years\",\"meta\":\"BE/ME Mechanical\",\"text\":\"Officer\",\"title\":\"Engineering\"},{\"tag\":\"3-5 Years\",\"meta\":\"BSC/MSC-Chemistry, BE/Diploma Chemical Engineering/B.Tech\",\"text\":\"Executive / Sr. Executive\",\"title\":\"Production\"},{\"tag\":\"3-5 Years\",\"meta\":\"BSC/MSC-Chemistry\",\"text\":\"Officer / Sr. Officer\",\"title\":\"R&D\"},{\"tag\":\"3-5 Years\",\"meta\":\"BSC/MSC-Chemistry\",\"text\":\"Officer / Sr. Officer\",\"title\":\"ADL Lab\"}],\"title\":\"Our Current Openings\",\"ctaUrl\":\"/contact-antique-healthcare\",\"layout\":\"stacked\",\"display\":\"links\",\"eyebrow\":\"Join Our Team\",\"ctaLabel\":\"Apply Now\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"body\":\"<p>Antique maintains a work environment free from discrimination and is an equal opportunity employer. The company is committed to equal employment opportunity and employs all qualified persons without regard to race, colour, religion, national origin, sex, age, disability status, gender orientation, genetics, or expression, marital status, or any other characteristic or classification protected by applicable law. We apply these principles across recruitment, hiring, placement, promotion, termination, transfer, leaves of absence, training, and compensation. If you feel you have not been treated in accordance with these principles, please contact our Human Resources Department — no individual filing a complaint will be discriminated against as a result.</p><p>Still have a question for us? Write to us at <a href=\\\"mailto:info@antiquehealthcare.com\\\" rel=\\\"noopener noreferrer\\\">info@antiquehealthcare.com</a></p>\",\"tone\":\"muted\",\"items\":[],\"title\":\"Equal Opportunity\",\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Recruitment', NULL, NULL, '2026-10-13 05:48:28.341', '2026-10-13 05:48:28.342', '2026-10-13 06:10:43.457'),
('a40eb23c-cd0f-4117-9695-baa1f895893a', 'resources', 'Resources', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"Resources\",\"heading\":\"Documentation and information, in one place.\",\"subheading\":\"Explore our product catalog, quality documentation and CDMO service information, or get in touch for a specific technical package.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"CAS numbers, therapeutic areas and specifications for our commercialized API portfolio.\",\"title\":\"Product Catalog\",\"linkUrl\":\"/products\"},{\"text\":\"How our quality systems, documentation and change control support regulatory submissions.\",\"title\":\"Quality & Compliance Overview\",\"linkUrl\":\"/quality-compliance\"},{\"text\":\"A summary of our contract manufacturing, development, manufacturing and quality capabilities.\",\"title\":\"CDMO Services Overview\",\"linkUrl\":\"/cdmo-services\"},{\"text\":\"Send us your requirement and our team will follow up with the relevant technical documentation.\",\"title\":\"Talk to Our Team\",\"linkUrl\":\"/contact-antique-healthcare\"}],\"title\":\"Everything you need to evaluate us.\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Browse resources\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Resources', 'Resources from Antique Healthcare, including product information, quality documentation and answers to common CDMO questions.', NULL, '2026-10-13 05:48:28.348', '2026-10-13 05:48:28.350', '2026-10-13 06:10:43.534'),
('a7006267-4419-4774-8727-1c976ba77ee5', 'about-me', 'About Me', 'PUBLISHED', 0, '[{\"id\":\"a3aa70c3-ee84-4f0f-9bb7-2e7543b1cb39\",\"data\":{\"alt\":\"businesswoman-playing-virtual-game-studio.jpg\",\"url\":\"http://localhost:9100/media/uploads/2026/b6e02195-491a-4461-a55f-2a1f2d9b37f7.jpg\",\"caption\":\"About Me\"},\"type\":\"image\"}]', 'About Me', 'About MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout MeAbout Me', 'http://localhost:9100/media/uploads/2026/2bf857ba-3935-4fa8-a21e-fb4a618fac24.png', '2026-10-09 11:48:30.048', '2026-10-09 11:48:30.054', '2026-10-09 11:48:30.054'),
('a8ad5c91-85e0-45b8-8487-db46383fae9b', 'contact-antique-healthcare', 'Contact Antique Healthcare', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Contact Us\",\"heading\":\"Discuss Your API Manufacturing Requirement\",\"subheading\":\"Product and documentation enquiries, or a pharmaceutical contract manufacturing brief — send us the details and our team will follow up.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"title\":\"Contact Antique Healthcare in Gujarat, India\",\"formTitle\":\"Product, Documentation & Contract Manufacturing Enquiries\",\"showDetails\":true},\"type\":\"contact\"}]', 'Contact Antique Healthcare', 'Contact Antique Healthcare about API sourcing, product documentation, technical packages and pharmaceutical contract manufacturing requirements.', NULL, '2026-10-13 05:48:28.230', '2026-10-13 05:48:28.231', '2026-10-13 06:10:43.189'),
('ab83e22e-91bb-4e94-a8dc-63595dbd8ed1', 'core-management-team', 'Core Management Team', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"left\",\"stats\":[],\"eyebrow\":\"Core Management Team\",\"heading\":\"Committed and Experienced Management\",\"subheading\":\"Leadership dedicated to operational excellence, regulatory compliance and continuous improvement across our manufacturing network.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<blockquote><p>“To be a trusted global partner in healthcare through quality, reliability, and innovation.”</p></blockquote>\",\"tone\":\"light\",\"items\":[{\"tag\":\"Founder, Management Board\",\"title\":\"Shri Jayantibhai Padsumbiya\"},{\"tag\":\"Chairman, Management Board\",\"title\":\"Sagar Kundariya\"},{\"tag\":\"Chief Financial Officer\",\"title\":\"Vaidik Vidja\"},{\"tag\":\"Technical Director\",\"title\":\"Divyesh Padsumbiya\"},{\"tag\":\"Director, Research & Development\",\"title\":\"Dr. Manish Shukla, PhD\"},{\"tag\":\"Director, Quality & Compliance\",\"title\":\"Dharmendra Bhoraniya\"},{\"tag\":\"Director, Supply Chain\",\"title\":\"Jagdish Bera\"}],\"layout\":\"stacked\",\"display\":\"people\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"body\":\"<p>Experienced leadership dedicated to operational excellence, regulatory compliance, and continuous improvement ensures Antique Healthcare LLP remains a trusted name in healthcare innovation.</p><p>Beyond operational excellence, our management team prioritizes employee empowerment, innovation, and sustainable growth. They actively foster collaboration and encourage a spirit of ownership, inspiring every member of the organization to contribute toward achieving our shared vision.</p>\",\"tone\":\"muted\",\"items\":[],\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Core Management Team', 'Meet the leadership team behind Antique Healthcare LLP\'s API manufacturing, quality, R&D and supply chain operations.', NULL, '2026-10-13 05:48:28.259', '2026-10-13 05:48:28.260', '2026-10-13 06:10:43.249'),
('b809f2bc-a7b9-42f3-bfd4-52e4e906abd5', 'quality', 'Quality', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Quality\",\"heading\":\"API Quality Systems and Regulatory Documentation\",\"subheading\":\"cGMP- and WHO-compliant manufacturing, ICH-aligned practices, and DMF/CTD documentation support for pharmaceutical partners worldwide.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"QA policies govern every stage from process development through production and release, backed by dossier maintenance for each product family.\",\"title\":\"Quality Assurance Across the Manufacturing Lifecycle\"},{\"text\":\"Every product is manufactured in a cGMP- and WHO-compliant facility, with production areas maintained under HVAC-controlled conditions per ICH guidelines.\",\"title\":\"cGMP- and ICH-Aligned Manufacturing Practices\"},{\"text\":\"Dedicated analytical, microbiology and chemical laboratories operate under internationally recognized equipment qualification and change-control procedures.\",\"title\":\"Analytical Testing, Validation & Change Control\"},{\"text\":\"Our regulatory team develops DMFs, CTDs and other technical documents, and maintains dossiers to support customer regulatory submissions.\",\"title\":\"DMF & CTD Documentation Support\"},{\"text\":\"We work directly with customer quality and regulatory teams on qualification requests and technical reviews, backed by the same documentation and traceability we use internally.\",\"title\":\"Support for Customer Qualification & Technical Review\"}],\"layout\":\"stacked\",\"display\":\"numbered\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"heading\":\"Need DMF, CTD or technical documentation for an active pharmaceutical ingredient?\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Request regulatory documentation\"},\"type\":\"cta\"}]', 'API Quality & Regulatory Support', 'Explore API quality systems, cGMP- and ICH-aligned manufacturing practices, validation controls, and DMF or CTD documentation support.', NULL, '2026-10-13 05:48:28.336', '2026-10-13 05:48:28.336', '2026-10-13 06:10:43.440'),
('d2b41249-979e-4678-8c01-bb6e5b899dac', 'core-competencies', 'Core Competencies', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Core Competencies\",\"heading\":\"Our Capabilities\",\"subheading\":\"The multidisciplinary capabilities that let us serve global pharmaceutical partners end to end.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Every capability below is backed by our <a href=\\\"/infrastructure\\\" rel=\\\"noopener noreferrer\\\">manufacturing capabilities</a> and <a href=\\\"/quality\\\" rel=\\\"noopener noreferrer\\\">quality documentation</a>. Have a specific requirement? <a href=\\\"/contact-antique-healthcare\\\" rel=\\\"noopener noreferrer\\\">Request technical information</a>.</p>\",\"tone\":\"light\",\"items\":[{\"text\":\"We have strong technologically oriented infrastructure and a team offering CMO services to the global pharmaceutical formulation industry partners.\",\"title\":\"Contract Manufacturing Services\"},{\"text\":\"Our regulatory team maintains dossiers and supports the documentation requirements of clients, with the highest QA policies in place.\",\"title\":\"Regulatory Expertise\"},{\"text\":\"All products are manufactured in a state-of-the-art production facility in compliance with the stringent regulatory requirements of cGMP and WHO.\",\"title\":\"Quality Approved & Certified Products\"},{\"text\":\"Creating and delivering value is the top priority of our business and our teams.\",\"title\":\"Creating Customer Value\"},{\"text\":\"An in-house research and process development team for process optimization, scale-up, and large-scale cGMP production.\",\"title\":\"Operational Efficiency\"},{\"text\":\"The quality of our people, and the service they provide, matters to us.\",\"title\":\"Quality of Our People\"}],\"layout\":\"stacked\",\"display\":\"numbered\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"tone\":\"dark\",\"items\":[{\"title\":\"Dedicated Analytical Instruments Lab, Micro Lab & Chemical Lab\"},{\"title\":\"Internationally recognized equipment qualification and change control procedures\"},{\"title\":\"Extensive range of kilo and pilot scale facilities for cGMP synthesis of niche API\"},{\"title\":\"Fully segregated RM & Finished API warehousing\"},{\"title\":\"Integrated R&D Center to facilitate maximum interaction and ensure seamless process technology transfer from laboratory to plant\"},{\"title\":\"Development of DMFs, CTDs and other documents\"},{\"title\":\"27 glass-lined and stainless-steel reactors with a combined capacity of over 138 KL, plus dedicated hydrogenation autoclaves\"},{\"title\":\"Manufacturing with a controlled environment by HVAC System as per ICH Guidelines\"}],\"title\":\"Key Highlights\",\"layout\":\"stacked\",\"display\":\"list\",\"eyebrow\":\"Manufacturing Capability\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Core Competencies & Manufacturing Capabilities', 'Contract manufacturing, regulatory expertise and cGMP- and WHO-compliant, quality-certified API production, backed by DMF and CTD documentation support.', NULL, '2026-10-13 05:48:28.249', '2026-10-13 05:48:28.250', '2026-10-13 06:10:43.231'),
('d30f9e7a-db55-4299-8341-8f91a58c7396', 'lightlink-sol', 'Lightlink-Sol', 'PUBLISHED', 0, '[]', 'lightlink-sol', 'lightlink-sol', '', '2026-10-09 14:22:25.112', '2026-10-09 14:22:03.920', '2026-10-09 14:22:25.114'),
('d799b425-e994-472b-9c34-53463ffdbd66', 'cdmo-services', 'CDMO Services', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"CDMO Services\",\"heading\":\"Pharmaceutical CDMO Services\",\"subheading\":\"A pharmaceutical CDMO company in India delivering end-to-end pharmaceutical manufacturing — from API and formulation development to commercial-scale, GMP-compliant production.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Antique Healthcare is a pharmaceutical Contract Development and Manufacturing Organization (CDMO), providing integrated development and manufacturing services to pharmaceutical companies, healthcare brands, and export-oriented pharmaceutical businesses. Our CDMO services are designed to support the entire product life cycle, from early-stage development to commercial-scale manufacturing.</p><p>Through the integration of technical knowledge, compliant infrastructure, and organized quality systems, Antique Healthcare helps clients simplify their operations while maintaining regulatory confidence and product quality.</p>\",\"tone\":\"light\",\"items\":[],\"title\":\"Integrated Pharmaceutical CDMO Services\",\"layout\":\"stacked\",\"display\":\"none\",\"eyebrow\":\"Overview\",\"imageAlt\":\"Antique Healthcare integrated pharmaceutical CDMO operations\",\"imageUrl\":\"/images/hero-manufacturing.jpg\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"body\":\"<h3>What is a Pharmaceutical CDMO?</h3><p>A pharmaceutical CDMO is an entity that offers development and manufacturing outsourcing services to pharmaceutical companies. By outsourcing development, manufacturing, and quality to a CDMO, pharmaceutical companies can avoid the complexity of dealing with multiple vendors.</p><h3>Why Choose Antique Healthcare as a Pharma CDMO in India?</h3><p>As a reliable pharma CDMO in India, Antique Healthcare assists clients in the following ways:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Reduces capital expenditure on manufacturing facilities\"},{\"title\":\"Provides access to GMP compliant infrastructure and expertise\"},{\"title\":\"Reduces development and commercialization timelines\"},{\"title\":\"Ensures regulatory compliance in various markets\"}],\"title\":\"What Is a Pharmaceutical CDMO?\",\"footer\":\"<p>Our CDMO services are designed to benefit both new and established pharmaceutical companies.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Understanding CDMO\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"body\":\"<p>Antique Healthcare offers a comprehensive CDMO service portfolio designed to meet diverse pharmaceutical manufacturing and development needs.</p>\",\"tone\":\"light\",\"items\":[{\"text\":\"Our pharmaceutical contract manufacturing capabilities allow our clients to take advantage of outsourcing their manufacturing needs to a trustworthy and compliant company. We can manufacture pharmaceuticals based on our clients\' requirements while adhering to GMP standards.\\n\\nThe important points are:\\n\\n• Third-party pharmaceutical manufacturing\\n• Customized manufacturing solutions\\n• Private label and branded product manufacturing\\n• Scalable manufacturing\\n\\nEvery manufacturing process is accompanied by effective quality assurance and documentation processes.\",\"title\":\"Pharmaceutical Contract Manufacturing\",\"linkUrl\":\"/pharmaceutical-contract-manufacturing\"},{\"text\":\"As a part of our CDMO services, Antique Healthcare offers support in API manufacturing and pharmaceutical formulation development. Our development teams are dedicated to process optimization, stability, and scalability to ensure a smooth transition from development to commercial manufacturing.\\n\\nDevelopment services include:\\n\\n• API process development and optimization\\n• Pharmaceutical formulation design and validation\\n• Stability studies and scale-up support\\n• Technical and regulatory documentation\\n\\nThis approach helps to eliminate risks associated with technology transfer and also improves efficiency.\",\"title\":\"API & Formulation Development\",\"linkUrl\":\"/api-formulation-development\"},{\"text\":\"Our manufacturing capabilities are the operational foundation of our CDMO services. Antique Healthcare has GMP-approved facilities with validated equipment and controlled environments to support stable pharmaceutical manufacturing.\\n\\nOur key manufacturing strengths include:\\n\\n• GMP-approved infrastructure\\n• Modern equipment and technology\\n• Controlled environments\\n• Effective quality control systems\",\"title\":\"Manufacturing Capabilities\",\"linkUrl\":\"/manufacturing-capabilities\"},{\"text\":\"Quality and compliance are also key to our CDMO services. At Antique Healthcare, we adhere to Good Manufacturing Practices (GMP) in all our development and manufacturing operations.\\n\\nOur compliance program comprises:\\n\\n• Quality assurance and quality control systems\\n• Documentation and SOP management\\n• Audit preparation and CAPA processes\\n• Continuous improvement initiatives\",\"title\":\"Quality & Compliance\",\"linkUrl\":\"/quality-compliance\"}],\"title\":\"Our CDMO Service Portfolio\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Our services\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"body\":\"<p>Antique Healthcare follows a structured CDMO engagement model that ensures clarity, accountability, and efficiency at every stage.</p>\",\"tone\":\"dark\",\"items\":[{\"text\":\"We begin by understanding product requirements, regulatory pathways, and commercial objectives.\",\"title\":\"Requirement Assessment\"},{\"text\":\"API and formulation development activities are optimized for scalability and compliance.\",\"title\":\"Development & Optimization\"},{\"text\":\"Seamless transition from development to commercial production using validated processes.\",\"title\":\"Manufacturing & Scale-Up\"},{\"text\":\"Comprehensive quality checks and documentation support ensure regulatory readiness.\",\"title\":\"Quality Assurance & Release\"},{\"text\":\"Reliable delivery timelines and long-term manufacturing partnership support.\",\"title\":\"Delivery & Ongoing Support\"}],\"title\":\"End-to-End CDMO Engagement Model\",\"layout\":\"stacked\",\"display\":\"steps\",\"eyebrow\":\"How we work\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<p>Partnering with a pharmaceutical CDMO like Antique Healthcare provides strategic and operational advantages.</p><p>Key benefits include:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Reduced operational and regulatory risk\"},{\"title\":\"Faster time-to-market\"},{\"title\":\"Access to compliant infrastructure\"},{\"title\":\"Scalable manufacturing capacity\"},{\"title\":\"Cost efficiency and resource optimization\"}],\"title\":\"Benefits of Partnering With a Pharmaceutical CDMO\",\"footer\":\"<p>Our CDMO services are designed to adapt as our clients grow and expand into new markets.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Advantages\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"body\":\"<p>Through our CDMO services, Antique Healthcare supports:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Pharmaceutical companies\"},{\"title\":\"Pharma marketing organizations\"},{\"title\":\"Export-oriented healthcare brands\"},{\"title\":\"Research-driven pharmaceutical businesses\"}],\"title\":\"Industries & Clients We Support Through CDMO Services\",\"footer\":\"<p>Our flexible CDMO model accommodates diverse business strategies and product portfolios.</p>\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Who we serve\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b8\",\"data\":{\"body\":\"<p>Selecting the right CDMO partner is a strategic decision. Antique Healthcare differentiates itself through reliability, compliance discipline, and a partnership-driven mindset.</p><p>Why clients choose us:</p>\",\"tone\":\"light\",\"items\":[{\"title\":\"Integrated CDMO services under one organization\"},{\"title\":\"GMP-certified facilities and systems\"},{\"title\":\"Experienced pharmaceutical professionals\"},{\"title\":\"Transparent communication and documentation\"},{\"title\":\"Long-term collaboration focus\"}],\"title\":\"Why Choose Antique Healthcare as Your CDMO Partner\",\"footer\":\"<p>We work as an extension of our clients\' teams, aligning our operations with their business goals.</p>\",\"layout\":\"stacked\",\"display\":\"checklist\",\"eyebrow\":\"Why us\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b9\",\"data\":{\"body\":\"<p>Antique Healthcare believes that successful CDMO relationships are built on trust, consistency, and shared objectives. We focus on long-term partnerships that support sustainable growth and regulatory confidence.</p><p>Our approach ensures:</p>\",\"tone\":\"muted\",\"items\":[{\"title\":\"Consistent product quality\"},{\"title\":\"Reliable manufacturing timelines\"},{\"title\":\"Regulatory compliance continuity\"},{\"title\":\"Scalable support for future expansion\"}],\"title\":\"Building Long-Term CDMO Partnerships\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Partnership\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b10\",\"data\":{\"text\":\"If you are seeking a reliable pharmaceutical CDMO company in India, Antique Healthcare offers the expertise, infrastructure, and compliance assurance needed to support your development and manufacturing requirements.\\n\\nContact our team to discuss your CDMO services needs and partnership opportunities.\",\"heading\":\"Start Your CDMO Partnership With Antique Healthcare\",\"buttonUrl\":\"/contact-antique-healthcare\",\"buttonLabel\":\"Contact Us\"},\"type\":\"cta\"}]', 'Pharmaceutical CDMO Services', 'Antique Healthcare is a pharmaceutical CDMO company in India offering end-to-end pharmaceutical manufacturing — a Contract Development and Manufacturing Organization supporting pharma CDMO services from API development through commercial-scale production.', NULL, '2026-10-13 05:48:28.197', '2026-10-13 05:48:28.201', '2026-10-13 06:10:43.155'),
('d7cb184b-5848-4388-b91a-a48969ffa585', 'investor-relations', 'Investor Relations', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Investor Relations\",\"heading\":\"Key Goals, 2025–2027\",\"subheading\":\"Our strategic priorities for profitable, innovation-led growth over the next three years.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"tone\":\"dark\",\"items\":[{\"text\":\"In sales, 2025–2027\",\"title\":\"Double-digit CAGR\"}],\"layout\":\"stacked\",\"display\":\"stats\",\"eyebrow\":\"Target\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"tone\":\"light\",\"items\":[{\"text\":\"Double R&D investment and expand the pipeline, with a focus on late-stage development.\",\"title\":\"Innovative API\"},{\"text\":\"Enhance production capability through new high-capacity reactors to meet growing global demand.\",\"title\":\"Expand Manufacturing Capacity\"},{\"text\":\"Expand the API portfolio with complex molecules and niche therapeutic segments aligned with future market needs.\",\"title\":\"New Product Development\"},{\"text\":\"Drive efficiency through lean manufacturing, energy conservation, and process yield improvement.\",\"title\":\"Cost Optimization\"},{\"text\":\"Strengthen exports and establish strategic partnerships with multinational pharmaceutical companies.\",\"title\":\"Global Market Penetration\"},{\"text\":\"Introduce automation, digital monitoring systems and process analytics for improved quality and consistency.\",\"title\":\"Technology Upgradation\"}],\"title\":\"Innovative API, Profitable Growth\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Commitment to Innovation\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"tone\":\"muted\",\"items\":[{\"text\":\"Achieve and maintain compliance with global regulatory bodies such as KFDA, EMA and PMDA.\",\"title\":\"GMP & Regulatory Excellence\"},{\"text\":\"Establish the plant as a benchmark facility for quality, safety and compliance within the global API industry.\",\"title\":\"Quality Leadership\"},{\"text\":\"Invest in continuous training and leadership programs to build a highly skilled, motivated workforce.\",\"title\":\"Talent Development\"},{\"text\":\"Build a resilient, efficient and transparent supply chain to ensure timely delivery and uninterrupted production.\",\"title\":\"Robust Supply Chain Management\"}],\"title\":\"Quality Leadership, Delivered Reliably\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"GMP & Regulatory Excellence\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'Investor Relations', 'Antique Healthcare\'s strategic priorities for 2025-2027, covering R&D, manufacturing capacity, market expansion and quality leadership.', NULL, '2026-10-13 05:48:28.295', '2026-10-13 05:48:28.295', '2026-10-13 06:10:43.381'),
('fd38e38b-e847-4703-b94d-8683b838c97c', 'about-antique-healthcare', 'About Antique Healthcare', 'PUBLISHED', 0, '[{\"id\":\"b1\",\"data\":{\"align\":\"center\",\"stats\":[],\"eyebrow\":\"Our story\",\"heading\":\"Adding to life care since 2011.\",\"subheading\":\"From a single R&D center to a vertically integrated bulk drugs operation, our growth is the product of conviction, craft and a refusal to compromise on quality.\"},\"type\":\"hero\"},{\"id\":\"b2\",\"data\":{\"body\":\"<p>Antique Healthcare LLP was founded on a simple belief — that the global pharmaceutical industry deserves a manufacturing partner that combines technical depth with operational discipline.</p><p>From setting up the R&amp;D center in 2011, our founder Jayantibhai Padsumbiya has guided the company through every stage of vertical integration, building economies of scale and an extremely skilled team that enables timely delivery of quality products at affordable prices.</p><p>Today, Antique Healthcare LLP operates a cGMP- and WHO-compliant <a href=\\\"/infrastructure\\\" rel=\\\"noopener noreferrer\\\">integrated manufacturing facility</a> serving pharmaceutical formulation partners around the world, backed by the same <a href=\\\"/quality\\\" rel=\\\"noopener noreferrer\\\">quality systems</a> we hold ourselves to internally.</p>\",\"tone\":\"light\",\"items\":[],\"footer\":\"<h3>From the founder</h3><blockquote>“We foster excellence through innovation supported by strong R&amp;D capabilities — and by the quality of the people who deliver it.”</blockquote><p>— Jayantibhai Padsumbiya, Founder</p>\",\"layout\":\"stacked\",\"display\":\"none\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b3\",\"data\":{\"tone\":\"muted\",\"items\":[{\"text\":\"“To be a trusted global partner in healthcare through quality, reliability, and innovation.”\",\"title\":\"Our mission\"},{\"text\":\"Antique Healthcare is part of the wider Antique Group of Companies, established in 2004.\",\"title\":\"Antique Group\"}],\"title\":\"Where we’re going.\",\"layout\":\"stacked\",\"display\":\"cards\",\"eyebrow\":\"Mission\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b4\",\"data\":{\"tone\":\"light\",\"items\":[{\"tag\":\"2011\",\"text\":\"Founder Jayantibhai Padsumbiya sets up Antique Healthcare\'s first research and development center, focused on process chemistry for bulk drug intermediates.\",\"title\":\"An R&D center is born\"},{\"tag\":\"Scale-Up\",\"text\":\"Kilo and pilot-scale cGMP synthesis capability comes online, turning lab breakthroughs into repeatable, scalable production processes.\",\"title\":\"From lab to pilot scale\"},{\"tag\":\"Integration\",\"text\":\"Antique becomes a vertically integrated bulk drug manufacturer, controlling quality and cost from raw material through to finished API.\",\"title\":\"Vertical integration\"},{\"tag\":\"Today\",\"text\":\"Antique Healthcare LLP now serves global pharmaceutical formulation partners as a trusted CMO, backed by cGMP- and WHO-compliant infrastructure.\",\"title\":\"A CDMO partner to the world\"}],\"title\":\"From one lab, to a global CDMO\",\"layout\":\"stacked\",\"display\":\"steps\",\"eyebrow\":\"Our journey\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b5\",\"data\":{\"tone\":\"dark\",\"items\":[{\"title\":\"Started API manufacturing\"},{\"title\":\"Became a GMP-certified plant\"},{\"title\":\"Commercialised the Trans-4 Amino Cyclohexanol intermediate, covering up to 70% of that market\"},{\"title\":\"Commercialised Gabapentin, Nitrofurantoin, Ferric Carboxymaltose and Pidotimod\"},{\"title\":\"Filed the first CFDA submission for Nitrofurantoin, alongside WHO-GMP approval\"},{\"title\":\"Upscaled manufacturing capacity to 72 KL\"},{\"title\":\"Preparing to submit the CEP for Nitrofurantoin\"}],\"title\":\"Where we’ve built momentum\",\"layout\":\"stacked\",\"display\":\"list\",\"eyebrow\":\"Evolving from API manufacturing to innovation leadership\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b6\",\"data\":{\"body\":\"<p>Antique Healthcare LLP operates alongside several sister companies under the Antique Group, including:</p>\",\"tone\":\"light\",\"items\":[{\"text\":\"2007\",\"title\":\"Quartz Plant\"},{\"text\":\"2012\",\"title\":\"Shivam Enterprise\"},{\"text\":\"2017\",\"title\":\"Mineral World LLP\"},{\"text\":\"2018\",\"title\":\"Antiqa Mineral Pvt. Ltd.\"},{\"text\":\"2018\",\"title\":\"Shivam Enterprises (USA) Inc.\"},{\"text\":\"2019\",\"title\":\"Quartz Plant (Expansion)\"},{\"text\":\"2020\",\"title\":\"Shivam Enterprises (UK) Inc.\"}],\"title\":\"Part of a wider group, established in 2004\",\"footer\":\"<p>The group also includes several additional entities established between 2012 and 2022.</p>\",\"layout\":\"stacked\",\"display\":\"list\",\"eyebrow\":\"Antique Group of Companies\",\"imageSide\":\"right\"},\"type\":\"section\"},{\"id\":\"b7\",\"data\":{\"tone\":\"muted\",\"items\":[{\"text\":\"Every batch is manufactured and tested to cGMP and WHO standards before it ever earns the Antique name.\",\"title\":\"Quality is non-negotiable\"},{\"text\":\"Our vertically integrated model exists so a client\'s production schedule never has to wait on ours.\",\"title\":\"On-time, every time\"},{\"text\":\"Economies of scale let us hold the line on price without compromising a single specification.\",\"title\":\"Affordable, without cutting corners\"},{\"text\":\"Every process we run today started as a question our research team was free to ask.\",\"title\":\"R&D is the engine, not a department\"}],\"title\":\"Four values, applied everywhere.\",\"ctaUrl\":\"/core-management-team\",\"layout\":\"stacked\",\"display\":\"numbered\",\"eyebrow\":\"What we stand for\",\"ctaLabel\":\"Meet the leadership team\",\"imageSide\":\"right\"},\"type\":\"section\"}]', 'About Antique Healthcare', 'Learn how Antique Healthcare developed from an R&D centre into an integrated Indian API and bulk-drug manufacturing company.', NULL, '2026-10-13 05:48:28.087', '2026-10-13 05:48:28.090', '2026-10-13 06:10:43.063');

-- page_metas (3)
INSERT INTO `page_metas` (`id`, `page`, `title`, `keywords`, `description`, `pageSchema`, `breadcrumbSchema`, `ogImage`, `createdAt`, `updatedAt`) VALUES
('4d2a80e1-afc0-4a9d-8cd0-87153954e7e9', 'about', 'About us | Agency', NULL, 'About us page of Agency.', NULL, NULL, NULL, '2026-10-09 11:00:59.524', '2026-10-09 11:00:59.524'),
('734d259a-6a41-4e83-baca-85e108d49963', 'home', 'Home | Agency', NULL, 'Home page of Agency.', NULL, NULL, NULL, '2026-10-09 11:00:59.521', '2026-10-09 11:00:59.521'),
('b9ea6fee-69a0-4277-8d5f-8b4240bd7618', 'contact', 'Contact | Agency', NULL, 'Contact page of Agency.', NULL, NULL, NULL, '2026-10-09 11:00:59.528', '2026-10-09 11:00:59.528');

-- posts (3)
INSERT INTO `posts` (`id`, `slug`, `title`, `excerpt`, `content`, `coverMedia`, `featuredAlt`, `ogImage`, `authorName`, `tableOfContent`, `status`, `publishedAt`, `seoTitle`, `seoDesc`, `metaKeywords`, `noindex`, `createdAt`, `updatedAt`) VALUES
('1df1b3dd-5cc7-40c6-a85c-8ff865c968a8', 'choosing-a-tech-stack', 'Choosing the Right Tech Stack', 'Choosing the Right Tech Stack — a short summary for listing pages.', '# Choosing the Right Tech Stack\n\nSample article body written in Markdown.', NULL, NULL, NULL, NULL, NULL, 'PUBLISHED', '2026-10-09 09:32:33.316', NULL, NULL, NULL, 0, '2026-10-09 09:32:33.317', '2026-10-09 09:32:33.317'),
('6974221d-2090-4636-b81e-861ed1d4769b', 'why-performance-matters', 'Why Website Performance Matters', 'Why Website Performance Matters — a short summary for listing pages.', '# Why Website Performance Matters\n\nSample article body written in Markdown.', NULL, NULL, NULL, NULL, NULL, 'PUBLISHED', '2026-10-09 09:32:33.309', NULL, NULL, NULL, 0, '2026-10-09 09:32:33.314', '2026-10-09 09:32:33.314'),
('973ef63c-3888-43c7-a715-044f3a6a3966', 'our-2027-roadmap', 'Our 2027 Roadmap (draft)', 'Our 2027 Roadmap (draft) — a short summary for listing pages.', '# Our 2027 Roadmap (draft)\n\nSample article body written in Markdown.', NULL, NULL, NULL, NULL, NULL, 'DRAFT', NULL, NULL, NULL, NULL, 0, '2026-10-09 09:32:33.321', '2026-10-09 09:32:33.321');

-- products (4)
INSERT INTO `products` (`id`, `name`, `slug`, `shortDescription`, `description`, `coverImage`, `coverAlt`, `galleryImages`, `videoType`, `videoSource`, `pdfCatalogue`, `hasVariants`, `metaTitle`, `metaKeywords`, `metaDescription`, `isActive`, `sortOrder`, `createdAt`, `updatedAt`) VALUES
('42e67553-ac97-4299-9c88-4a64b2cf0c18', 'Gabapentin', 'gabapentin', 'CAS 181289-15-6 · Commercialized', '<p>Gabapentin — Anticonvulsant. CAS 181289-15-6. Status: Commercialized.</p>', '/images/infrastructure-plant.jpg', 'Gabapentin', '[]', 'NONE', NULL, NULL, 0, NULL, NULL, NULL, 1, 0, '2026-10-13 05:49:14.549', '2026-10-13 05:49:14.549'),
('5c767023-e2c0-4ce9-9510-b5b9f4e0d03e', 'Rivastigmine Tartrate', 'rivastigmine-tartrate', 'CAS 129101-54-8 · Commercialized', '<p>Rivastigmine Tartrate — Anti-Alzheimer\'s. CAS 129101-54-8. Status: Commercialized.</p>', '/images/infrastructure-plant.jpg', 'Rivastigmine Tartrate', '[]', 'NONE', NULL, NULL, 0, NULL, NULL, NULL, 1, 0, '2026-10-13 05:49:14.916', '2026-10-13 05:49:14.916'),
('9de760f5-6e2e-4f94-b937-82dbda1f39d9', 'Ferric Carboxymaltose', 'ferric-carboxymaltose', 'CAS 9007-72-1 · Commercialized', '<p>Ferric Carboxymaltose — Iron Replacement. CAS 9007-72-1. Status: Commercialized.</p>', '/images/infrastructure-plant.jpg', 'Ferric Carboxymaltose', '[]', 'NONE', NULL, NULL, 0, NULL, NULL, NULL, 1, 0, '2026-10-13 05:49:15.062', '2026-10-13 05:49:15.062'),
('daef6062-9250-4872-bb3a-d2f14cae9ead', 'Nitrofurantoin', 'nitrofurantoin', 'CAS 67-20-9 · Commercialized', '<p>Nitrofurantoin — Antibiotic. CAS 67-20-9. Status: Commercialized.</p>', '/images/infrastructure-plant.jpg', 'Nitrofurantoin', '[]', 'NONE', NULL, NULL, 0, NULL, NULL, NULL, 1, 0, '2026-10-13 05:49:15.011', '2026-10-13 05:49:15.011');

-- product_categories (5)
INSERT INTO `product_categories` (`id`, `parentId`, `name`, `slug`, `path`, `image`, `imageAlt`, `description`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
('030da11d-220a-4152-abca-16f88791efc6', NULL, 'Anti-Alzheimer\'s', 'anti-alzheimer-s', '030da11d-220a-4152-abca-16f88791efc6/', NULL, NULL, NULL, 0, 1, '2026-10-13 05:49:13.955', '2026-10-13 05:49:13.956'),
('2e28328c-eded-4346-9576-bc6ba820f82c', NULL, 'Antipsychotic', 'antipsychotic', '2e28328c-eded-4346-9576-bc6ba820f82c/', NULL, NULL, NULL, 0, 1, '2026-10-13 05:49:14.340', '2026-10-13 05:49:14.344'),
('92121282-9871-4290-86ca-43d6ebc3db55', NULL, 'Iron Replacement', 'iron-replacement', '92121282-9871-4290-86ca-43d6ebc3db55/', NULL, NULL, NULL, 0, 1, '2026-10-13 05:49:14.277', '2026-10-13 05:49:14.282'),
('c19c6f46-b713-464f-9993-f911a6012c12', NULL, 'Antibiotic', 'antibiotic', 'c19c6f46-b713-464f-9993-f911a6012c12/', NULL, NULL, NULL, 0, 1, '2026-10-13 05:49:13.965', '2026-10-13 05:49:13.966'),
('eade99ff-9d5d-44a3-8a4c-844b03ad02a3', NULL, 'Anticonvulsant', 'anticonvulsant', 'eade99ff-9d5d-44a3-8a4c-844b03ad02a3/', NULL, NULL, NULL, 0, 1, '2026-10-13 05:49:13.927', '2026-10-13 05:49:13.945');

-- public_contacts (1)
INSERT INTO `public_contacts` (`id`, `type`, `phones`, `emails`, `whatsapps`, `mapUrl`, `showMap`, `address`, `createdAt`, `updatedAt`) VALUES
('2958838e-1ddc-41b6-b233-fa1455d1c36f', 'HEAD_OFFICE', '[\"+91 9876543210\"]', '[\"hello@example.com\"]', '[]', NULL, 0, '12 Example Street\nMumbai 400001', '2026-10-09 11:00:59.536', '2026-10-09 11:00:59.536');

-- settings (7)
INSERT INTO `settings` (`key`, `value`, `updatedAt`) VALUES
('company_data', '{\"title\":\"Antique Healthcare LLP\",\"siteUrl\":\"http://localhost:8080\",\"tagline\":\"Vertically integrated bulk drugs manufacturing, engineered for the global pharmaceutical formulation industry since 2011.\",\"footerNote\":\"cGMP · WHO-cGMP · ICH compliant\",\"headerButtonUrl\":\"/contact-antique-healthcare\",\"headerButtonLabel\":\"Request a quote\"}', '2026-10-13 13:34:49.750'),
('contact_details', '{\"emails\":[{\"email\":\"info@antiquehealthcare.com\"}],\"phones\":[{\"number\":\"84909 66669\",\"countryCode\":\"+91\"},{\"number\":\"84909 66668\",\"countryCode\":\"+91\"}],\"address\":{\"city\":\"Morbi\",\"line1\":\"254/5 - P1, P2, Jalida, Actionware Road, Wankaner\",\"state\":\"Gujarat\",\"country\":\"India\",\"postalCode\":\"363621\"},\"whatsapps\":[]}', '2026-10-13 06:10:43.584'),
('features', '{\"seo\":true,\"blog\":true,\"menus\":true,\"pages\":true,\"gallery\":true,\"sliders\":true,\"catalogs\":true,\"products\":true,\"services\":true,\"variants\":true,\"inquiries\":true,\"redirects\":true,\"access_log\":true,\"attributes\":true,\"categories\":true,\"news_events\":true,\"testimonials\":true,\"blog_categories\":true,\"contact_details\":true}', '2026-10-15 08:01:20.724'),
('notifications', '{\"inquiryEmail\":\"leads@example.com\"}', '2026-10-09 11:00:59.487'),
('seo_defaults', '{\"siteName\":\"Antique Healthcare LLP\",\"defaultMetaTitle\":\"Antique Healthcare LLP\",\"defaultMetaDescription\":\"Antique Healthcare LLP is a vertically integrated manufacturer of bulk drugs (APIs), delivering contract manufacturing, regulatory, and quality services to pharmaceutical partners worldwide.\"}', '2026-10-13 06:10:43.594'),
('site', '{\"name\":\"Agency\",\"social\":{\"twitter\":\"\",\"linkedin\":\"\"},\"tagline\":\"We build things that work\",\"contactEmail\":\"hello@example.com\"}', '2026-10-09 09:32:33.350'),
('social_links', '[{\"url\":\"https://linkedin.com/company/example\",\"platform\":\"linkedin\"},{\"url\":\"https://instagram.com/example\",\"platform\":\"instagram\"},{\"url\":\"https://facebook.com/example\",\"platform\":\"facebook\"}]', '2026-10-12 08:45:58.291');

-- sliders (2)
INSERT INTO `sliders` (`id`, `title`, `description`, `imageUrl`, `imageAlt`, `redirectUrl`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
('1c0641f7-9447-461b-8db5-b41d1cd79aa3', 'We build things that work', 'Websites, apps and growth.', 'https://picsum.photos/seed/slide1/1600/600', 'Team at work', '/contact', 2, 1, '2026-10-09 11:00:59.496', '2026-10-12 09:08:49.184'),
('c986aa2f-6a0f-4552-b5c1-f35508cdc857', 'Our latest projects', 'See what we shipped.', 'https://picsum.photos/seed/slide2/1600/600', 'Project showcase', '/services', 1, 1, '2026-10-09 11:00:59.496', '2026-10-12 09:08:49.183');

-- testimonials (3)
INSERT INTO `testimonials` (`id`, `author`, `company`, `quote`, `rating`, `status`, `createdAt`) VALUES
('d2084e65-af83-469e-8e92-f7ec8d18d193', 'Mei Tanaka', 'Globex', 'Great results, would work with them again.', 4, 'DRAFT', '2026-10-09 09:32:33.334'),
('d3a3bf74-cd21-4cac-9eb0-0f80b05b1f74', 'Daniel Okafor', 'Contoso', 'Clear communication throughout the whole project.', 5, 'PUBLISHED', '2026-10-09 09:32:33.334'),
('e172d4f1-c999-4534-9ccf-a6f7ba7c439b', 'Priya Sharma', 'Northwind', 'Delivered ahead of schedule and the quality was outstanding.', 5, 'PUBLISHED', '2026-10-09 09:32:33.334');

-- users (3)
INSERT INTO `users` (`id`, `email`, `passwordHash`, `name`, `role`, `isActive`, `lastLoginAt`, `createdAt`, `updatedAt`) VALUES
('7ad8cac1-496f-4b03-afe2-9aefd928d672', 'editor@demo.test', '$argon2id$v=19$m=65536,p=4,t=3$k0ddeo1femllnLIT5asCLQ$G1oQIZuRVJ+im/rXpdptpNgHwCy1pnZNi61KuhZ/O+0', 'Demo Editor', 'EDITOR', 1, '2026-10-12 09:10:49.578', '2026-10-09 09:32:33.290', '2026-10-12 09:10:49.579'),
('845ff2f7-c6d5-4ee0-b7f3-9e0166e39b65', 'admin@example.com', '$argon2id$v=19$m=65536,p=4,t=3$CEo5YcAXL32Jtlw5ZNeM1g$Q96cnF8A2sMP42i0R8ZAeaHxIbSpxz5Ki08KRG6GRMI', 'Super Admin', 'SUPER_ADMIN', 1, '2026-10-16 07:29:36.861', '2026-10-09 09:32:33.207', '2026-10-16 07:29:36.862'),
('ffa9cf52-bbf2-40b3-8bb8-380e50a0224b', 'admin@demo.test', '$argon2id$v=19$m=65536,p=4,t=3$k0ddeo1femllnLIT5asCLQ$G1oQIZuRVJ+im/rXpdptpNgHwCy1pnZNi61KuhZ/O+0', 'Demo Admin', 'ADMIN', 1, '2026-10-12 09:10:55.592', '2026-10-09 09:32:33.284', '2026-10-12 09:10:55.592');

-- _BlogCategoryToPost (1)
INSERT INTO `_BlogCategoryToPost` (`A`, `B`) VALUES
('0ddb423f-c776-4ba6-80a1-53f885e8fe52', '1df1b3dd-5cc7-40c6-a85c-8ff865c968a8');

-- _ProductToProductCategory (4)
INSERT INTO `_ProductToProductCategory` (`A`, `B`) VALUES
('42e67553-ac97-4299-9c88-4a64b2cf0c18', 'eade99ff-9d5d-44a3-8a4c-844b03ad02a3'),
('5c767023-e2c0-4ce9-9510-b5b9f4e0d03e', '030da11d-220a-4152-abca-16f88791efc6'),
('9de760f5-6e2e-4f94-b937-82dbda1f39d9', '92121282-9871-4290-86ca-43d6ebc3db55'),
('daef6062-9250-4872-bb3a-d2f14cae9ead', 'c19c6f46-b713-464f-9993-f911a6012c12');

SET FOREIGN_KEY_CHECKS=1;
