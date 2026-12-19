-- Kont gwoup nan plan kont lan (menm chanjman ak `npx prisma db push`).
ALTER TABLE "ChartOfAccount" ADD COLUMN IF NOT EXISTS "isGroup" BOOLEAN NOT NULL DEFAULT false;
