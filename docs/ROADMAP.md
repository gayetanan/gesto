# Eta pwojè a (onètman)
## FÈT – Modil 16 (v1.7): Twa limit yo rezoud
UI migre nèt sou shadcn/ui · paj peman taks sou vant (`/dashboard/tax`) ak apwobasyon · konfigirasyon imèl pa antrepriz (SMTP/Resend) ak tès.

## FÈT – Modil 15 (v1.6): Twou yo ranpli
shadcn/ui (Dialog, Badge, Button, Table…) + TanStack Table (tri, pajinasyon) pou tout lis yo · foto pwodui · taks sou vant (2300) ak retou konsistan · katalòg sèvis (filyal, dire, kalite pri, taksab) · rezime notifikasyon pa imèl · notifikasyon peman kliyan · konte stock fizik.

## FÈT – Modil 14 (v1.5): Bwat apwobasyon santral
Politik (retou, ranbousman sèvis, anilasyon, ajisteman stock + sèy, antre manyèl/renvèsman, sèy PO ak depans) · demann verifye ak dry run · re-jwe lè apwouve · rejte · retire · notifikasyon · badge sidebar.

## FÈT – Modil 13 (v1.4): Dokiman
Invoice Letter + PDF (pdf-lib) + imèl ak PDF atache + EmailLog · resi 80/58 mm ak preferans · preferans enpresyon antrepriz + kesye · apre vant: resi oswa invoice + enpresyon otomatik.

## FÈT – Modil 12 (v1.3): Envantè anplis
Varyasyon pwodui (konbinezon → pwodui lye) · modifye pwodui · jesyon depo (default, aktif, valè) · seleksyonè depo · transfè ant depo nan menm filyal · istwa mouvman stock + ekspòtasyon.

## FÈT – Modil 11 (v1.2): Onboarding konplè
Enskripsyon → koneksyon otomatik → etap 1 (pwofil) → etap 2 (filyal + to echanj) → dashboard · redireksyon san antrepriz · rate limit enskripsyon.

## FÈT – Modil 10 (v1.1)
Onboarding (`/onboarding`) · paramèt antrepriz + logo · business/branch switcher · checklist · administrasyon kontablite (plan kont, kont kès/bank, kapital inisyal, jounal manyèl + renvèsman, peryòd) · kliyan · founisè · rekizisyon → PO · jounal odit · INSTALLATION/DATABASE/SEED_DATA docs.

## KI RETE: egzekite sou yon vrè baz.

## FÈT – Modil 9 (v1.0)
2FA obligatwa (politik) · CSP ak nonce (Report-Only → enforce) · script baseline migrasyon · fèmti mwa otomatik (revalorizasyon + amortisman) · Payroll (anplwaye, peman salè, fich peman) · API piblik v1 + OpenAPI + kle ak scopes · webhooks siyen + retry + SSRF guard · sync wòl sistèm.

## FÈT – Modil 8 (v0.9)
2FA TOTP + kòd rekiperasyon · rate limit distribiye (Upstash) · revalorizasyon AP/AR · ranbousman liy sèvis · dashboards pa wòl (+ grafik) · deplwaman: Vercel cron, /api/health, headers sekirite, CI, gid.

## FÈT – Modil 7 (v0.8)
Chanje modpas / bliye modpas / envitasyon pa lyen · atachman reyèl (Supabase Storage) · revalorizasyon deviz · rapò depans + revni · retou founisè · rate limiting.

## FÈT – Modil 6: Kalite + Rapò + Ekip (v0.7)
Tès Playwright (18) · Cash Flow, AP/AR aje, rejis byen · chanj deviz + to manyèl + FX gain/pèt · UI manm/filyal/wòl pèsonalize · tradiksyon konplè UI (3 lang, ~270 kle).

## FÈT – Modil 5: Finans + Avanse (v0.6)
Depans (apwobasyon, repete) · Dèt AP/AR · Transfè + balans kont · Byen + amortisman · Rapò filyal · Retou/Ranbousman · Notifikasyon + cron · Import/Export CSV/Excel · i18n EN/FR/HT (pasyèl).

## FÈT – Modil 4: POS Sèvis + Rapò finansye (v0.5)
Catalog sèvis ak materyèl (fiks/varyab/manyèl) · invoice QuickBooks-style · rezèvasyon/konsomasyon materyèl · COGS sèvis · workflow estati · rentabilite · anilasyon ak reversal · P&L, Bilan, Balans verifikasyon, Gran liv · mòd HOME/SPLIT · CSV.

## FÈT – Modil 3: Purchasing (v0.4)
Supplier · PO (workflow + apwobasyon) · Goods Receipt (bouyon/valide, pasyèl) · depans acha + landed cost · peman founisè (cash/kredi, pasyèl) · tès allocation.

## FÈT – Modil 2: POS Pwodui + Envantè (v0.3)
POS pwodui konplè (barcode, panye, rabè ak pèmisyon, peman pasyèl, resi 80mm) · Envantè (kreyasyon pwodui, antre, ajisteman, transfè, alèt stock ba, valè stock) · layout ak sidebar · tès WAC/COGS.

## FÈT (fondasyon ki mache nan kòd)
Schema DB konplè · Auth (enskripsyon/login) · Kreyasyon antrepriz + bootstrap · RBAC/pèmisyon · Double-entry + reversal + peryòd fèmen · Kapital inisyal · Inventè (WAC, reservation, COGS) · Kòmand konbine + peman pasyèl · Seed XYZ · Test kontablite · Dashboard debaz.
## POU KONTINYE (UI/CRUD ki poko konstwi)
Ekran CRUD pou: depans, dèt, transfè, byen/amortisman, rapò (Balance Sheet, Income Statement…), varyasyon pwodui/import, rekizisyon, retou founisè, sèvis, POS sèvis, resi 80mm/invoice Letter/PDF, filyal, apwobasyon, notifikasyon, audit UI, import/export CSV/Excel, i18n (EN/FR/HT), email Resend, tès Playwright. Fonksyon sèvis yo (`src/lib`) deja pare pou ekran sa yo rele yo.
Dokiman ki rete (INVENTORY.md, SALES.md, elatriye) dwe ekri pandan chak modil fini.
