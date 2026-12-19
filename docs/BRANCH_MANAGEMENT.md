# Branch management
`/dashboard/branches` · `src/lib/branchreport.ts`. Pou chak filyal: revni, COGS, benefis brit, depans, benefis net, valè stock (jounal tag ak `branchId` + stock depo filyal la) ak pèfòmans kesye (kòmand/total). Branch Manager wè sèlman filyal li. Kreye filyal (`branches:create`) kreye tou yon depo.
Limit: antre san `branchId` (kapital inisyal, transfè, byen) pa kontabilize nan filyal; asiyen manm nan yon filyal fèt pa `BusinessMember.branchId` (poko gen UI).
