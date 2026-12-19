-- AlterTable
ALTER TABLE "Debt" ADD COLUMN     "paid" DECIMAL(18,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'POSTED';

-- AlterTable
ALTER TABLE "JournalEntryLine" ADD COLUMN     "financialAccountId" TEXT;

-- CreateTable
CREATE TABLE "RecurringExpense" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "branchId" TEXT,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "financialAccountId" TEXT NOT NULL,
    "description" TEXT,
    "frequency" TEXT NOT NULL,
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "RecurringExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurrencyExchange" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "sourceAccountId" TEXT NOT NULL,
    "destAccountId" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "destAmount" DECIMAL(18,2) NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,
    "fee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "fxDifference" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "reference" TEXT,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "CurrencyExchange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecurringExpense_businessId_nextRunAt_idx" ON "RecurringExpense"("businessId", "nextRunAt");

-- CreateIndex
CREATE INDEX "CurrencyExchange_businessId_date_idx" ON "CurrencyExchange"("businessId", "date");

-- CreateIndex
CREATE INDEX "JournalEntryLine_financialAccountId_idx" ON "JournalEntryLine"("financialAccountId");
