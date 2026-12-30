// import { createHash, randomBytes } from "crypto";
// import { db } from "./db";
// import { decrypt } from "./crypto";
// import { matchTotpStep } from "./totp";
// import { InternalError } from "./internal-error";

// const sha256Hex = (secret: string) => createHash("sha256").update(secret).digest("hex");
// const normalizeCode = (code: string) => code.replace(/[\s-]/g, "").toLowerCase();
// /** Fòma yon kòd rekiperasyon apre normalizeCode: 10 karaktè hex (`abcde-12345` → `abcde12345`). */
// const RECOVERY_CODE = /^[a-f0-9]{10}$/;

// /** Jenere kòd rekiperasyon 2FA (an klè pou montre, hash pou estoke). */
// export function makeRecoveryCodes(count = 8) {
//   const raw = Array.from({ length: count }, () => {
//     const code = randomBytes(5).toString("hex");
//     return `${code.slice(0, 5)}-${code.slice(5)}`;
//   });

//   return { raw, hashed: raw.map(code => sha256Hex(normalizeCode(code))) };
// }

// /**
//  * Make yon step TOTP kòm itilize, nan yon sèl operasyon atomik.
//  * Li reyisi sèlman si step la pi gran pase dènye step ki te aksepte a, kidonk:
//  * - menm kòd la pa ka sèvi de fwa (replay);
//  * - de demann paralèl ak menm kòd la: se youn sèlman ki pase.
//  */
// export async function consumeTotpStep(userId: string, step: number) {
//   const { count } = await db.user.updateMany({
//     where: { id: userId, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
//     data: { totpLastStep: step },
//   });
//   return count === 1;
// }

// /**
//  * Retire yon kòd rekiperasyon nan yon sèl UPDATE atomik (`array_remove` Postgres).
//  * Ansyen vèsyon an te li lis la, epi li te ekri l apre sa. De demann paralèl te ka:
//  * - tou de aksepte menm kòd la;
//  * - oswa refè yon kòd ki te deja itilize (lè de kòd diferan itilize an menm tan).
//  */
// async function consumeRecoveryCode(userId: string, code: string) {
//   const normalized = normalizeCode(code);
//   if (!RECOVERY_CODE.test(normalized)) return false;
//   const hashed = sha256Hex(normalized);
//   const count = await db.$executeRaw`
//     UPDATE "User" SET "recoveryCodes" = array_remove("recoveryCodes", ${hashed})
//     WHERE "id" = ${userId} AND ${hashed} = ANY("recoveryCodes")`;
//   return count === 1;
// }

// /**
//  * Verifye yon kòd TOTP oswa yon kòd rekiperasyon (chak kòd sèvi yon sèl fwa).
//  * - `false`: kòd la pa bon, oswa li deja itilize (erè itilizatè).
//  * - `InternalError`: sekrè a pa ka dechifre oswa li pa valab (erè sèvè). Erè a ekri nan log la ak yon `ref`,
//  *   san kòd la ni sekrè a. Anvan, erè sa a te disparèt san okenn trás, epi tout kòd yo te parèt "pa bon".
//  */
// export async function verifySecondFactor(user: { id: string; totpSecret: string | null }, code: string) {
//   if (!user.totpSecret) return false;

//   let step: number | null;
//   try {
//     step = matchTotpStep(decrypt(user.totpSecret), code);
//   } catch (error) {
//     throw new InternalError("2fa", error, { userId: user.id, stage: "totp-secret" });
//   }

//   if (step !== null) return consumeTotpStep(user.id, step);
//   return consumeRecoveryCode(user.id, code);
// }
