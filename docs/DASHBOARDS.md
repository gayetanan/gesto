# Dashboards pa wòl
`/dashboard` · `src/actions/dashboard.ts` · widget yo swiv **pèmisyon** (pa non wòl), kidonk wòl pèsonalize jwenn yon melanj lojik:
- **Finans** (`reports:read`, pa mare ak filyal): revni, depans, benefis net, aktif, dèt, kliyan, pwodui/sèvis, grafik 6 mwa, tranzaksyon resan.
- **Kès** (`transfers:read`): balans chak kont finansye · **AP/AR** (`debts:read`): dèt pou peye, pou resevwa, an reta.
- **Acha** (`purchasing:read`): total acha, kòmand k ap tann, stock ba, balans founisè, acha resan.
- **Kesye pwodui** (`pos_product:create`, san finans): vant jodi a, kòmand mwen, peman k ap tann, resi resan.
- **Kesye sèvis** (`pos_service:create`): revni sèvis jodi a, sèvis annatant/an kou/fini, materyèl konsome, peman k ap tann.
- **Manadjè filyal** (mare ak filyal + `reports:read`): revni/depans/benefis/stock filyal la ak pi bon kesye.
Admin wè Finans + Kès + AP/AR + Acha.
