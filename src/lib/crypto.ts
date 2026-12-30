// import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

// // AES-256-GCM for secrets at rest (TOTP). Key: TOTP_ENCRYPTION_KEY, else derived from AUTH_SECRET.
// const key = () => scryptSync(process.env.TOTP_ENCRYPTION_KEY ?? process.env.AUTH_SECRET ?? "dev-insecure-key", "abc-totp-v1", 32);
// /** Chifre yon tèks ak AES-256-GCM (pou sekrè yo pa estoke an klè). */
// export function encrypt(text: string) {
//   const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv), encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
//   return [iv, cipher.getAuthTag(), encrypted].map(buffer => buffer.toString("base64")).join(".");
// }
// /** Dechifre yon tèks ki te chifre ak encrypt(). */
// export function decrypt(payload: string) {
//   const [iv, tag, encrypted] = payload.split(".").map(part => Buffer.from(part, "base64")), decipher = createDecipheriv("aes-256-gcm", key(), iv);
//   decipher.setAuthTag(tag); return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
// }
