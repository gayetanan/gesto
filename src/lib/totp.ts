// import { createHmac, randomBytes, timingSafeEqual } from "crypto";

// const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
// /** Dire yon kòd TOTP (RFC 6238). */
// export const TOTP_PERIOD_MS = 30_000;

// /** Kode an base32 (fòma sekrè 2FA). */
// export function base32Encode(buf: Buffer): string {
//   let bits = 0, bitsValue = 0, outPut = "";
//   for (const byte of buf) {
//     bitsValue = (bitsValue << 8) | byte; bits += 8;
//     while (bits >= 5) {
//       outPut += BASE32_ALPHABET[(bitsValue >>> (bits - 5)) & 31]; bits -= 5;
//     }
//   }
//   if (bits > 0) outPut += BASE32_ALPHABET[(bitsValue << (5 - bits)) & 31];
//   // `return` la te anndan `if` la: pou 20 bytes (160 bit, divizib pa 5) fonksyon an te retounen `undefined`.
//   return outPut;
// }
// /** Dekode base32. */
// export function base32Decode(text: string) {
//   let bits = 0, bitsValue = 0; const out: number[] = [];
//   for (const character of text.replace(/=+$/, "").toUpperCase()) {
//     const i = BASE32_ALPHABET.indexOf(character);
//     if (i < 0) throw new Error("Bad base32"); bitsValue = (bitsValue << 5) | i; bits += 5;
//     if (bits >= 8) { out.push((bitsValue >>> (bits - 8)) & 255); bits -= 8; }
//   } return Buffer.from(out);
// }
// /** RFC 4226 / 6238 (HMAC-SHA1). */
// export function hotp(secret: Buffer, counter: number, digits = 6) {
//   const counterBuffer = Buffer.alloc(8); counterBuffer.writeBigUInt64BE(BigInt(counter));
//   const hmac = createHmac("sha1", secret).update(counterBuffer).digest(), offset = hmac[hmac.length - 1] & 0xf;
//   return String((((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]) % 10 ** digits).padStart(digits, "0");
// }
// /** Nimewo "step" TOTP pou yon moman (yon step = 30 segonn). */
// export const totpStep = (timestamp = Date.now()) => Math.floor(timestamp / TOTP_PERIOD_MS);
// export const totp = (secret: Buffer, timestamp = Date.now(), digits = 6) => hotp(secret, totpStep(timestamp), digits);

// /**
//  * Chèche ki step yon kòd 6 chif koresponn ak li (tolerans ±`window` step, sa vle di ±30 s pa defo).
//  * Retounen step la (pou anpeche moun reitilize menm kòd la), oswa `null` si kòd la pa bon.
//  * Bouk la pa janm sispann bonè: tan repons lan pa revele ki step ki matche.
//  * Voye yon erè sèlman si sekrè a pa valab (pwoblèm sèvè, pa pwoblèm itilizatè).
//  */
// export function matchTotpStep(secretB32: string, code: string, timestamp = Date.now(), window = 1): number | null {
//   const cleanCode = code.replace(/\s/g, "");
//   if (!/^\d{6}$/.test(cleanCode)) return null;
//   const secretBytes = base32Decode(secretB32);
//   const given = Buffer.from(cleanCode);
//   const current = totpStep(timestamp);
//   let matched: number | null = null;
//   for (let step = current - window; step <= current + window; step++) {
//     if (timingSafeEqual(Buffer.from(hotp(secretBytes, step)), given)) matched = step;
//   }
//   return matched;
// }

// /** Verifye yon kòd 2FA 6 chif (ak tolerans ±30 segonn). Pa pwoteje kont replay: itilize `matchTotpStep` + `totpLastStep` pou sa. */
// export function verifyTotp(secretB32: string, code: string, timestamp = Date.now(), window = 1) {
//   return matchTotpStep(secretB32, code, timestamp, window) !== null;
// }
// /** Jenere yon nouvo sekrè 2FA. */
// export const newSecret = () => base32Encode(randomBytes(20));
// /** Lyen otpauth:// pou QR code aplikasyon otantifikasyon an. */
// export const otpauthUri = (email: string, secret: string, issuer = "ABC") => {
//   return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&period=30&digits=6`;
// };
