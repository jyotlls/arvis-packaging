CREATE TABLE `login_codes` (
    `userId` VARCHAR(191) NOT NULL,
    `challengeId` VARCHAR(191) NOT NULL,
    `codeHash` CHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `attemptsLeft` INTEGER NOT NULL,

    UNIQUE INDEX `login_codes_challengeId_key` (`challengeId`),
    PRIMARY KEY (`userId`),
    CONSTRAINT `login_codes_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
