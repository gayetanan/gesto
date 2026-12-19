# Services & POS Sèvis
Paj: `/dashboard/services` (lis + nouvo sèvis), `/dashboard/services/new` (invoice, style QuickBooks), `/dashboard/services/[id]` (swivi) · `src/actions/services.ts` · `src/lib/services.ts`, `src/lib/materials.ts`
- **Katalòg**: `Service` (kòd, pri default) + `ServiceMaterial` ak 3 mòd konsomasyon: `FIXED` (kantite fiks), `VARIABLE` (kantite × kantite sèvis), `MANUAL` (kesye antre kantite a).
- **Invoice**: kliyan (kreyasyon rapid), liy sèvis (deskripsyon, kantite, pri), materyèl ki prevwa, **lòt pwodui nan stock filyal la** kòm materyèl, rabè, nòt, peman total/pasyèl.
  Pri ak rabè modifye sèlman ak `pos_service:update` (verifye sou sèvè a).
- **Kreyasyon**: verifye stock, **rezève** materyèl, anrejistre revni (Dr 1100 / Cr 4100). COGS pa anrejistre ankò.
- **Workflow**: `PENDING → IN_PROGRESS → COMPLETED → DELIVERED` (+ `CANCELLED`); estati kòmand lan sensronize ak liy yo. Plizyè liy = plizyè etap/livrezon separe.
- **Fini (`completeService`)**: konsome rezèvasyon an (kantite reyèl ka diferan de prevwa a), retire stock, kalkile kou materyèl, COGS Dr 5000 / Cr 1200; `ServiceMaterialUsage` kenbe `plannedQty` vs `usedQty`.
- **Rentabilite** (paj detay): revni − kou materyèl = benefis brit pou chak sèvis fini.
- **Anilasyon**: sèlman kòmand sèvis sèlman, pa peye, pa kòmanse → libere rezèvasyon yo epi renvèse antre revni a (reversal, pa efase).
Limit: pa gen depans sèvis adisyonèl, ni invoice Letter/PDF dedye (itilize "Enprime" navigatè a), ni retou apre peman (modil Refunds).

## Ranbousman / anilasyon yon liy sèvis (v0.9)
`refundServiceItem` (`sales:refund`): nenpòt etap. **Annatant/an kou** → rezèvasyon libere, liy `CANCELLED`. **Fini/livre** → materyèl deja konsome (kou rete), liy `REFUNDED`. Revni renvèse (`Dr 4100 / Cr 1100`, valè nèt apre rabè pwoporsyonèl), ranbousman cash opsyonèl (`Dr 1100 / Cr bank`, ≤ sa ki te peye anplis). Total/subtotal/peye kòmand lan ajiste; kòmand `CANCELLED` si tout liy yo anile. (Korije tou: retou pwodui yo kenbe `subtotal` konsistan sou plizyè retou.)

## v1.6 — Katalòg sèvis
Paj Sèvis la gen kounye a yon **katalòg** ak modifikasyon: non, kòd, pri, **kalite pri** (fiks/varyab), kategori, **dire estime**, deskripsyon, **filyal disponib** (okenn = tout), **taksab**, aktif, materyèl. POS sèvis la montre sèlman sèvis filyal la; sèvè a refize yon sèvis ki pa ofri nan filyal la.
