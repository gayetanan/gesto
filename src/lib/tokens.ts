// import { createHash, randomBytes } from "crypto";
// import { db } from "./db";
// const hashToken = (text: string) => createHash("sha256").update(text).digest("hex");
// /** One-time token (password reset / invitation). Only the SHA-256 hash is stored. */
// export async function createToken(identifier: string, ttlHours: number) {
//   const raw = randomBytes(32).toString("hex");
//   await db.verificationToken.deleteMany({ where: { identifier } });
//   await db.verificationToken.create({ data: { identifier, token: hashToken(raw), expires: new Date(Date.now() + ttlHours * 3600_000) } });
//   return raw;
// }

// /** Itilize yon token (reyinisyalizasyon/envitasyon) yon sèl fwa si li valab epi pa ekspire. */
// export async function consumeToken(identifier: string, raw: string) {
//   const verificationToken = await db.verificationToken.findUnique({ where: { token: hashToken(raw) } });
//   if (!verificationToken || verificationToken.identifier !== identifier || verificationToken.expires < new Date()) return false;
//   await db.verificationToken.delete({ where: { token: verificationToken.token } });
//   return true;
// }
