// import { AppError } from "@/lib/app-error";
// import { Resend } from "resend";
// import nodemailer from "nodemailer";
// import dns from "dns/promises";
// import net from "net";
// import { db } from "./db";
// import { decrypt } from "./crypto";
// import { isPrivateIp } from "./webhooks";
// import { parseStored, fromHeader, type StoredEmailConfig } from "./emailconfig";
// /** Echape karaktè HTML pou anpeche enjeksyon nan imèl yo. */
// export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]!));
// export type Mail = { to: string; subject: string; html: string; attachments?: { filename: string; content: Buffer }[] };
// export type MailResult = { sent: boolean; configured: boolean; error?: string; via?: string };

// /** SMTP hosts typed by users must not reach the internal network (SSRF): resolve and refuse private addresses in production. */
// export async function assertSafeSmtpHost(host: string) {
//   if (!host || /[\s/]/.test(host)) throw new AppError("Invalid SMTP host");
//   if (process.env.NODE_ENV !== "production") return;
//   if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new AppError("Private hosts are not allowed");
//   const addresses = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map(lookup => lookup.address);
//   if (!addresses.length || addresses.some(isPrivateIp)) throw new AppError("Private network addresses are not allowed");
// }
// const errorMessage = (error: unknown) => String((error as Error)?.message ?? error).slice(0, 300);
// /** Voye yon imèl pa SMTP (nodemailer), apre verifikasyon host la an sekirite. */
// async function viaSmtp(smtp: { host: string; port: number; user: string; pass: string; from: string }, mail: Mail): Promise<MailResult> {
//   try { await assertSafeSmtpHost(smtp.host);
//     const transport = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 });
//     await transport.sendMail({ from: smtp.from, to: mail.to, subject: mail.subject, html: mail.html, attachments: mail.attachments?.map(attachment => ({ filename: attachment.filename, content: attachment.content })) }); return { sent: true, configured: true, via: "smtp" };
//   } catch (error) { return { sent: false, configured: true, error: errorMessage(error), via: "smtp" }; }
// }
// /** Voye yon imèl pa API Resend. */
// async function viaResend(key: string, from: string, mail: Mail): Promise<MailResult> {
//   try { const response = await new Resend(key).emails.send({ from, to: mail.to, subject: mail.subject, html: mail.html, ...(mail.attachments ? { attachments: mail.attachments } : {}) });
//     return response.error ? { sent: false, configured: true, error: String(response.error.message ?? response.error).slice(0, 300), via: "resend" } : { sent: true, configured: true, via: "resend" }; }
//   catch (error) { return { sent: false, configured: true, error: errorMessage(error), via: "resend" }; }
// }
// /** Server-wide fallback from environment: RESEND_API_KEY, or SMTP_URL (smtp(s)://user:pass@host:port), with EMAIL_FROM. */
// async function viaEnv(mail: Mail): Promise<MailResult> {
//   const from = process.env.EMAIL_FROM ?? "ABC <onboarding@resend.dev>";
//   if (process.env.RESEND_API_KEY) return viaResend(process.env.RESEND_API_KEY, from, mail);
//   if (process.env.SMTP_URL) { try { const transport = nodemailer.createTransport(process.env.SMTP_URL); await transport.sendMail({ from, to: mail.to, subject: mail.subject, html: mail.html, attachments: mail.attachments }); return { sent: true, configured: true, via: "smtp-env" }; } catch (error) { return { sent: false, configured: true, error: errorMessage(error), via: "smtp-env" }; } }
//   return { sent: false, configured: false };
// }
// /** Voye yon imèl ak konfigirasyon yon antrepriz (env, SMTP oswa Resend). */
// export async function sendWithConfig(config: StoredEmailConfig, mail: Mail): Promise<MailResult> {
//   if (config.provider === "env") return viaEnv(mail);
//   if (!config.fromEmail) return { sent: false, configured: false, error: "Sender address missing" };
//   const secret = config.secretEnc ? (() => { try { return decrypt(config.secretEnc!); } catch { return ""; } })() : "", from = fromHeader(config.fromName, config.fromEmail);
//   if (config.provider === "resend") return secret ? viaResend(secret, from, mail) : { sent: false, configured: false, error: "Resend API key missing" };
//   if (!config.smtpHost) return { sent: false, configured: false, error: "SMTP host missing" };
//   return viaSmtp({ host: config.smtpHost, port: config.smtpPort, user: config.smtpUser, pass: secret, from }, mail);
// }
// /** Sends with the business's own email settings when given (SMTP or Resend, set in Settings), else the server environment. */
// export async function sendEmail(mail: Mail, businessId?: string): Promise<MailResult> {
//   if (businessId) { const row = await db.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "email_config" } } }); if (row) return sendWithConfig(parseStored(row.value), mail); }
//   return viaEnv(mail);
// }
// /** Di si antrepriz la (oswa sèvè a) gen yon founisè imèl ki konfigire. */
// export async function emailConfigured(businessId?: string) {
//   if (businessId) { const row = await db.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "email_config" } } }); if (row) { const config = parseStored(row.value); if (config.provider !== "env") return !!config.fromEmail && (config.provider === "resend" ? !!config.secretEnc : !!config.smtpHost); } }
//   return !!(process.env.RESEND_API_KEY || process.env.SMTP_URL);
// }
