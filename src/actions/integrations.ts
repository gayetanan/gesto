// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { generateApiKey, SCOPES } from "@/lib/apikeys";
// import { EVENTS, assertSafeUrl, newWebhookSecret, deliver } from "@/lib/webhooks";
// import { randomUUID } from "crypto";

// const refreshPages = () => revalidatePath("/dashboard/integrations");
// /** Chaje kle API ak webhook antrepriz la. */
// export async function integrationsData() {
//   const context = await getRequestContext("business:read");
//   const [keys, endpoints] = await Promise.all([db.apiKey.findMany({ where: { businessId: context.businessId }, orderBy: { createdAt: "desc" } }), db.webhookEndpoint.findMany({ where: { businessId: context.businessId }, orderBy: { createdAt: "desc" }, include: { deliveries: { orderBy: { createdAt: "desc" }, take: 5 } } })]);
//   return { canEdit: context.perms.has("business:update"), scopes: [...SCOPES], events: [...EVENTS],
//     keys: keys.map(apiKey => ({ id: apiKey.id, name: apiKey.name, prefix: apiKey.prefix, scopes: apiKey.scopes, last: apiKey.lastUsedAt?.toISOString().slice(0, 16).replace("T", " ") ?? "", revoked: !!apiKey.revokedAt })),
//     endpoints: endpoints.map(endpoint => ({ id: endpoint.id, url: endpoint.url, events: endpoint.events, active: endpoint.active, deliveries: endpoint.deliveries.map(delivery => ({ id: delivery.id, event: delivery.event, status: delivery.status, attempts: delivery.attempts, code: delivery.responseCode ?? 0, error: delivery.lastError ?? "", date: delivery.createdAt.toISOString().slice(0, 16).replace("T", " ") })) })) };
// }
// /** Kreye yon kle API ak dwa (scopes); kle a montre yon sèl fwa. */
// export async function createApiKey(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("business:update");
//     const data = z.object({ name: z.string().min(2).max(60), scopes: z.array(z.enum(SCOPES)).min(1) }).parse(input), apiKeyValue = generateApiKey();
//     await db.$transaction(async tx => { const apiKey = await tx.apiKey.create({ data: { businessId: context.businessId, name: data.name, prefix: apiKeyValue.prefix, keyHash: apiKeyValue.hash, scopes: data.scopes, createdBy: context.userId } }); await audit(tx, context, "APIKEY_CREATE", "ApiKey", apiKey.id, { name: data.name, scopes: data.scopes }); });
//     refreshPages(); return { key: apiKeyValue.raw }; });
// }
// /** Revoke yon kle API pou li pa mache ankò. */
// export async function revokeApiKey(id: string) {
//   return safe(async () => { const context = await getRequestContext("business:update"); await db.apiKey.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//     await db.$transaction(async tx => { await tx.apiKey.update({ where: { id }, data: { revokedAt: new Date() } }); await audit(tx, context, "APIKEY_REVOKE", "ApiKey", id); }); refreshPages(); });
// }
// /** Kreye yon webhook (URL ekstèn ki resevwa evènman), ak pwoteksyon kont URL prive. */
// export async function createWebhook(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("business:update");
//     const data = z.object({ url: z.string().url().max(500), events: z.array(z.enum(EVENTS)).min(1) }).parse(input); await assertSafeUrl(data.url); const webhookSecret = newWebhookSecret();
//     await db.$transaction(async tx => { const webhookEndpoint = await tx.webhookEndpoint.create({ data: { businessId: context.businessId, url: data.url, secret: webhookSecret.stored, events: data.events } }); await audit(tx, context, "WEBHOOK_CREATE", "WebhookEndpoint", webhookEndpoint.id, { url: data.url, events: data.events }); });
//     refreshPages(); return { secret: webhookSecret.raw }; });
// }
// /** Aktive oswa dezaktive yon webhook. */
// export async function toggleWebhook(id: string) {
//   return safe(async () => { const context = await getRequestContext("business:update"); const webhookEndpoint = await db.webhookEndpoint.findFirstOrThrow({ where: { id, businessId: context.businessId } }); await db.webhookEndpoint.update({ where: { id }, data: { active: !webhookEndpoint.active } }); refreshPages(); });
// }
// /** Efase yon webhook ak istorik li. */
// export async function deleteWebhook(id: string) {
//   return safe(async () => { const context = await getRequestContext("business:update"); await db.webhookEndpoint.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//     await db.$transaction(async tx => { await tx.webhookEndpoint.delete({ where: { id } }); await audit(tx, context, "WEBHOOK_DELETE", "WebhookEndpoint", id); }); refreshPages(); });
// }
// /** Voye yon evènman tès bay yon webhook. */
// export async function testWebhook(id: string) {
//   return safe(async () => { const context = await getRequestContext("business:update"); await db.webhookEndpoint.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//     const webhookDelivery = await db.webhookDelivery.create({ data: { endpointId: id, event: "ping", payload: { id: randomUUID(), type: "ping", created: new Date().toISOString(), data: { message: "ABC test event" } } } });
//     await deliver(webhookDelivery.id); refreshPages(); });
// }
// /** Revoye yon livrezon webhook ki te echwe. */
// export async function resendDelivery(deliveryId: string) {
//   return safe(async () => { const context = await getRequestContext("business:update"); const webhookDelivery = await db.webhookDelivery.findFirstOrThrow({ where: { id: deliveryId, endpoint: { businessId: context.businessId } } });
//     await db.webhookDelivery.update({ where: { id: webhookDelivery.id }, data: { status: "FAILED", attempts: Math.min(webhookDelivery.attempts, 4), nextAttemptAt: new Date() } }); await deliver(webhookDelivery.id); refreshPages(); });
// }
