ALTER TABLE `products`
    ADD COLUMN `productNumber` INTEGER NOT NULL AUTO_INCREMENT,
    ADD UNIQUE INDEX `products_productNumber_key` (`productNumber`),
    ADD COLUMN `mainImages` JSON NOT NULL DEFAULT ('[]'),
    ADD COLUMN `previewImage` TEXT NULL;
