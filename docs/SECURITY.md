# Security checklist
Server-side: chak action rele `getRequestContext("modil:aksyon")` (RBAC) epi filtre pa `businessId` (+ `branchId`); validasyon Zod; tranzaksyon DB pou tout operasyon finansye; pa efase tranzaksyon valide (reversal); peryòd fèmen bloke; audit log.
- **Auth**: gade AUTHENTICATION.md. **CSV**: pwoteksyon injection (`'` devan `= + - @`).
- **Atachman** (`src/lib/uploads.ts`, `storage.ts`, `/api/attachments/[id]`): limit 5 MB; tip detekte pa **magic bytes** (PDF/PNG/JPEG/WEBP), pa MIME navigatè a; kle o aza `businessId/uuid.ext`; bucket Supabase **prive** (service role sèlman sou sèvè); telechajman pase pa wout ki verifye sesyon + tenant + `modil:read`; `nosniff`, `no-store`. San Supabase: `./.uploads` (dev sèlman, refize an pwodiksyon).
- **Poko**: CSRF dedye (Server Actions Next.js gen pwoteksyon orijin), 2FA, scan viris sou fichye, rate limit distribiye.

## v1.0 additions
- **CSP** (`src/proxy.ts`, `src/lib/csp.ts`): nonce pa requèt + `strict-dynamic`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`. **Default = Report-Only**; gade konsòl navigatè a sou staging, epi mete `CSP_MODE=enforce`. `style-src` toujou gen `'unsafe-inline'` (Tailwind/Recharts).
- **2FA obligatwa** (`require_2fa`: off / admin / all): `getRequestContext` bloke ak `TWOFA_REQUIRED` epi UI a voye itilizatè a sou `/dashboard/profile` pou li aktive l; wout API yo retounen 403.
- **API/webhooks**: gade `docs/API.md` (kle hash, scopes, rate limit, siyati HMAC, SSRF guard).
- **Wòl sistèm**: `syncSystemRoles` ajoute nouvo pèmisyon (pa egz. `payroll:*`) sou wòl entegre antrepriz ki deja egziste (layout, cron, `npm run roles:sync`); li pa janm retire pèmisyon.
