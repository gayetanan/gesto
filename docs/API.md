# Public API & Webhooks (v1)
Spec: `GET /api/v1/openapi.json` (OpenAPI 3.0.3). Kle yo kreye nan **/dashboard/integrations** (Admin, `business:update`).
## Auth, limit, fòma
- `Authorization: Bearer abc_live_<48 hex>` — kle a parèt **yon sèl fwa**; sèlman hash SHA-256 estoke. Revoke = efè imedyat. Chak kle gen **scopes**: `products:read`, `customers:read`, `customers:write`, `orders:read`.
- **120 requèt/minit/kle** (429). Montan lajan = **chenn desimal** (`"250.00"`). Dat ISO 8601 UTC.
- Pajinasyon kurseur: `?limit=1..100` (default 25) → `{ "data": [...], "next_cursor": "id"|null }`; pase `?cursor=<next_cursor>`.
- Erè: `{ "error": { "code": "unauthorized|forbidden|not_found|validation_error|rate_limited|bad_request", "message": "…" } }` (401/403/404/422/429/400). Done yo toujou limite a antrepriz kle a.
## Endpoints
| Metòd | Chemen | Scope |
|---|---|---|
| GET | `/api/v1/products` | products:read |
| GET / POST | `/api/v1/customers` | customers:read / customers:write (`name` obligatwa, `email`, `phone`, `address`) |
| GET | `/api/v1/orders` (`?status=`) | orders:read |
| GET | `/api/v1/orders/{id}` (liy + peman) | orders:read |
```
curl -H "Authorization: Bearer $ABC_KEY" "https://YOUR-DOMAIN/api/v1/products?limit=50"
curl -X POST -H "Authorization: Bearer $ABC_KEY" -H "Content-Type: application/json" -d '{"name":"Marie Joseph","email":"marie@example.com"}' https://YOUR-DOMAIN/api/v1/customers
```
## Webhooks
Evènman: `order.created` (POS pwodui/sèvis), `expense.created`, `customer.created` (+ `ping` pou tès). Livrezon `POST` JSON apre tranzaksyon an fini:
```json
{ "id": "uuid", "type": "order.created", "created": "2026-11-08T12:00:00.000Z", "data": { "id": "…", "number": "ORD-000012", "channel": "pos_product" } }
```
Headers: `X-ABC-Event`, `X-ABC-Delivery`, `X-ABC-Signature: t=<unix>,v1=<hmac_sha256_hex>` kote HMAC = `HMAC_SHA256(secret, "<t>.<kò brit>")`. **Verifye siyati a ak kò brit la (pa JSON re-serialize) epi rejte si |now − t| > 5 min.** Egzanp Node:
```js
import { createHmac, timingSafeEqual } from "crypto";
export function verify(secret, header, rawBody) {
  const t = /t=(\d+)/.exec(header)?.[1], v = /v1=([a-f0-9]{64})/.exec(header)?.[1];
  if (!t || !v || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const exp = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  return timingSafeEqual(Buffer.from(exp), Buffer.from(v));
}
```
Repons 2xx = siksè (5 s timeout, pa swiv redireksyon). Echèk → retry nan 1 min, 5 min, 30 min, 2 èdtan, 12 èdtan (cron chak jou + bouton "Revoye"), apre sa `DEAD`. Livrezon **at-least-once**: itilize `id` la pou dedoublonnen. Sekrè siyati a parèt yon sèl fwa.
**Sekirite URL (SSRF)**: https sèlman (http nan dev), pa gen idantifyan nan URL, pa gen localhost/rezo prive (10/8, 172.16/12, 192.168/16, 127/8, 169.254/16, 100.64/10, IPv6 ULA/link-local) — tcheke apre rezolisyon DNS lè w kreye ak lè w voye. Limit: yon atakan ki kontwole DNS la ta ka eseye rebinding ant tcheke a ak koneksyon an; mete yon egress proxy si sa enpòtan.
