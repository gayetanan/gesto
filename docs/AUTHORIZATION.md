# Authorization & team management
`src/lib/rbac.ts` (wòl default, `requireMember`, `requirePermission`, `assertBranch`) · `src/lib/context.ts` (`getRequestContext(perm)`) · UI `/dashboard/members`.
- Pèmisyon = `modil:aksyon` (create/read/update/delete/approve/cancel/export/print/refund). Chak server action rele `getRequestContext("modil:aksyon")` — pa gen fèy UI ki fè sekirite poukont li.
- **Manm**: ajoute (itilizatè ki egziste deja pa email, oswa nouvo ak modpas tanporè ≥ 8), chanje wòl/filyal, aktive/dezaktive. Pwoteksyon: pa ka dezaktive oswa chanje pwòp wòl ou, pa ka retire dènye Admin aktif la.
- **Wòl pèsonalize**: matris modil × aksyon; wòl sistèm yo (Admin, Accounting…) pa modifye/efase; efase sèlman si pa gen manm.
- **Filyal**: yon manm mare ak yon filyal (`BusinessMember.branchId`) wè sèlman done filyal sa a (POS, PO, rapò, ekspòt).
- Limit: poko gen UI pou chanje modpas oswa envitasyon pa imèl.
