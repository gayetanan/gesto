# Installation (dev)
**Egzijans**: Node ≥ 22.12, npm, yon baz PostgreSQL (Supabase oswa lokal).
1. `npm install` (kouri `prisma generate` otomatikman; nouvo pake: exceljs, qrcode…).
2. `cp .env.example .env` epi ranpli: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `APP_URL=http://localhost:3000`, `CRON_SECRET`. (Opsyonèl: `RESEND_API_KEY`, `SUPABASE_*`, `UPSTASH_*`, `TOTP_ENCRYPTION_KEY`, `CSP_MODE`.)
3. `npx prisma db push` (kreye/mete ajou tab yo) epi `npm run db:permissions` (seed katalòg pèmisyon yo — obligatwa avan kreye yon antrepriz).
4. **Opsyon A – done demo**: `npm run db:seed` → antrepriz **XYZ Enterprise** (gade SEED_DATA.md). **Opsyon B – antrepriz vid**: pa kouri seed; ale sou `/register` → `/login` → fòm kreyasyon antrepriz la (`/onboarding`).
5. `npm run dev` → http://localhost:3000 · tès: `npm test` · E2E: `npm run e2e:install && npm run e2e`.
**Mete ajou yon vèsyon**: ranplase fichye yo (kenbe `.env`), `npm install && npx prisma generate && npx prisma db push && npm run db:permissions`. `db:permissions` ajoute nouvo pèmisyon yo nan katalòg la epi bay yo wòl sistèm antrepriz ki egziste deja.
**Pwoblèm komen**: `... does not exist in the current database` / `Property 'x' does not exist` = bliye `prisma generate` oswa `db push`. Erè koneksyon Supabase = tcheke `DIRECT_URL` (pò 5432) vs `DATABASE_URL` (pooler 6543) ak `?sslmode=require`.
