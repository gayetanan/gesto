# Currency management
`/dashboard/currency` · `src/lib/exchange.ts`, `src/lib/accounting.ts` (`latestRate`).
- **To echanj manyèl** (`ExchangeRate`, istorik pa dat): Accounting anrejistre yo; chak antre kenbe `rate`, montan orijinal ak konvèti pou ansyen tranzaksyon pa chanje. `latestRate` itilize to a dirèkteman oswa envès li (1/to).
- **Chanj deviz** (`CurrencyExchange`): de kont finansye ak deviz diferan, montan + to **manyèl** (+ frè). Antre: `Dr destinasyon / Cr sous (+frè)`; diferans ant to ou antre a ak to sistèm nan ale nan **4200 FX Gain** oswa **5400 FX Loss** (`fxDifference`, teste).
- **Mòd rapò**: HOME (konvèti) / SPLIT (pa deviz orijinal) — gade REPORTS.md.
- Limit: pa gen revalorizasyon kont an deviz etranje nan fen peryòd; peman an deviz pa kalkile gain/pèt reyalize.

## Revalorizasyon (v0.8)
`src/lib/revaluation.ts` · seksyon sou `/dashboard/currency`. Pou chak kont kès/bank an deviz etranje: valè sib = balans (deviz) × to nan dat la; ajisteman = sib − valè ki deja anrejistre (tag + revalorizasyon anvan yo). Gen → `Dr kont / Cr 4200`, pèt → `Dr 5400 / Cr kont`, sous `REVALUATION` (liy ki pa tag ak `financialAccountId`, kidonk balans kont yo pa chanje). **Idempotan**: dezyèm kouri sou menm to a = 0. Previzyon anvan anrejistreman. Poko: revalorizasyon AP/AR an deviz.

## Revalorizasyon AP/AR (v0.9)
Anplis kès/bank: **dèt founisè (2000)** ak **kreyans (1100)** an deviz etranje. Balans deviz = Σ liy ki gen deviz sa a; valè anrejistre = konvèti + revalorizasyon anvan (`sourceId` = `AP:USD` / `AR:USD`). Kreyans monte = gen; dèt monte = pèt (`revalEffect`, teste). Menm règ idanpotan.
