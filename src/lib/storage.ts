// import fs from "fs/promises";
// import path from "path";
// const configValue = () => ({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, bucket: process.env.SUPABASE_BUCKET ?? "abc-attachments" });
// const remote = () => { const config = configValue(); return config.url && config.key ? config : null; };
// const local = (key: string) => { const filePath = path.resolve(".uploads", key); if (!filePath.startsWith(path.resolve(".uploads"))) throw new Error("Bad key"); return filePath; };
// /** Private Supabase Storage bucket (service role, server-side only). Local disk fallback is for development. */
// export async function putFile(key: string, bytes: Uint8Array, mime: string) {
//   const config = remote();
//   if (config) { const response = await fetch(`${config.url}/storage/v1/object/${config.bucket}/${key}`, { method: "POST", headers: { Authorization: `Bearer ${config.key}`, apikey: config.key!, "Content-Type": mime }, body: bytes as unknown as BodyInit }); if (!response.ok) throw new Error("Storage upload failed"); return; }
//   if (process.env.NODE_ENV === "production") throw new Error("Storage not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
//   await fs.mkdir(path.dirname(local(key)), { recursive: true }); await fs.writeFile(local(key), bytes);
// }
// /** Li yon fichye nan stockage (Supabase oswa lokal an dev). */
// export async function getFile(key: string): Promise<Uint8Array | null> {
//   const config = remote();
//   if (config) { const response = await fetch(`${config.url}/storage/v1/object/${config.bucket}/${key}`, { headers: { Authorization: `Bearer ${config.key}`, apikey: config.key! } }); return response.ok ? new Uint8Array(await response.arrayBuffer()) : null; }
//   try { return new Uint8Array(await fs.readFile(local(key))); } catch { return null; }
// }
// /** Efase yon fichye nan stockage. */
// export async function deleteFile(key: string) {
//   const config = remote();
//   if (config) { await fetch(`${config.url}/storage/v1/object/${config.bucket}/${key}`, { method: "DELETE", headers: { Authorization: `Bearer ${config.key}`, apikey: config.key! } }); return; }
//   await fs.rm(local(key), { force: true });
// }
