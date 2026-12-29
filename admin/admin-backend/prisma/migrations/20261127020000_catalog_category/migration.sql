ALTER TABLE `catalogs`
  ADD COLUMN `categoryId` VARCHAR(191) NULL,
  ADD INDEX `catalogs_categoryId_idx` (`categoryId`),
  ADD CONSTRAINT `catalogs_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `product_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
