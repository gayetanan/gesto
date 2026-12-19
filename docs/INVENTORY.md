# Inventory (Envantè)
Paj: `/dashboard/inventory` · Actions: `src/actions/inventory.ts` · Service: `src/lib/inventory.ts`
- Stock kenbe pa **Business → Branch → Warehouse → Product** (tab `Stock`, unique `warehouseId+productId`).
- **Weighted Average Cost**: `stockIn` rekalkile `avgCost` (koute transpò/douan an `extraCost` repati sou kantite a).
- **Stock Out** retounen COGS = qty × avgCost; refize vant si stock disponib (`quantity − reserved`) pa sifi.
- **Rezèvasyon/Liberasyon**: sèvis yo rezève materyèl (`reserve`/`release`), `stockOut` konsome rezèvasyon an.
- **Antre manyèl**: Dr 1200 Inventory / Cr 3000 Owner Capital (stok inisyal). Achat reyèl ap pase pa modil Purchasing (Goods Receipt).
- **Ajisteman**: chanjman siyen + rezon obligatwa; pèt = Dr 5100 / Cr 1200, gen = Dr 1200 / Cr 5100. Pa ka desann anba rezève a.
- **Transfè** ant depo: sèlman wòl ki pa mare ak yon filyal; kenbe kou mwayen an. Chak mouvman nan `StockMovement` (+ `AuditLog`).
- Pèmisyon: `inventory:read|create|update`. Alèt stock ba = `qty − reserved ≤ minStock`.

## v1.3 — Varyasyon, depo, istwa mouvman
**Varyasyon pwodui** (`src/actions/catalog.ts`, `src/lib/variants.ts`): bouton "Varyasyon" sou yon pwodui → opsyon (jiska 3, egz. Koulè: Wouj, Ble × Gwosè: S, M) → chak konbinezon vin **yon pwodui apa** lye ak paran an (`Product.parentId`, `attributes`), ak pwòp SKU (`TSH-RED-M`), kod ba, pri, stock ak kou mwayen. Konsa POS, acha, sèvis, retou ak COGS mache san okenn chanjman. Paran an vin yon **gwoup**: li pa ka gen stock, li pa parèt nan POS, PO, rekizisyon ni materyèl sèvis. Kondisyon: paran an pa dwe gen stock/rezèvasyon ni kòmand ouvè. Re-jenere ajoute sèlman konbinezon ki manke (max 100). Dezaktive yon gwoup dezaktive varyasyon li yo.
Nòt: modèl ansyen `ProductVariant` la rete nan schema a men li pa itilize (stock pa varyasyon ta mande chanje tout motè stock la).
**Modifye pwodui** (`updateProduct`): non, kod ba (inik), kategori, deskripsyon, pri, kou, stock minimòm, inite, aktif.
**Depo** (`/dashboard/warehouses`, `src/actions/warehouses.ts`): lis pa filyal ak kantite atik, inite, valè stock; kreye/renome (non inik nan filyal la), **depo default** (sa POS, sèvis ak paj stock itilize an premye), aktive/dezaktive (sèlman si vid, pa default, epi pa gen PO ouvè ki livre la). Paj Envantè gen yon **seleksyonè depo** (`?wh=`): antre, ajisteman ak transfè fèt nan depo w chwazi a, epi antre kontab yo pran filyal depo a. Manm mare ak yon filyal ka kounye a transfere **ant depo filyal li**.
**Istwa mouvman stock** (`/dashboard/inventory/history`, `src/actions/stockhistory.ts`): chak IN/OUT/ADJUST ak dat, pwodui, depo, kantite (+/−), kou inite, valè, itilizatè, ak **orijin klikab** (vant → resi, sèvis → kòmand sèvis, resepsyon/retou founisè → PO). Filtè: pwodui, depo, tip, orijin, dat; paj 100 (kurseur); limite a filyal. Ekspòte CSV/Excel (`/api/export/movements`, `inventory:export`).

## v1.6 — Foto pwodui ak konte stock
**Foto** (Modifye pwodui): PNG/JPG/WEBP ≤ 2 Mo (tip detekte pa kontni), depo prive, sèvi pa `/api/product-image/[id]` sèlman pou manm antrepriz la; parèt nan lis envantè a ak nan POS. Varyasyon yo eritye foto paran an (fichye a pa efase tank yon lòt pwodui itilize l).
**Konte stock** (`/dashboard/inventory/count`): fèy pa depo (enprime l), antre kantite ou konte, "Anrejistre diferans yo" → chak diferans vin yon ajisteman (ak antre kontab). Se sèlman **diferans** yo ki aplike (konte − sistèm nan moman konte a), kidonk vant ki fèt apre yo pa pèdi. Si politik apwobasyon an kouvri ajisteman stock, yon moun san `inventory:approve` voye tout konte a pou apwobasyon (kalite `STOCK_COUNT`).
