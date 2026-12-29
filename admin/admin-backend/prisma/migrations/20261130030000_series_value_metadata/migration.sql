ALTER TABLE `attribute_values`
    ADD COLUMN `previewImage` TEXT NULL,
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true;
