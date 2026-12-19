-- Kont kès/bank pa filyal (menm chanjman ak `npx prisma db push`).
-- branchId NULL = kont pataje pa tout filyal yo; ranpli = kès yon sèl filyal.
ALTER TABLE "FinancialAccount" ADD COLUMN IF NOT EXISTS "branchId" TEXT;
CREATE INDEX IF NOT EXISTS "FinancialAccount_businessId_branchId_idx" ON "FinancialAccount"("businessId", "branchId");
