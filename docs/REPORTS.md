# Rapò finansye
Paj: `/dashboard/reports` · `src/actions/reports.ts` · `src/lib/reports.ts` (fonksyon pi, teste).
- **Eta rezilta / P&L** (peryòd), **Bilan** (nan yon dat; rezilta peryòd la antre nan kapital pou ekilibre), **Balans verifikasyon**, **Gran liv / Relve kont** (balans ouvèti + balans kouran, 500 liy max).
- Filtè: dat, filyal, kont (GL). Itilizatè mare ak yon filyal toujou limite a filyal li.
- **Mòd deviz**: `HOME` = montan konvèti nan deviz prensipal; `SPLIT` = yon seksyon pa deviz orijinal (pa janm melanje deviz).
- Sous done = `JournalEntryLine` sèlman (double-entry). Chak rapò montre ✓/⚠ si li ekilibre. Ekspòte CSV (pèmisyon `reports:export`) ak Enprime/PDF navigatè.
- **Cash Flow** (`src/lib/cashflow.ts`, metòd dirèk): mouvman liy jounal ki gen `financialAccountId`, klase pa sous antre a — operasyonèl (resi kliyan, depans, peman founisè, ranbousman, frè), envestisman (acha byen), finansman (kapital, dèt). Renvèsman swiv sous orijinal la. Kès ouvèti + chanjman = kès fèmti, verifye kont balans kont yo (✓/⚠).
- **AP / AR (aje)** (`src/lib/subledgers.ts`): AP = PO (resevwa − peye) + dèt PAYABLE; AR = kòmand (total − peye) + dèt RECEIVABLE. Bwat: kouran, 1–30, 31–60, 61–90, 90+ jou depi dat limit (AR: depi dat kòmand lan). Yon tablo pa deviz.
- **Rejis byen**: kou, amortisman akimile, valè kontab.
Poko: rapò depans/revni dedye (done yo disponib nan Gran liv la ak P&L).

- **Rapò depans** (`EX`): pa kategori (kantite, total konvèti) + tandans pa mwa; sèlman depans `POSTED` (pa kont renvèse/rejte). **Rapò revni** (`RV`): matris kont revni × filyal (ak "Pa gen filyal"), pi bon atik/sèvis vann, pi bon kliyan. (`src/lib/reports2.ts`)
