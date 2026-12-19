# Sales – Retou & Ranbousman
Paj `/dashboard/refunds` · `src/lib/refunds.ts` · pèmisyon `sales:refund` (Admin pa default).
Chache kòmand pa nimewo → chwazi liy pwodui ak kantite (pa ka depase sa ki vann − sa ki deja retounen) → `Remèt nan stock` pa liy.
- Antre retou: `Dr 4000 / Cr 1100` (valè nèt, rabè kòmand lan pwoporsyonèl). Si remèt nan stock: `stockIn` ak kou orijinal la + `Dr 1200 / Cr 5000`. San restock: pèt rete nan COGS.
- Ranbousman cash: maksimòm = peye − nouvo total; `Dr 1100 / Cr kont finansye` + ranje `Refund`. Kòmand lan ajiste (total, peye, estati; `REFUNDED` si tout retounen).
- Sèlman liy pwodui. Sèvis: anile kòmand sèvis la (SERVICES.md). Tout bagay nan `SalesReturn`/`Refund`/`AuditLog`.

## Taks sou vant (v1.6)
Paramèt (`/dashboard/settings` → Taks sou vant, `BusinessSetting tax`): aktive, non (egz. TCA), to %. Chak pwodui/sèvis gen **Taksab** (default wi). `computeTax` (`src/lib/tax.ts`, teste): rabè kòmand lan repati pwopòsyonèl sou liy yo, taks sou liy taksab yo, awondi pa liy (`OrderItem.tax`). Antre: `Dr 1100 total / Cr 4000·4100 revni / Dr 4000 rabè / Cr 2300 Taks pou peye`. Retou ak ranbousman sèvis renvèse revni apre rabè (`Dr 4000/4100`) + taks ki te kolekte sou inite sa yo (`Dr 2300`); total, rabè ak taks kòmand lan rete konsistan sou plizyè retou. Peye taks la: antre manyèl `Dr 2300 / Cr bank`. Default: dezaktive (konpòtman anvan an).

## Peman taks sou vant (v1.7)
`/dashboard/tax`: balans kont 2300, kolekte/retounen/peye pa mwa, istorik peman. Peye = antre `TAX_REMITTANCE` Dr 2300 / Cr kont bank/kès (deviz prensipal, pa plis pase sa ki dwe). Si politik apwobasyon `financialCorrections` aktif epi itilizatè a pa gen `accounting:approve`, li ale nan bwat apwobasyon.
