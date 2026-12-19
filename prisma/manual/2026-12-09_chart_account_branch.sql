-- Gwoup/kont kès pa filyal (menm chanjman ak `npx prisma db push`).
-- branchId NULL = tout filyal yo (oswa eritye gwoup paran an); ranpli = filyal sa a sèlman.
ALTER TABLE "ChartOfAccount" ADD COLUMN IF NOT EXISTS "branchId" TEXT;
CREATE INDEX IF NOT EXISTS "ChartOfAccount_businessId_branchId_idx" ON "ChartOfAccount"("businessId", "branchId");
