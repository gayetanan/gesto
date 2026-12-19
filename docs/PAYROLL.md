# Payroll & anplwaye (v1.0)
`/dashboard/payroll` · `src/lib/payroll.ts` · pèmisyon `payroll:read|create|update|approve|cancel` (Admin + Accounting; **pa disponib pou manm mare ak yon filyal**).
- **Anplwaye**: kòd inik, non, pozisyon, filyal, dat anbòch, salè debaz, **retni %** (ONA/OFATMA/taks — pousantaj ou defini), aktif/inaktif.
- **Peman salè** (`PayrollRun`, yon pa mwa `YYYY-MM`): kreye → liy pou chak anplwaye aktif (anbòch ≤ fen mwa a). Bouyon: modifye **prim** ak **lòt retni** pa liy (net pa ka negatif). brit = debaz + prim; retni = brit × % ; net = brit − retni − lòt retni (`computeLine`, teste).
- **Anrejistre (akimile)**, yon antre pa filyal (rapò filyal yo pran salè yo): `Dr 5150 Salè / Cr 2100 Salè pou peye (net) / Cr 2200 Retni pou peye`. **Peye net**: `Dr 2100 / Cr kont finansye`. **Vire retni**: `Dr 2200 / Cr kont`. Renvèse sèlman si pa peye/vire (reversal, pa efase). Bouyon sèlman ka efase.
- **Fich peman** printable pa anplwaye. Tout aksyon nan `AuditLog`. Deviz prensipal sèlman.
Limit: pa gen kontribisyon patwon, konje/absans, ni deklarasyon fiskal otomatik; retni se yon pousantaj senp.
