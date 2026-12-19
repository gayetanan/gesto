# Notifications, Import/Export, Cron
- **Notifikasyon** (`/dashboard/notifications`, badge nan sidebar): stock ba (apre vant POS + tcheck), dèt an reta, apwobasyon ann atant, sèvis fini, nouvo acha resevwa. Dedupe: menm mesaj ki poko li pa repete. `Tcheke alèt` = scan imedya.
- **Cron**: `GET /api/cron/daily` ak `Authorization: Bearer $CRON_SECRET` → depans ki repete + dèt an reta + stock ba pou tout antrepriz (Vercel Cron oswa nenpòt scheduler).
- **Ekspòt**: `/api/export/{products,customers,suppliers,expenses,orders,debts}?format=csv|xlsx` (pèmisyon `*:export`, filyal respekte, pwoteksyon CSV-injection). PDF = Enprime → PDF navigatè a.
- **Import CSV** (`products` pa SKU upsert, `customers` pa email, `suppliers` pa non): modèl telechajab, separatè `,` oswa `;`, max 5000 liy, **tout-oswa-anyen** (si yon liy move, pa gen anyen ki ekri, rapò erè pa liy).

## v1.6 — Imèl ak peman kliyan
- **Rezime pa imèl** (`/dashboard/notifications`, Admin): aktive, chwazi kalite notifikasyon ak manm ki resevwa. Cron chak jou a voye **yon imèl pa manm** ak nouvo notifikasyon depi dènye fwa (sa ki pou tout antrepriz la + pa li yo); bouton "Voye kounye a". Chak voye anrejistre nan `EmailLog` (`entity = Digest`). Mande `RESEND_API_KEY` + `EMAIL_FROM`.
- **Peman kliyan** kreye kounye a yon notifikasyon (`CUSTOMER_PAYMENT`).

## Imèl pa antrepriz (v1.7)
Paramèt → Imèl: `env` (sèvi ak `.env`), `smtp` (host/pò 25/465/587/2525, itilizatè, modpas) oswa `resend` (kle API). Sekrè yo chifre (AES-GCM) epi pa janm retounen bay navigatè a. An pwodiksyon, host SMTP prive/lokal bloke (anti-SSRF). Bouton tès limite a 10/èdtan. Fakti, rezime ak envitasyon itilize konfig antrepriz la; reyinisyalizasyon modpas itilize `.env` sèlman.
