# Testing
- **Unit (Vitest)** `npm test` — `tests/*.test.ts` (double-entry, WAC/COGS, landed cost, materials, statements, cash flow, aging, FX, depreciation, CSV, i18n). Pa bezwen baz done.
- **E2E (Playwright)** `e2e/*.spec.ts` — auth, pèmisyon pa wòl, POS, PO→resepsyon, rapò (bilan/balans/cash flow/aje), chanjman lang, ekspòt/import.
  1. `.env` + `npm run db:push && npm run db:permissions && npm run db:seed` (done demo; modpas `Demo@12345`, sèlman dev)
  2. `npm run e2e:install` (telechaje Chromium) epi `npm run e2e` (lanse `npm run dev` poukont li; oswa `E2E_BASE_URL=https://staging…`).
  Tès yo fòse lang Anglè (cookie `locale=en`) pou tèks yo estab. **Yo ekri ak validasyon sentaks (`playwright test --list`) men yo poko egzekite kont yon baz done reyèl: ajiste selektè yo si UI a chanje.**
