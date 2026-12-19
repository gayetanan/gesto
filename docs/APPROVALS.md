# Bwat apwobasyon santral (v1.5)
Paj: `/dashboard/approvals` (badge jòn nan sidebar = demann ou ka deside). Lojik: `src/lib/approvals.ts` (motè), `src/lib/approvalpolicy.ts` (règ pi, teste), `src/actions/approvals.ts`.

## Kijan li mache
1. Yon manm fè yon operasyon sansib. Si politik la mande apwobasyon **epi** li pa gen pèmisyon apwouve kalite sa a, sistèm nan:
   - **verifye l** ak yon "dry run" (operasyon an kouri nan yon tranzaksyon ki toujou anile): stock disponib, kantite, kont, peryòd ouvè… Si li pa valab, moun nan wè erè a tousuit;
   - kenbe **antre ki valide a** (`Approval.payload`), rezime, montan, filyal, rezon; pa gen anyen ki chanje nan stock oswa kontablite;
   - voye yon notifikasyon "Approval needed" epi montre "Voye pou apwobasyon" bay moun nan.
2. Yon apwobatè (pèmisyon kalite a, **pa moun ki mande a**, nan menm filyal si li mare ak youn) **Apwouve** → operasyon an re-jwe kòm apwobatè a nan yon tranzaksyon. Si li pa posib ankò (stock vann depi, peryòd fèmen…), anyen pa chanje, demann lan rete ap tann, epi rezon an parèt ("Pa t ka aplike"). **Rejte** → anyen pa fèt (PO retounen Bouyon, depans vin Rejte).
3. Moun ki mande a resevwa yon notifikasyon pèsonèl; tout desizyon nan `AuditLog`. Li ka **retire** demann li tank li ap tann (sof depans/PO: anile yo dirèkteman).

| Kalite | Kilè (politik) | Pèmisyon pou deside |
|---|---|---|
| Depans | montan ≥ sèy depans (0 = janm) | `expenses:approve` |
| Bon kòmand (PO) | total ≥ sèy acha; **0 = chak PO** (konpòtman anvan an) | `purchasing:approve` |
| Retou / ranbousman pwodui | "Retou ak ranbousman" | `sales:approve` |
| Ranbousman liy sèvis | "Retou ak ranbousman" | `sales:approve` |
| Anilasyon kòmand sèvis | "Anilasyon kòmand" | `sales:approve` |
| Ajisteman stock | "Ajisteman stock" + valè ≥ sèy (0 = tout) | `inventory:approve` |
| Antre kontab manyèl / renvèsman | "Antre manyèl ak renvèsman" | `accounting:approve` |

- Moun ki **gen** pèmisyon apwouve a aji dirèkteman (pa bezwen demann). Pa default, Admin gen tout pèmisyon; Accounting gen `expenses/accounting:approve`; Purchasing Manager gen `purchasing:approve`. Ajiste sa nan Ekip ak wòl.
- **PO**: "Soumèt" kounye a apwouve otomatikman si total la (konvèti nan deviz prensipal) anba sèy la oswa si moun nan se yon apwobatè; sinon PO a ale nan bwat la. Apwouve depi paj PO a toujou mache epi fèmen demann lan. Anile yon PO fèmen demann li.
- **Politik** (Admin, `business:update`): anba paj Apwobasyon an. Sèy depans lan se menm paramèt ki te sou paj Depans lan.

## Limit
- Antre manyèl yo pa gen filyal, kidonk yon apwobatè mare ak yon filyal pa wè yo.
- Pa gen apwobasyon an plizyè nivo (yon sèl apwobatè).
- Pa gen limit tan / ekspirasyon sou demann yo.

## TAX_REMITTANCE (v1.7)
Peman taks sou vant; pèmisyon `accounting:approve`; kontwole pa `financialCorrections`.
