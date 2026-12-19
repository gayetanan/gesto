# Authentication
Auth.js v5 (Credentials, JWT 8 h) · `src/lib/auth.ts` · pasword bcrypt (12) · `src/actions/account.ts`.
- **Rate limit** (`src/lib/ratelimit.ts`, nan memwa — pa enstans; itilize Redis/Upstash si w gen plizyè enstans): login 10/15 min pa email, chanjman modpas 5/15 min, reyinisyalizasyon 3/èdtan.
- **Chanje modpas** (`/dashboard/profile`): mande modpas aktyèl la; ≠ nouvo a. Bannyè si `mustChangePassword` (modpas tanporè).
- **Bliye modpas** (`/forgot-password` → `/reset-password`): token 32 byte o aza, **sèlman hash SHA-256 estoke** (`VerificationToken`), 2 èdtan, itilize yon sèl fwa. Repons toujou menm (pa enumerasyon kont). Imèl pa Resend (`RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`); san kle a, lyen an enprime nan log sèvè a (dev sèlman).
- **Envitasyon manm** (`/dashboard/members`): kite modpas la vid → itilizatè kreye ak modpas o aza inutilizab + lyen 72 èdtan (imèl oswa kopye lyen). Avèk modpas tanporè → `mustChangePassword`.

## 2FA (TOTP, v0.9)
`src/lib/totp.ts` (RFC 6238, SHA-1, 6 chif, ±1 etap; teste ak vektè RFC), `src/lib/crypto.ts` (sekrè chifre AES-256-GCM nan baz done a), `src/lib/twofa.ts` (kòd rekiperasyon: 8, **sèlman hash**, yon sèl itilizasyon).
Aktive nan `/dashboard/profile` (QR + kle, konfime ak yon kòd; kòd rekiperasyon parèt yon sèl fwa). Login 2 etap: `authPrecheck` (menm rate limit, menm mesaj erè) → kòd → `signIn`; `authorize` re-verifye tout bagay sou sèvè a. Dezaktive mande modpas + kòd. Admin ka reyinisyalize 2FA yon manm ki pèdi aparèy li (`/dashboard/members`, audit log).
Limit: pa gen pwoteksyon replay nan fenèt 30 s la; 2FA pa obligatwa (pa gen règ "egzije pou tout Admin" ankò).
Rate limit: `rateLimitAsync` itilize Upstash Redis (REST, fixed window) si `UPSTASH_REDIS_REST_URL/TOKEN` konfigire; sinon memwa.

## Politik 2FA (v1.0)
`/dashboard/members` → "Egzije 2FA": *Pa obligatwa* / *Admin sèlman* / *Tout manm* (`BusinessSetting require_2fa`, `src/lib/policy.ts`). Yon itilizatè ki dwe gen 2FA men ki poko gen l kapab sèlman wè `/dashboard/profile` (pou l aktive l) ak dekonekte.
