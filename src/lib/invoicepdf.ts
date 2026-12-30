// import { PDFDocument, StandardFonts, PageSizes, rgb, type PDFFont, type PDFImage } from "pdf-lib";
// import type { SaleDoc } from "./documents";
// import { cleanAmount } from "../i18n/dict";
// export type PdfLabels = Record<"invoice" | "invoiceNo" | "date" | "dueDate" | "billTo" | "description" | "qty" | "unitPrice" | "discount" | "amount" | "subtotal" | "tax" | "total" | "paid" | "balance" | "payments" | "notes" | "terms" | "page" | "taxId", string>;
// const WIN1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
// /** Standard PDF fonts only encode WinAnsi (Latin-1 + a few symbols): keep accents (è, ò, à…), replace anything else. */
// export const pdfSafe = (text: string) => [...(text ?? "").replace(/\r/g, "")].map(character => (character.charCodeAt(0) <= 255 && character !== "­") || WIN1252_EXTRA.includes(character) ? character : "?").join("");
// const money = (amount: number) => cleanAmount(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// /** Koupe yon tèks an liy pou li antre nan lajè yon kolòn PDF. */
// function wrapText(text: string, font: PDFFont, size: number, width: number) {
//   const out: string[] = [];
//   for (const para of pdfSafe(text).split("\n")) { let line = "";
//     for (const word of para.split(/\s+/)) { const tryL = line ? `${line} ${word}` : word; if (font.widthOfTextAtSize(tryL, size) <= width) line = tryL; else { if (line) out.push(line); line = word; while (font.widthOfTextAtSize(line, size) > width && line.length > 1) { let lineLength = line.length; while (lineLength > 1 && font.widthOfTextAtSize(line.slice(0, lineLength), size) > width) lineLength--; out.push(line.slice(0, lineLength)); line = line.slice(lineLength); } } }
//     out.push(line); }
//   return out;
// }
// /** Professional Letter (8.5×11 in) invoice as PDF bytes. Pure: takes plain data (+ optional PNG/JPG logo), multi-page with repeated table header. */
// export async function renderInvoicePdf(doc: SaleDoc, labels: PdfLabels, logo?: { bytes: Uint8Array; mime: string } | null) {
//   const pdf = await PDFDocument.create(), [pageWidth, pageHeight] = PageSizes.Letter, MARGIN = 50, font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
//   pdf.setTitle(`${doc.invoiceNumber} – ${pdfSafe(doc.business.name)}`); pdf.setCreator("ABC");
//   let img: PDFImage | null = null;
//   if (logo && doc.prefs.showLogo) { try { img = logo.mime === "image/png" ? await pdf.embedPng(logo.bytes) : logo.mime === "image/jpeg" ? await pdf.embedJpg(logo.bytes) : null; } catch { img = null; } }
//   const grey = rgb(0.45, 0.45, 0.45), line = rgb(0.9, 0.9, 0.9), inkColor = rgb(0.09, 0.09, 0.09);
//   let page = pdf.addPage([pageWidth, pageHeight]), cursorY = pageHeight - MARGIN;
//   const drawText = (text: string, x: number, yPosition: number, options: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
//     const size = options.size ?? 9, fontToUse = options.f ?? font, safeText = pdfSafe(text); page.drawText(safeText, { x: options.right ? x - fontToUse.widthOfTextAtSize(safeText, size) : x, y: yPosition, size, font: fontToUse, color: options.color ?? inkColor }); };
//   // header
//   if (img) { const logoHeight = 48, logoWidth = Math.min(160, (img.width / img.height) * logoHeight); page.drawImage(img, { x: MARGIN, y: cursorY - logoHeight, width: logoWidth, height: logoHeight }); }
//   const headerX = img ? MARGIN + 170 : MARGIN; drawText(doc.business.name, headerX, cursorY - 14, { size: 15, f: bold });
//   [doc.business.address, [doc.business.phone, doc.business.email].filter(Boolean).join(" · "), doc.business.taxId ? `${labels.taxId}: ${doc.business.taxId}` : ""].filter(Boolean).forEach((textValue, i) => drawText(textValue, headerX, cursorY - 30 - i * 12, { color: grey }));
//   drawText(labels.invoice.toUpperCase(), pageWidth - MARGIN, cursorY - 14, { size: 18, f: bold, right: true });
//   [[labels.invoiceNo, doc.invoiceNumber], [labels.date, doc.date], [labels.dueDate, doc.dueDate]].forEach(([key, value], i) => { drawText(key, pageWidth - MARGIN - 110, cursorY - 34 - i * 13, { color: grey }); drawText(value, pageWidth - MARGIN, cursorY - 34 - i * 13, { f: bold, right: true }); });
//   cursorY -= 92;
//   // bill to
//   if (doc.customer) { drawText(labels.billTo, MARGIN, cursorY, { f: bold, color: grey }); cursorY -= 13; drawText(doc.customer.name, MARGIN, cursorY, { size: 11, f: bold }); cursorY -= 13;
//     for (const textValue of [doc.customer.address, doc.customer.phone, doc.prefs.showCustomerEmail ? doc.customer.email : ""].filter(Boolean)) { drawText(textValue, MARGIN, cursorY, { color: grey }); cursorY -= 12; } cursorY -= 8; }
//   // table
//   const cols = [{ k: labels.description, x: MARGIN, w: 250 }, { k: labels.qty, x: MARGIN + 300, r: true }, { k: labels.unitPrice, x: MARGIN + 380, r: true }, { k: labels.discount, x: MARGIN + 445, r: true }, { k: labels.amount, x: pageWidth - MARGIN, r: true }];
//   const drawTableHeader = () => { page.drawRectangle({ x: MARGIN, y: cursorY - 6, width: pageWidth - 2 * MARGIN, height: 20, color: rgb(0.96, 0.96, 0.96) }); cols.forEach(column => drawText(column.k, column.x + (column.r ? 0 : 4), cursorY, { f: bold, right: column.r })); cursorY -= 22; };
//   const newPage = () => { page = pdf.addPage([pageWidth, pageHeight]); cursorY = pageHeight - MARGIN; drawText(`${doc.invoiceNumber} (${labels.page} ${pdf.getPageCount()})`, pageWidth - MARGIN, cursorY, { color: grey, right: true }); cursorY -= 24; drawTableHeader(); };
//   drawTableHeader();
//   for (const it of doc.items) {
//     const lines = wrapText(it.description || "-", font, 9, 245); if (cursorY - lines.length * 12 < MARGIN + 60) newPage();
//     lines.forEach((line, i) => drawText(line, MARGIN + 4, cursorY - i * 12)); drawText(String(it.qty), MARGIN + 300, cursorY, { right: true }); drawText(money(it.unitPrice), MARGIN + 380, cursorY, { right: true }); drawText(it.discount ? money(it.discount) : "-", MARGIN + 445, cursorY, { right: true }); drawText(money(it.total), pageWidth - MARGIN, cursorY, { right: true });
//     cursorY -= lines.length * 12 + 6; page.drawLine({ start: { x: MARGIN, y: cursorY + 3 }, end: { x: pageWidth - MARGIN, y: cursorY + 3 }, thickness: 0.5, color: line });
//   }
//   // totals
//   if (cursorY < MARGIN + 140) newPage(); cursorY -= 8;
//   const total = (label: string, value: string, boldValue = false) => { drawText(label, pageWidth - MARGIN - 150, cursorY, { f: boldValue ? bold : font, size: boldValue ? 11 : 9 }); drawText(value, pageWidth - MARGIN, cursorY, { f: boldValue ? bold : font, size: boldValue ? 11 : 9, right: true }); cursorY -= boldValue ? 16 : 13; };
//   total(labels.subtotal, money(doc.subtotal)); if (doc.discount) total(labels.discount, `-${money(doc.discount)}`); if (doc.tax) total(labels.tax, money(doc.tax));
//   total(`${labels.total} ${doc.currency}`, money(doc.total), true); total(labels.paid, money(doc.paid)); total(labels.balance, money(doc.balance), true);
//   // payments, notes, terms
//   const block = (title: string, body: string[]) => { if (!body.length) return; if (cursorY < MARGIN + 40 + body.length * 12) newPage(); cursorY -= 6; drawText(title, MARGIN, cursorY, { f: bold }); cursorY -= 13; for (const textValue of body) { drawText(textValue, MARGIN, cursorY, { color: grey }); cursorY -= 12; } };
//   if (doc.prefs.showPaymentHistory) block(labels.payments, doc.payments.map(payment => `${payment.date}  ·  ${payment.account}${payment.reference ? `  ·  ${payment.reference}` : ""}  ·  ${money(payment.amount)} ${doc.currency}`));
//   block(labels.notes, doc.notes ? wrapText(doc.notes, font, 9, pageWidth - 2 * MARGIN) : []);
//   block(labels.terms, doc.prefs.invoiceTerms ? wrapText(doc.prefs.invoiceTerms, font, 9, pageWidth - 2 * MARGIN) : []);
//   // signature
//   if (cursorY < MARGIN + 70) newPage();
//   page.drawLine({ start: { x: pageWidth - MARGIN - 200, y: MARGIN + 40 }, end: { x: pageWidth - MARGIN, y: MARGIN + 40 }, thickness: 0.8, color: grey }); drawText(doc.prefs.signatureLabel, pageWidth - MARGIN - 200, MARGIN + 28, { color: grey });
//   if (doc.prefs.receiptFooter) drawText(doc.prefs.receiptFooter, MARGIN, MARGIN + 28, { color: grey });
//   return pdf.save();
// }
