// import { AppError } from "@/lib/app-error";
// import { createHmac, randomUUID, timingSafeEqual } from "crypto";
// import dns from "dns/promises";
// import net from "net";
// import { after } from "next/server";
// import { db } from "./db";
// import { encrypt, decrypt } from "./crypto";
// export const EVENTS = ["order.created", "expense.created", "customer.created"] as const;
// export const BACKOFF_S = [60, 300, 1800, 7200, 43200];
// /** Siyen kò yon webhook ak HMAC-SHA256. */
// export const signPayload = (secret: string, ts: number, body: string) => createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
// /** Receiver-side helper (also documented in docs/API.md): header `t=<unix>,v1=<hex>`, 5-minute tolerance. */
// export function verifySignature(secret: string, header: string, body: string, now = Date.now(), toleranceS = 300) {
//   const timestamp = Number(/t=(\d+)/.exec(header)?.[1]), signature = /v1=([a-f0-9]{64})/.exec(header)?.[1]; if (!timestamp || !signature || Math.abs(now / 1000 - timestamp) > toleranceS) return false;
//   return timingSafeEqual(Buffer.from(signPayload(secret, timestamp, body)), Buffer.from(signature));
// }
// /** Detekte adrès IP prive/lokal (pwoteksyon SSRF). */
// export function isPrivateIp(ip: string): boolean {
//   if (net.isIPv6(ip)) { const lowerIp = ip.toLowerCase(); if (lowerIp === "::1" || lowerIp === "::") return true; if (lowerIp.startsWith("::ffff:")) return isPrivateIp(lowerIp.slice(7)); return /^f[cd]/.test(lowerIp) || /^fe[89ab]/.test(lowerIp); }
//   const octets = ip.split(".").map(Number); if (octets.length !== 4 || octets.some(octet => !Number.isInteger(octet))) return true;
//   return octets[0] === 10 || octets[0] === 127 || octets[0] === 0 || (octets[0] === 169 && octets[1] === 254) || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168) || (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127);
// }
// /** SSRF guard: https only (http allowed in dev), no localhost, no private/link-local addresses (after DNS resolution). */
// export async function assertSafeUrl(raw: string) {
//   const parsedUrl = new URL(raw), dev = process.env.NODE_ENV !== "production";
//   if (parsedUrl.protocol !== "https:" && !(dev && parsedUrl.protocol === "http:")) throw new AppError("Webhook URL must use https");
//   if (parsedUrl.username || parsedUrl.password) throw new AppError("Credentials in URL are not allowed");
//   const host = parsedUrl.hostname.replace(/^\[|\]$/g, ""); if (!dev && (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal"))) throw new AppError("Private hosts are not allowed");
//   const addresses = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map(lookup => lookup.address);
//   if (!dev && addresses.some(isPrivateIp)) throw new AppError("Private network addresses are not allowed");
// }
// /** Jenere sekrè webhook (an klè pou montre, chifre pou estoke). */
// export function newWebhookSecret() { const raw = "whsec_" + randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, ""); return { raw, stored: encrypt(raw) }; }

// /** Voye yon livrezon webhook; si li echwe, pwograme yon lòt tantativ. */
// export async function deliver(deliveryId: string) {
//   const webhookDelivery = await db.webhookDelivery.findUnique({ where: { id: deliveryId }, include: { endpoint: true } }); if (!webhookDelivery || !webhookDelivery.endpoint.active || webhookDelivery.status === "SUCCESS" || webhookDelivery.status === "DEAD") return;
//   const attempts = webhookDelivery.attempts + 1; let code: number | undefined, error: string | undefined;
//   try {
//     await assertSafeUrl(webhookDelivery.endpoint.url); const body = JSON.stringify(webhookDelivery.payload), ts = Math.floor(Date.now() / 1000);
//     const response = await fetch(webhookDelivery.endpoint.url, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(5000), body, headers: { "Content-Type": "application/json", "User-Agent": "ABC-Webhooks/1", "X-ABC-Event": webhookDelivery.event, "X-ABC-Delivery": webhookDelivery.id, "X-ABC-Signature": `t=${ts},v1=${signPayload(decrypt(webhookDelivery.endpoint.secret), ts, body)}` } });
//     code = response.status; if (response.status < 200 || response.status >= 300) error = `HTTP ${response.status}`;
//   } catch (errorValue: any) { error = String(errorValue?.message ?? errorValue).slice(0, 300); }
//   const ok = !error, dead = !ok && attempts > BACKOFF_S.length;
//   await db.webhookDelivery.update({ where: { id: webhookDelivery.id }, data: { attempts, responseCode: code, lastError: error ?? null, status: ok ? "SUCCESS" : dead ? "DEAD" : "FAILED", nextAttemptAt: ok || dead ? null : new Date(Date.now() + BACKOFF_S[attempts - 1] * 1000) } });
// }
// /** Re-eseye livrezon webhook ki echwe yo ki rive lè. */
// export async function retryDeliveries() {
//   const due = await db.webhookDelivery.findMany({ where: { status: "FAILED", nextAttemptAt: { lte: new Date() } }, take: 50 });
//   for (const delivery of due) await deliver(delivery.id); return due.length;
// }
// /** Queue + best-effort delivery AFTER the response (next/server after); failures are retried by the daily cron. Never throws into business logic. */
// export async function emitEvent(businessId: string, type: (typeof EVENTS)[number], data: unknown) {
//   try {
//     const webhookEndpoints = await db.webhookEndpoint.findMany({ where: { businessId, active: true, events: { has: type } } });
//     for (const endpoint of webhookEndpoints) {
//       const webhookDelivery = await db.webhookDelivery.create({ data: { endpointId: endpoint.id, event: type, payload: { id: randomUUID(), type, created: new Date().toISOString(), data: data as object } } });
//       try { after(() => deliver(webhookDelivery.id)); } catch { await deliver(webhookDelivery.id).catch(() => {}); }
//     }
//   } catch { /* webhooks must never break the business operation */ }
// }
