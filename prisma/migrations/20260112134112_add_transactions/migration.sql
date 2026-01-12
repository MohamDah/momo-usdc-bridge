/*
  Warnings:

  - The values [PROCESSING,EXPIRED] on the enum `TransactionStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `completedAt` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `exchangeRate` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `externalId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `feesRwf` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `lastCheckedAt` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `momoTransactionId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `payeeNote` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `payerMessage` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `recipientName` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `retryCount` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `rwfAmount` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `statusReason` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `usdcAmount` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `webhookData` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `webhookReceived` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the `ExchangeRate` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MomoApiToken` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `amount` to the `Transaction` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "TransactionStatus_new" AS ENUM ('PENDING', 'SUCCESSFUL', 'FAILED');
ALTER TABLE "public"."Transaction" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Transaction" ALTER COLUMN "status" TYPE "TransactionStatus_new" USING ("status"::text::"TransactionStatus_new");
ALTER TYPE "TransactionStatus" RENAME TO "TransactionStatus_old";
ALTER TYPE "TransactionStatus_new" RENAME TO "TransactionStatus";
DROP TYPE "public"."TransactionStatus_old";
ALTER TABLE "Transaction" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- DropIndex
DROP INDEX "Transaction_createdAt_idx";

-- DropIndex
DROP INDEX "Transaction_externalId_key";

-- AlterTable
ALTER TABLE "Transaction" DROP COLUMN "completedAt",
DROP COLUMN "exchangeRate",
DROP COLUMN "externalId",
DROP COLUMN "feesRwf",
DROP COLUMN "lastCheckedAt",
DROP COLUMN "momoTransactionId",
DROP COLUMN "payeeNote",
DROP COLUMN "payerMessage",
DROP COLUMN "recipientName",
DROP COLUMN "retryCount",
DROP COLUMN "rwfAmount",
DROP COLUMN "statusReason",
DROP COLUMN "type",
DROP COLUMN "usdcAmount",
DROP COLUMN "userId",
DROP COLUMN "webhookData",
DROP COLUMN "webhookReceived",
ADD COLUMN     "amount" DECIMAL(18,2) NOT NULL,
ADD COLUMN     "errorMessage" TEXT;

-- DropTable
DROP TABLE "ExchangeRate";

-- DropTable
DROP TABLE "MomoApiToken";

-- DropEnum
DROP TYPE "TransactionType";
