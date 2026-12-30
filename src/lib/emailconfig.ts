// import { z } from "zod";
// /** Per-business email settings (pure, no secrets in clear): stored in BusinessSetting "email_config"; secrets are AES-GCM encrypted (lib/crypto). */
// export const SMTP_PORTS = [25, 465, 587, 2525] as const;
// export const EmailConfigInput = z.object({
//   provider: z.enum(["env", "smtp", "resend"]),
//   fromName: z.string().trim().max(80).default(""),
//   fromEmail: z.union([z.email(), z.literal("")]).default(""),
//   smtpHost: z.string().trim().max(253).default(""),
//   smtpPort: z.coerce.number().int().refine(port => (SMTP_PORTS as readonly number[]).includes(port), "Port must be 25, 465, 587 or 2525").default(587),
//   smtpUser: z.string().trim().max(200).default(""),
//   secret: z.string().max(500).optional(), // SMTP password or Resend key; empty = keep the stored one
// });
// export type StoredEmailConfig = { provider: "env" | "smtp" | "resend"; fromName: string; fromEmail: string; smtpHost: string; smtpPort: number; smtpUser: string; secretEnc?: string };
// /** Li konfigirasyon imèl ki estoke a ak valè pa defo sekirize. */
// export function parseStored(raw: unknown): StoredEmailConfig {
//   const values = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}, readString = (key: string) => (typeof values[key] === "string" ? (values[key] as string) : "");
//   const provider = (["env", "smtp", "resend"] as const).find(provider => provider === values.provider) ?? "env", port = Number(values.smtpPort);
//   return { provider, fromName: readString("fromName"), fromEmail: readString("fromEmail"), smtpHost: readString("smtpHost"), smtpPort: (SMTP_PORTS as readonly number[]).includes(port) ? port : 587, smtpUser: readString("smtpUser"), secretEnc: readString("secretEnc") || undefined };
// }
// /** Konstwi header 'From' (non + adrès) san karaktè danjere. */
// export const fromHeader = (name: string, email: string) => (name ? `"${name.replace(/["\\\r\n]/g, "")}" <${email}>` : email);
// /** What the business uses, for display: never returns the secret. */
// export const publicConfig = (config: StoredEmailConfig) => ({ provider: config.provider, fromName: config.fromName, fromEmail: config.fromEmail, smtpHost: config.smtpHost, smtpPort: config.smtpPort, smtpUser: config.smtpUser, hasSecret: !!config.secretEnc });
