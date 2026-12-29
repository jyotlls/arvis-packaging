ALTER TABLE `users`
    ADD COLUMN `otpTrustedIpHash` CHAR(64) NULL,
    ADD COLUMN `otpTrustedUntil` DATETIME(3) NULL;
