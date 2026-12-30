// import { createHash, randomBytes } from "crypto";
// import { db } from "./db";
// import { rateLimitAsync } from "./ratelimit";
// export const SCOPES = ["products:read", "customers:read", "customers:write", "orders:read"] as const;
// /** Hash SHA-256 (pou estoke kle API san yo pa an klè). */
// export const sha256Hex = (text: string) => createHash("sha256").update(text).digest("hex");
// /** Keys look like abc_live_<48 hex>; only the SHA-256 hash is stored (plus a short prefix for display). Shown to the user once. */
// export function generateApiKey() { const raw = "abc_live_" + randomBytes(24).toString("hex"); return { raw, prefix: raw.slice(0, 13), hash: sha256Hex(raw) }; }
// /** Repons erè JSON estanda pou API a. */
// export const jsonError = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });
// /** Li paramèt paj (limit, cursor) nan URL la. */
// export function pageParams(url: URL) { const limit = Number(url.searchParams.get("limit") ?? 25); return { limit: Math.min(100, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 25)), cursor: url.searchParams.get("cursor") ?? undefined }; }
// /** Otantifye yon demann API ak kle Bearer, verifye dwa ak limit to. */
// export async function authenticateApi(req: Request, scope: string): Promise<{ key: { id: string; businessId: string } } | { error: Response }> {
//   const match = /^Bearer (abc_live_[a-f0-9]{48})$/.exec(req.headers.get("authorization") ?? ""); if (!match) return { error: jsonError(401, "unauthorized", "Missing or malformed API key") };
//   const key = await db.apiKey.findUnique({ where: { keyHash: sha256Hex(match[1]) } }); if (!key || key.revokedAt) return { error: jsonError(401, "unauthorized", "Invalid API key") };
//   if (!key.scopes.includes(scope)) return { error: jsonError(403, "forbidden", `Key lacks scope ${scope}`) };
//   if (!(await rateLimitAsync("api:" + key.id, 120, 60_000))) return { error: jsonError(429, "rate_limited", "Too many requests (120/min)") };
//   db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => { });
//   return { key };
// }
