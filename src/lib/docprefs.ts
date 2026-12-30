// import { z } from "zod";
// /** Printing / document preferences. Business defaults (BusinessSetting "doc_defaults") are overridden per user by CashierPreference.config. */
// export const PAPER = ["80mm", "58mm", "LETTER"] as const;
// export const DocPrefs = z.object({
//   documentType: z.enum(["RECEIPT", "INVOICE"]).default("RECEIPT"),
//   paperSize: z.enum(PAPER).default("80mm"),
//   autoPrint: z.boolean().default(false),
//   showLogo: z.boolean().default(true),
//   showCustomerEmail: z.boolean().default(false),
//   showCashierName: z.boolean().default(true),
//   showPaymentHistory: z.boolean().default(true),
//   defaultPrinter: z.string().trim().max(80).default(""),
//   receiptFooter: z.string().trim().max(200).default("Mèsi pou konfyans ou! / Thank you!"),
// });
// export const InvoiceDefaults = z.object({
//   dueDays: z.coerce.number().int().min(0).max(365).default(0),
//   invoiceNotes: z.string().trim().max(500).default(""),
//   invoiceTerms: z.string().trim().max(1000).default(""),
//   signatureLabel: z.string().trim().max(60).default("Authorized signature"),
// });
// export const BusinessDocDefaults = DocPrefs.merge(InvoiceDefaults);
// export type DocPrefs = z.infer<typeof DocPrefs>;
// export type BusinessDocDefaults = z.infer<typeof BusinessDocDefaults>;
// /** Tolerant parse: unknown keys dropped, invalid values fall back to defaults. */
// export function parseLoose<T extends z.ZodObject<z.ZodRawShape>>(schema: T, raw: unknown): z.infer<T> {
//   const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}, out: Record<string, unknown> = {};
//   for (const key of Object.keys(schema.shape)) { const one = (schema.shape[key] as z.ZodType).safeParse(src[key]); if (one.success) out[key] = one.data; }
//   return schema.parse(out);
// }
// /** Effective preferences = business defaults, then the user's own overrides (only keys the user actually set). */
// export function mergePrefs(business: unknown, user: unknown): BusinessDocDefaults {
//   const base = parseLoose(BusinessDocDefaults, business), ownPrefs = user && typeof user === "object" ? (user as Record<string, unknown>) : {}, merged: Record<string, unknown> = { ...base };
//   for (const key of Object.keys(DocPrefs.shape)) if (key in ownPrefs) { const one = (DocPrefs.shape as Record<string, z.ZodType>)[key].safeParse(ownPrefs[key]); if (one.success) merged[key] = one.data; }
//   return merged as BusinessDocDefaults;
// }
// /** Kalkile dat echeyans fakti a (dat kreyasyon + kantite jou). */
// export const dueDateOf = (created: Date, dueDays: number) => new Date(created.getTime() + dueDays * 86_400_000);
// /** Konvèti nimewo kòmand (ORD-) an nimewo fakti (INV-). */
// export const invoiceNumberOf = (orderNumber: string) => orderNumber.replace(/^ORD-/, "INV-");
