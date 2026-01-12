/*
  Warnings:

  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESSFUL', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('DISBURSEMENT', 'COLLECTION', 'REFUND');

-- DropTable
DROP TABLE "User";

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "externalId" TEXT,
    "type" "TransactionType" NOT NULL DEFAULT 'DISBURSEMENT',
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "usdcAmount" DECIMAL(18,6),
    "rwfAmount" DECIMAL(18,2) NOT NULL,
    "exchangeRate" DECIMAL(10,4),
    "feesRwf" DECIMAL(18,2),
    "recipientPhone" TEXT NOT NULL,
    "recipientName" TEXT,
    "payerMessage" TEXT,
    "payeeNote" TEXT,
    "momoTransactionId" TEXT,
    "statusReason" TEXT,
    "webhookReceived" BOOLEAN NOT NULL DEFAULT false,
    "webhookData" JSONB,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "lastCheckedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "userId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MomoApiToken" (
    "id" SERIAL NOT NULL,
    "productType" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "tokenType" TEXT NOT NULL DEFAULT 'Bearer',
    "expiresIn" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MomoApiToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "id" SERIAL NOT NULL,
    "fromCurrency" TEXT NOT NULL DEFAULT 'USDC',
    "toCurrency" TEXT NOT NULL DEFAULT 'RWF',
    "rate" DECIMAL(10,4) NOT NULL,
    "source" TEXT,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_referenceId_key" ON "Transaction"("referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_externalId_key" ON "Transaction"("externalId");

-- CreateIndex
CREATE INDEX "Transaction_status_idx" ON "Transaction"("status");

-- CreateIndex
CREATE INDEX "Transaction_recipientPhone_idx" ON "Transaction"("recipientPhone");

-- CreateIndex
CREATE INDEX "Transaction_createdAt_idx" ON "Transaction"("createdAt");

-- CreateIndex
CREATE INDEX "MomoApiToken_expiresAt_idx" ON "MomoApiToken"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "MomoApiToken_productType_key" ON "MomoApiToken"("productType");

-- CreateIndex
CREATE INDEX "ExchangeRate_fromCurrency_toCurrency_isActive_idx" ON "ExchangeRate"("fromCurrency", "toCurrency", "isActive");

-- CreateIndex
CREATE INDEX "ExchangeRate_validFrom_idx" ON "ExchangeRate"("validFrom");
