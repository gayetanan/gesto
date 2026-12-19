# Architecture
- `prisma/schema.prisma` — modèl konplè (Decimal pou tout lajan, FK + index).
- `src/lib/rbac.ts` — wòl default, `requireMember` (izolasyon biznis), `requirePermission`, `assertBranch` (izolasyon filyal). **Tout server action dwe rele yo.**
- `src/lib/accounting.ts` — `postEntry` (double-entry, refize si pa ekilibre, bloke peryòd fèmen), `reverseEntry`, `latestRate`.
- `src/lib/inventory.ts` — Weighted Average Cost, reservation/release, stockOut → COGS.
- `src/lib/sales.ts` — kòmand konbine pwodui + sèvis, peman pasyèl, antre kontab.
- `src/lib/setup.ts` — bootstrap yon antrepriz (wòl, pèmisyon, filyal, plan kont, peryòd).
Règ: lojik biznis nan `src/lib` (services), pa nan konpozan UI. Chak query dwe filtre pa `businessId`.

## Non varyab ak fonksyon (v1.7)
Kòd la itilize non deskriptif: `context` (rezilta `getRequestContext`), `data` (antre validé ak Zod), `approvalRequest`, `simulation` (dry run), `purchaseOrder`, `financialAccount`, `warehouse`, elatriye. Kèk konvansyon kout rete paske tout devlopè TypeScript konnen yo: `tx` (tranzaksyon Prisma), `t` (fonksyon tradiksyon `useT`/`getT`), `i`/`j` (endèks bouk), `id`, `db`, `cn` (shadcn), `x`/`y` (kowòdone PDF). Non pwopriyete yo nan baz done a ak nan API piblik la pa chanje.
