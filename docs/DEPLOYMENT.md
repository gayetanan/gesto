# Deployment (Vercel + Supabase)
## 1. Supabase
1. Nouvo pwojè → **Settings → Database**: kopye *Connection pooling* (pò 6543) kòm `DATABASE_URL` ak *Direct connection* (pò 5432) kòm `DIRECT_URL`. Si koneksyon an mande SSL, ajoute `?sslmode=require`.
2. **Storage** → kreye bucket **prive** `abc-attachments` (pa kòche "Public"). `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (Settings → API) rete **sèlman sou sèvè a**, pa janm `NEXT_PUBLIC_*`.
## 2. Baz done
- Premye fwa / dev: `npx prisma db push`. **Pwodiksyon**: kreye baseline youn fwa — `npx prisma migrate dev --name init` (lokal, kont yon baz vid) epi komit `prisma/migrations/`; apre sa chak deplwaman kouri `npx prisma migrate deploy`. Pa janm kouri `db push --accept-data-loss` sou pwodiksyon.
- `npm run db:permissions` **chak deplwaman** (`db:migrate:deploy` kouri l otomatikman): seed katalòg pèmisyon yo. San li, kreyasyon antrepriz echwe ak "Permission catalog is out of date".
- `npm run db:seed` **sèlman nan dev/staging** (modpas demo piblik; efase done XYZ).
- Premye itilizatè: `/register` → kreye antrepriz (premye manm lan vin Admin).
## 3. Vercel
1. Import repo; Framework = Next.js; Node 22. Build: `npm run build` (`postinstall` kouri `prisma generate`).
2. Variables (Production + Preview):
| Non | Obligatwa | Nòt |
|---|---|---|
| `DATABASE_URL`, `DIRECT_URL` | wi | pooler / dirèk |
| `AUTH_SECRET` | wi | `openssl rand -base64 32` |
| `APP_URL` | wi | `https://domèn-ou.com` (lyen imèl) |
| `CRON_SECRET` | wi | Vercel voye l otomatikman nan cron la |
| `RESEND_API_KEY`, `EMAIL_FROM` | rekòmande | imèl reyinisyalizasyon/envitasyon (verifye domèn nan Resend) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` | wi pou atachman | an pwodiksyon pa gen repli sou disk |
| `TOTP_ENCRYPTION_KEY` | rekòmande | chif 2FA; **pa chanje l apre** (sinon 2FA kase) |
| `UPSTASH_REDIS_REST_URL/TOKEN` | opsyonèl | rate limit distribiye (plizyè enstans) |
3. `vercel.json` pwograme `/api/cron/daily` chak jou 06:00 UTC (depans ki repete, dèt an reta, stock ba). Tès: `curl -H "Authorization: Bearer $CRON_SECRET" https://…/api/cron/daily`.
4. Monitè: `GET /api/health` → `{"ok":true}` (503 si baz la pa disponib).
## 4. Anvan lanse
- [ ] `AUTH_SECRET`/kle yo inik pou pwodiksyon; `.env` pa nan git · [ ] bucket prive · [ ] domèn Resend verifye · [ ] baseline migrasyon + sovgad Supabase (PITR) · [ ] seed pa kouri · [ ] aktive 2FA pou Admin yo · [ ] teste `/api/export/*` ak `/api/attachments/*` san sesyon (dwe 403) · [ ] `npm run e2e` sou staging (`E2E_BASE_URL`).
CI: `.github/workflows/ci.yml` (tsc, tès, build; job e2e ak Postgres 16 — pa teste ankò, ajiste si nesesè).
## 5. Limit konnen
Headers sekirite (HSTS, X-Frame-Options, nosniff…) aktive nan `next.config.ts`; **CSP** poko (mande nonces pou script Next). Rate limit nan memwa sof si Upstash konfigire. Sovgad/PITR se responsablite Supabase.

## v1.0 — CSP, migrasyon, fèmti mwa
- **CSP**: `CSP_MODE` = (vid → Report-Only) | `enforce`. Rekòmandasyon: staging Report-Only → verifye konsòl → `enforce` an pwodiksyon.
- **Migrasyon baseline** (nan yon machin ki gen entènèt, paske Prisma bezwen motè schema li): `npm run db:baseline` kreye `prisma/migrations/0_init` (komit li). Baz ki egziste deja: `npx prisma migrate resolve --applied 0_init`; baz vid: `npm run db:migrate:deploy`. Apre sa chak chanjman schema = `npx prisma migrate dev --name …` lokal + `migrate deploy` nan CI/Vercel. **Mwen pa t kapab jenere SQL la nan anviwònman mwen** (motè a pa telechajab la) — se etap ou dwe fè.
- **Fèmti mwa otomatik**: nan Currency, aktive "Travay fen mwa otomatik"; cron la (chak 1ye, 06:00 UTC) fè revalorizasyon + amortisman jiska dènye jou mwa anvan an. Tès manyèl: `GET /api/cron/daily?force=month-end` (ak `Authorization: Bearer $CRON_SECRET`). Peryòd fèmen (`FinancialPeriod.closed`) bloke antre yo: erè a parèt nan repons cron la.
- Cron an plis: retry webhook, `syncSystemRoles`.

## Imèl (v1.7)
Global: `RESEND_API_KEY` + `EMAIL_FROM`, oswa `SMTP_URL` + `EMAIL_FROM`. Chak antrepriz ka mete pwòp founisè li nan Paramèt → Imèl. Fòk gen omwen youn pou reyinisyalizasyon modpas.

## Pèmisyon (v1.7.2)
Katalòg `Permission` la pa kreye pandan rekèt yo ankò (kreyasyon antrepriz te depase delè tranzaksyon an). Li seed eksplisitman:
1. Ajoute modil la nan `MODULES` (oswa aksyon an nan `ACTIONS`) nan `src/lib/rbac.ts`, epi ajiste `DEFAULT_ROLES` si wòl sistèm yo dwe genyen l.
2. Deplwaye, epi kouri `npm run db:permissions` (oswa `npm run db:migrate:deploy`, ki kouri l apre migrasyon yo).
3. Script la: ajoute kòd ki manke yo (yon sèl `INSERT … ON CONFLICT DO NOTHING`), bay wòl sistèm tout antrepriz ki egziste nouvo pèmisyon yo, epi **rapòte** kòd ki nan baz la men ki pa nan kòd la ankò (li pa efase yo).
