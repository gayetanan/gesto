# POS Pwodui
Paj: `/dashboard/pos` · Resi: `/dashboard/pos/receipt/[id]` (80mm, `window.print()`) · Actions: `src/actions/pos.ts`
- Katalòg, rechèch, **eskanè barcode** (tape kòd + Enter, matche barcode oswa SKU), filtè kategori, panye (+/−), kliyan (kreyasyon rapid), peman **total oswa pasyèl** (plizyè kont/metòd), UI tactile.
- `checkout` se yon sèl tranzaksyon DB: pri li nan DB (pa nan kliyan), `createOrder` (stock ↓, antre Dr 1100/Cr 4000, COGS Dr 5000/Cr 1200) epi `addPayment` pou chak peman (Dr kès-bank/Cr 1100).
- **Rabè** mande pèmisyon `pos_product:update` (verifye sou sèvè a ak nan UI).
- Pèmisyon: `pos_product:read|create|print`. Kont peman yo se kont finansye ki gen menm deviz ak antrepriz la.
- Resi bay: antèt antrepriz/filyal, nimewo, dat, kesye, kliyan, atik, rabè, total, istwa peman, rete.
