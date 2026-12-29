-- AlterTable
ALTER TABLE `product_categories` ADD COLUMN `showInFooter` BOOLEAN NOT NULL DEFAULT false;

-- Keep today's footer unchanged: every existing main category stays listed until the admin unticks it.
UPDATE `product_categories` SET `showInFooter` = true WHERE `parentId` IS NULL;
