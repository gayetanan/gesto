# Purchasing – PO & Goods Receipt
Paj: `/dashboard/purchasing`, `/dashboard/purchasing/[id]` · Actions: `src/actions/purchasing.ts` · Service: `src/lib/purchasing.ts`

## Workflow PO
`DRAFT → PENDING_APPROVAL → APPROVED → ORDERED → PARTIALLY_RECEIVED → RECEIVED` (ak `CANCELLED`).
Pèmisyon: `purchasing:create|update|approve|cancel|read`. Apwobasyon kreye yon ranje `Approval` + `AuditLog`.
Anilasyon bloke si gen resepsyon, peman oswa depans (itilize antre korektif). PO pa edite: anile epi re-kreye.
Filyal: itilizatè mare ak yon filyal wè sèlman PO depo filyal li (`PurchaseOrder.branchId`).

## Goods Receipt
- `createReceipt` kreye yon **bouyon** (`GR-xxxxxx`), **pa gen efè sou stock**. Kantite pa ka depase sa ki rete.
- `validateReceipt` se **sèl moman stock ogmante** (`stockIn`, Weighted Average Cost) epi pwodui antre kontab:
  `Dr 1200 Inventory (machandiz + depans alokasyon) / Cr 2000 Accounts Payable (machandiz) / Cr 1250 Goods in Transit (depans)`.
- Resepsyon an pati sipòte; PO pase `PARTIALLY_RECEIVED` epi `RECEIVED` lè tout liy yo konplè.

## Depans acha → vrè pri akizisyon (landed cost)
`addExpense`: peye kounye a → `Dr 1250 / Cr kès-bank`. Lè resepsyon valide, pati depans ki poko alokasyon an repati pro-rata valè
(`allocateExtra`; egzak sou dènye resepsyon an, depans ajoute an reta ale sou rès la) epi li antre nan kou mwayen pwodui a.

## Peman founisè
`payPurchaseOrder` (total oswa pasyèl): `Dr 2000 / Cr kont finansye`. Kont lan dwe gen menm deviz ak PO a. **Cash**: peman dwe kouvri resepsyon an anvan validasyon;
**Kredi**: peye pita (dat limit sou PO a). Dèt = valè resevwa − peye; modil Debts ap konekte ak sa pita.

## Deviz
PO kapab nan nenpòt deviz antrepriz la. Antre kontab yo itilize dènye to echanj la (`latestRate`); kou stock la konvèti nan deviz prensipal la.
Pa gen kalkil gain/pèt echanj sou peman ankò. Kont 1250 kreye otomatikman si li pa egziste.

## Retou founisè (v0.8)
`src/lib/purchasereturn.ts` · pèmisyon `purchasing:refund` · seksyon "Retou founisè" nan paj PO a (PO `PARTIALLY_RECEIVED`/`RECEIVED`).
Kantite retounen ≤ resevwa − deja retounen. Stock soti nan kou li (`stockOut`; refize si deja vann), `Dr 2000 (pri PO) / Cr 1200 (kou stock)`, diferans → `5500 Purchase Price Variance`. `receivedValue` bese (dèt la bese). Si PO a te depase peye, ranbousman founisè opsyonèl: `Dr kont finansye / Cr 2000` (ranje peman negatif `REFUND`).

## Rekizisyon (v1.1) — `/dashboard/requisitions`
`REQ-xxxxxx`: depo + atik/kantite → `OPEN` → **Apwouve/Rejte** (`purchasing:approve`) → **Konvèti an PO** (founisè, deviz, kredi/cash): kreye yon PO **bouyon** ak kou = pri acha pwodui a (ajiste anvan kòmande), rekizisyon vin `CONVERTED` ak lyen PO a.
