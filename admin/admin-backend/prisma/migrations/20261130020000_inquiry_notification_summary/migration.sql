ALTER TABLE `inquiries`
    ADD COLUMN `emailStatus` ENUM('PENDING', 'SUCCESS', 'FAILED') NULL,
    ADD COLUMN `emailResponse` JSON NULL,
    ADD COLUMN `smsStatus` ENUM('PENDING', 'SUCCESS', 'FAILED') NULL,
    ADD COLUMN `smsResponse` JSON NULL;
