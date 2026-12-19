# ABC – One Platform. Complete Business Control.
ERP & kontablite multi-tenant (Next.js 16, React 19, TypeScript 7, Tailwind 4, Prisma 7, Supabase PostgreSQL, Auth.js v5, Zod 4).

## Demarraj rapid
1. `cp .env.example .env` epi ranpli `DATABASE_URL`, `DIRECT_URL` (Supabase) ak `AUTH_SECRET`.
2. `npm install` (Node >= 22.12; li kouri `prisma generate` otomatikman)
3. `npm run db:push` (kreye tab yo), `npm run db:permissions` (katalòg pèmisyon) epi `npm run db:seed` (antrepriz demo **XYZ Enterprise**)
4. `npm run dev` → http://localhost:3000
5. Login demo (SÈLMAN DEV): `admin@xyz.test` / `Demo@12345` (menm modpas pou lòt itilizatè yo: accounting@, purchasing@, cashier1@, cashier2@, service1@, service2@, manager.delmas@, manager.pv@ — `@xyz.test`)
6. `npm test` pou tès yo.

Gade `docs/` pou achitekti, sekirite, ak eta pwojè a (ROADMAP).

## Vèsyon (nov 2026)
next 16.4.5 · react 19.3.1 · typescript 7.0.2 · tailwindcss 4.3.4 · prisma/@prisma/client 7.10.1 (+ adapter-pg) · next-auth 5.0.0-beta.32 (Auth.js v5 poko stab) · zod 4.6.7 · react-hook-form 7.91 · @hookform/resolvers 7.0.3 · recharts 3.10 · @tanstack/react-table 9.3 · resend 6.37 · vitest 5.1 · playwright 1.65.
Nòt: Prisma 7 pa chaje `.env` poukont li; `prisma.config.ts` ak `src/lib/db.ts` itilize `dotenv` ak adapter `pg`. Kliyan jenere a nan `src/generated/prisma`.

## Modil disponib
- POS Pwodui: `/dashboard/pos` (cashier1@xyz.test pa gen rabè; admin@xyz.test wi)
- Envantè: `/dashboard/inventory`
- Acha: `/dashboard/purchasing` (PO, Goods Receipt, peman, depans)
- POS Sèvis: `/dashboard/services` (service1@xyz.test) · Rapò: `/dashboard/reports` (accounting@xyz.test)
- Finans: `/dashboard/{expenses,debts,transfers,assets,refunds,branches}` · `/dashboard/data` (import/export) · `/dashboard/notifications`
- **Lè w mete ajou:** `npx prisma generate && npx prisma db push` (schema chanje), epi `npm install` (nouvo pake `exceljs`). `.env`: ajoute `CRON_SECRET`.
- Chanj deviz: `/dashboard/currency` · Ekip/wòl: `/dashboard/members` · Rapò: P&L, Bilan, Cash Flow, AP/AR, Byen, Balans, Gran liv
- Tès: `npm test` (unit) · `npm run e2e:install && npm run e2e` (Playwright, bezwen baz done seed)
- **Lè w mete ajou:** `npm install && npx prisma generate && npx prisma db push` (nouvo tab `CurrencyExchange`).
- Pwofil/modpas: `/dashboard/profile`, `/forgot-password` · Atachman 📎 (depans, dèt, PO, sèvis) · Revalorizasyon: `/dashboard/currency` · Retou founisè: nan paj PO
- **Lè w mete ajou:** `npm install && npx prisma generate && npx prisma db push`; nan `.env` ajoute `APP_URL`, `EMAIL_FROM`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` (kreye bucket **prive** a).
- Dashboard pa wòl · 2FA (`/dashboard/profile`) · Ranbousman liy sèvis (paj sèvis) · **Deplwaman: `docs/DEPLOYMENT.md`**
- **Lè w mete ajou:** `npm install && npx prisma generate && npx prisma db push` (nouvo kolòn 2FA sou `User`). Nouvo env: `TOTP_ENCRYPTION_KEY`, `UPSTASH_REDIS_REST_URL/TOKEN` (opsyonèl).
Pwochen: 2FA obligatwa pou Admin, CSP, migrasyon Prisma baseline, revalorizasyon peryòd otomatik, modil Payroll/anplwaye, API piblik + webhooks.

## v1.1
- Nouvo itilizatè → `/onboarding` · Paramèt `/dashboard/settings` · Kontablite `/dashboard/accounting` · Kliyan/Founisè/Rekizisyon/Odit
- **Lè w mete ajou:** `npm install && npx prisma generate && npx prisma db push` (kolòn nouvo sou `PurchaseRequisition`). Gade `docs/INSTALLATION.md`, `docs/ONBOARDING.md`.

## v1.2 — Onboarding
Nouvo itilizatè: `/register` → `/onboarding` (pwofil) → `/onboarding/setup` (filyal + to) → dashboard. Pa gen chanjman schema: `npm install` sifi (pa bezwen `db push`). Gade `docs/ONBOARDING.md`.

## v1.3 — Envantè anplis
Varyasyon pwodui, `/dashboard/warehouses`, `/dashboard/inventory/history`. **Schema chanje**: `npm install && npx prisma generate && npx prisma db push`. Gade `docs/INVENTORY.md`.

## v1.4 — Resi ak invoice
Invoice Letter `/dashboard/sales/invoice/[id]` (Enprime, PDF, Imèl) · preferans `/dashboard/print-settings`. **Mete ajou:** `npm install` (nouvo pake `pdf-lib`) `&& npx prisma generate && npx prisma db push` (kolòn nouvo sou `EmailLog`). Imèl mande `RESEND_API_KEY` + `EMAIL_FROM`. Gade `docs/RECEIPTS_AND_INVOICES.md`.

## v1.5 — Apwobasyon
Bwat apwobasyon `/dashboard/approvals` + politik. **Mete ajou:** `npm install && npx prisma generate && npx prisma db push` (kolòn nouvo sou `Approval`). Gade `docs/APPROVALS.md`.

## v1.6 — Twou yo ranpli
shadcn/ui + TanStack Table, foto pwodui, taks sou vant, katalòg sèvis, rezime imèl, konte stock. **Mete ajou:** `npm install` (nouvo pake Radix, cva, tailwind-merge) `&& npx prisma generate && npx prisma db push` (kolòn nouvo: `Product.taxable`, `Service.taxable/branchIds`, `OrderItem.tax`). Gade `docs/UI.md`.

## v1.7 — Twa limit yo rezoud
1. **UI:** tout ansyen modal/tablo (POS, envantè, PO, konte stock, kontablite, manm, rapò, sèvis) sou shadcn/ui (Dialog + Table); `window.prompt` ranplase pa yon Dialog (`src/components/prompt.tsx`).
2. **Peman taks sou vant:** paj `/dashboard/tax` — taks dwe (kont 2300), detay pa mwa, peye ak yon klik (Dr 2300 / Cr bank), apwobasyon `TAX_REMITTANCE` si politik la mande l.
3. **Imèl pa antrepriz:** Paramèt → Imèl (SMTP oswa Resend, sekrè chifre, bouton tès). `.env` (`RESEND_API_KEY` oswa `SMTP_URL`) rete opsyonèl kòm rezèv.
**Mete ajou:** `npm install` (nouvo pake `nodemailer` 8.x, konpatib ak next-auth) `&& npx prisma generate` — pa gen chanjman schema.
Chak fonksyon nan `src` gen yon kòmantè `/** … */` ki esplike objektif li.

