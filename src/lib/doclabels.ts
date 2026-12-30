// import { translate, type Locale } from "@/i18n/dict";
// import type { PdfLabels } from "./invoicepdf";
// const KEYS: Record<keyof PdfLabels, string> = {
//   invoice: "inv_invoice", invoiceNo: "inv_number", date: "date", dueDate: "dueDate", billTo: "inv_billTo", description: "description", qty: "qty", unitPrice: "inv_unitPrice", discount: "u_discount", amount: "amount",
//   subtotal: "u_subtotal", tax: "inv_tax", total: "total", paid: "paid", balance: "inv_balance", payments: "inv_payments", notes: "notes", terms: "inv_terms", page: "inv_page", taxId: "taxId"
// };
// /** Tradui etikèt PDF fakti a nan lang ki chwazi a. */
// export const pdfLabels = (locale: Locale) => Object.fromEntries(Object.entries(KEYS).map(([key, value]) => [key, translate(locale, value)])) as PdfLabels;
