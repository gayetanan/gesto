# Service ↔ Inventory
Menm stock filyal la sèvi POS Pwodui ak POS Sèvis (`Stock` pa depo). Flux: **rezève** (invoice) → **konsome** (fini) → **mouvman** `StockMovement` ak `origin = SERVICE` + `originId = orderItemId`.
Stock disponib = `quantity − reserved`; vant yo ak sèvis yo pa ka depase l. Si kesye a itilize mwens/plis pase prevwa a, rezèvasyon an libere epi sèlman kantite reyèl la soti.
