# Onboarding, paramèt ak switcher (v1.1)
- **`/onboarding`**: nouvo itilizatè (san antrepriz) voye la otomatikman apre login. Fòm: non (inik pou pwopriyetè a), kategori, deskripsyon, imèl, telefòn, adrès, peyi, nimewo fiskal, **deviz prensipal** + **deviz siplemantè**, **fizo orè**, logo opsyonèl. `createBusiness` kreye nan yon sèl tranzaksyon: wòl default + pèmisyon, premye manm = Admin, filyal "Main" + depo, deviz yo, plan kont, kont finansye "Cash <deviz>", peryòd finansye ane a. Li vin antrepriz aktif (cookie `biz`).
- **Switcher** (sidebar): antrepriz (cookie `biz`, toujou validé ak manm aktif) ak **filyal** (cookie `branch`, sèlman si manm nan pa mare ak yon filyal) — `getRequestContext` itilize yo pou POS, stock, sèvis. **+ Nouvo antrepriz** pou ajoute lòt.
- **`/dashboard/settings`** (`business:update`): pwofil, mòd rapò (konsolide/separe), fizo orè, logo (PNG/JPG/WEBP ≤ 1 Mo, depo prive, sèvi pa `/api/business-logo/[id]` ak sesyon), ajoute deviz. **Deviz prensipal pa ka chanje** apre premye antre kontab.
- **Checklist "Pou kòmanse"** sou dashboard la: kapital inisyal, to echanj, premye pwodui, ekip.
Limit: pa gen mekanis pou transfere pwopriyete oswa efase yon antrepriz; pa gen paramèt enpresyon/invoice (gade RECEIPTS_AND_INVOICES.md).

## v1.2 — Onboarding konplè
Flux: **`/register`** → konekte otomatikman → **etap 1 `/onboarding`** (pwofil antrepriz) → **etap 2 `/onboarding/setup`** (filyal + to echanj) → **`/dashboard`** ak checklist "Pou kòmanse".
- **Enskripsyon**: apre kont lan kreye, itilizatè a konekte poukont li (pa bezwen retape modpas). Limit: 10 enskripsyon/èdtan pa adrès IP (`rateLimitAsync`).
- **Etap 1**: menm fòm ak anvan, ak endikatè etap. Si logo a pa telechaje (twò gwo, move fòma), antrepriz la toujou kreye epi etap 2 montre yon avètisman (ajoute logo a pita nan Paramèt) — sa evite erè "non deja egziste" si moun nan re-eseye.
- **Etap 2** (`src/actions/onboarding.ts`, `business:update`): bay filyal "Main" lan yon vrè non + adrès/telefòn, ajoute lòt filyal (chak resevwa yon depo), antre to echanj jodi a pou chak deviz etranje (`1 USD = … HTG`). Non filyal inik (pa okipe majiskil/miniskil). Ou ka re-soumèt li san doub: to a ajoute sèlman si li chanje. Make `BusinessSetting onboarding_done`. Bouton "Pita" mennen dirèk sou dashboard la.
- **Redireksyon**: yon itilizatè konekte ki pa gen okenn antrepriz voye sou `/onboarding` depi nenpòt paj dashboard (`NO_BUSINESS`). Yon itilizatè ki deja gen antrepriz ka toujou ouvri `/onboarding` pou kreye yon lòt (lyen "+ Nouvo antrepriz" nan sidebar, ak lyen pou retounen).
- **Tès**: `e2e/onboarding.spec.ts` kouvri enskripsyon → etap 1 → etap 2 (2 filyal + to) → dashboard ak switcher filyal, ak redireksyon san antrepriz.
