# Accounting operations (Depans, Dèt, Transfè, Byen)
Libs: `src/lib/finance.ts`, `src/lib/ledger.ts` · Actions: `src/actions/finance.ts` · Paj: `/dashboard/{expenses,debts,transfers,assets}`
**Kont finansye**: chak liy jounal ki touche yon kont kès/bank pote `financialAccountId`; balans yon kont = Σ debi − Σ kredi (nan deviz li). Done ki te egziste anvan v0.6 pa gen tag sa a (re-seed pou demo).
- **Depans**: `Dr 5100 / Cr kont finansye`. Kategori, filyal, dat, atachman (URL). **Apwobasyon**: si `expense_approval_threshold` (BusinessSetting, deviz prensipal) depase epi itilizatè a pa gen `expenses:approve`, depans lan rete `PENDING_APPROVAL` (pa gen antre kontab) + `Approval` + notifikasyon; apwobasyon an poste antre a. Anilasyon = reversal (`expenses:cancel`), pa efase.
- **Depans ki repete** (`RecurringExpense`): chak jou/semèn/mwa/ane; `Egzekite` oswa cron (`/api/cron/daily`) rat tout peryòd ki manke.
- **Dèt**: PAYABLE/RECEIVABLE, peman pasyèl/total, estati `UNPAID/PARTIALLY_PAID/PAID/OVERDUE/CANCELLED`. Kreyasyon ak yon kont finansye poste antre a (Dr kont / Cr 2000 oswa Dr 1100 / Cr kont); san kont = dèt ki deja anrejistre (opening). Peman: `Dr 2000 / Cr kont` (PAYABLE) oswa `Dr kont / Cr 1100` (RECEIVABLE). Overdue detekte pa `refreshOverdue` (lè w louvri paj la + cron) epi kreye notifikasyon.
- **Transfè**: `Dr destinasyon / Cr sous (montan + frè)`, frè = `Dr 5300`. Menm deviz sèlman (chanj deviz poko). Pa gen blokaj si balans pa sifi: gade kat balans yo.
- **Byen**: acquisition `Dr 1500 / Cr kont` (deviz prensipal). Amortisman `STRAIGHT_LINE` oswa `DECLINING_BALANCE` (double-declining), pa janm anba valè rezidyèl; `Kalkile amortisman` poste `Dr 5200 / Cr 1590` pou mwa ki poko anrejistre yo, `AssetDepreciation` kenbe istorik.

## Administrasyon kontablite (v1.1) — `/dashboard/accounting`
- **Plan kont**: kreye (kòd 2–12 karaktè inik, tip, paran menm tip), modifye non/paran (pa gen sik), efase sèlman si **pa itilize**, pa gen pitit, pa sistèm (1000, 1100, 1200, 2000, 3000, 4000, 5000, 5100… pwoteje). Balans chak kont montre.
- **Kont kès/bank** (kont finansye): kreye (deviz + kont kontab ASSET), aktive/dezaktive, balans pa deviz.
- **Kapital inisyal / balans ouvèti**: yon montan pa kont finansye + dèt inisyal opsyonèl → **yon sèl antre ekilibre** (`Dr kont / Cr 2000 / Cr 3000 kapital = aktif − dèt`, deviz etranje bezwen to). Kreye ranje `Debt` san doub antre.
- **Jounal**: lis 100 dènye antre (kalite, sous, liy), **antre manyèl/korektif** (liy sou kont kontab oswa kont kès/bank ki tag, deviz pa liy, verifye ekilibre sou sèvè), **renvèse** ak rezon (yon antre ki deja renvèse oswa ki se yon renvèsman pa ka renvèse ankò).
- **Peryòd finansye**: kreye (pa gen chevochman), **fèmen/re-ouvri** (`accounting:approve`, audit). Antre ki gen dat nan yon peryòd fèmen bloke (`postEntry`).
Tout aksyon nan `AuditLog`.
