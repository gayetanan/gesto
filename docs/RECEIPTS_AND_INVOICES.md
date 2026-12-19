# Resi ak invoice (v1.4)
Tout dokiman vant yo soti nan **yon sèl chajè done** (`src/lib/documents.ts` → `loadSaleDocument`): antrepriz, filyal, kesye, kliyan, liy (deskripsyon, kantite, pri, rabè, total), sou-total, rabè, taks, total, peye, balans, istwa peman (dat, kont, referans), nòt. Li limite a antrepriz ak filyal moun nan. Pèmisyon: nenpòt nan `pos_product:print`, `pos_service:print`, `sales:print` (`getDocumentContext`).

## Resi tèmik 80 mm / 58 mm — `/dashboard/pos/receipt/[id]`
Logo, non, adrès/telefòn filyal, nimewo, dat, kesye, kliyan (+ imèl), atik ak pri inite/rabè, total, taks, istwa peman ak metòd, rete, mesaj anba. `@page` adapte ak gwosè papye a (80 oswa 58 mm, san maj). Lyen pou invoice Letter.

## Invoice pwofesyonèl Letter 8.5 × 11 — `/dashboard/sales/invoice/[id]`
Branding (logo, non, adrès, kontak, nimewo fiskal), **nimewo invoice** (`INV-` + nimewo kòmand lan), dat, **dat limit** (dat kòmand + jou ki nan paramèt yo), fakti pou (kliyan), tablo liy, sou-total/rabè/taks/total/peye/**balans**, istwa peman, nòt, **kondisyon**, **zòn siyati**. Bouton: **Enprime** (`@page letter`), **Telechaje PDF**, **Voye pa imèl**, lyen resi tèmik.
- **PDF** (`/api/documents/invoice/[id]`, `?inline=1` pou louvri l): jenere sou sèvè a ak `pdf-lib` (`src/lib/invoicepdf.ts`), Letter, plizyè paj ak tèt tablo repete, logo PNG/JPG (WEBP pa mete nan PDF), aksan Kreyòl/Fransè sipòte (karaktè ki pa nan Latin-1 vin `?`). Etikèt yo nan lang itilizatè a. Sesyon + pèmisyon obligatwa (403 sinon).
- **Imèl** (`emailInvoice`): PDF la atache, mesaj opsyonèl, adrès kliyan an pa default. Chak eseye anrejistre nan `EmailLog` (`SENT` / `FAILED` / `NOT_CONFIGURED`) epi parèt sou paj la; limit 60/èdtan pa antrepriz. San `RESEND_API_KEY` → mesaj klè pou telechaje PDF la epi voye l ou menm.

## Preferans enpresyon — `/dashboard/print-settings`
- **Pa default antrepriz** (`business:update`, `BusinessSetting doc_defaults`): dokiman apre vant (resi oswa invoice), gwosè papye (80 mm, 58 mm, Letter), enpresyon otomatik, montre logo / imèl kliyan / non kesye / istwa peman, non enprimant, mesaj anba resi, **jou pou dat limit**, nòt invoice, kondisyon, tèks siyati.
- **Pa kesye** (`CashierPreference`): menm opsyon enpresyon yo; sa li pa chanje swiv default la (`mergePrefs`, teste). Bouton "Itilize paramèt default yo".
- **Apre yon vant** POS: `/dashboard/sales/print/[id]` voye sou resi oswa invoice selon preferans lan, epi ouvri bwat enpresyon an otomatikman si "enpresyon otomatik" aktive. Paj sèvis la gen bouton pou toude dokiman yo.
- **Enprimant**: navigatè yo pa kite yon sit chwazi enprimant lan. Non an se yon rapèl; nan bwat enpresyon an chwazi enprimant lan yon fwa ak maj "Okenn" — navigatè a sonje l. Enpresyon silans san bwat ta mande yon ti aplikasyon lokal (pa fè).

## Limit
Pa gen modèl invoice pèsonalize (koulè/layout) — modèl `InvoiceTemplate` la pa itilize; pa gen taks otomatik (chan `tax` la egziste men POS pa kalkile l); nimewo invoice = nimewo kòmand (pa yon sekans separe); pa gen PDF pou resi tèmik.
