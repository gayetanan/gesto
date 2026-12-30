// /** Sales tax (pure, unit tested). The order discount is spread over the lines in proportion to their totals; tax applies to taxable lines only, rounded per line. */
// export type TaxSettings = { enabled: boolean; rate: number; name: string };
// export const DEFAULT_TAX: TaxSettings = { enabled: false, rate: 0, name: "TCA" };
// /** Awondi a 2 desimal. */
// export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
// /** Kalkile taks sou vant pou chak liy apre rabè, ak total. */
// export function computeTax(lines: { total: number; taxable: boolean }[], discount: number, settings: TaxSettings) {
//   const subtotal = lines.reduce((total, line) => total + line.total, 0), discountFactor = subtotal > 0 ? (subtotal - discount) / subtotal : 1, rate = settings.enabled ? settings.rate : 0;
//   const perLine = lines.map(line => (line.taxable && rate > 0 ? round2(line.total * discountFactor * rate / 100) : 0));
//   const tax = round2(perLine.reduce((total, item) => total + item, 0));
//   return { subtotal: round2(subtotal), tax, perLine, total: round2(subtotal - discount + tax) };
// }
// /** Part of a line (after the order discount, before tax) for a returned quantity. */
// export const netExTax = (lineTotal: number, qty: number, lineQty: number, subtotal: number, discount: number) => round2(lineQty > 0 && subtotal > 0 ? (lineTotal * qty / lineQty) * (subtotal - discount) / subtotal : 0);
// /** Pati taks ki koresponn ak yon kantite pasyèl (pou retou). */
// export const taxShare = (lineTax: number, qty: number, lineQty: number) => round2(lineQty > 0 ? lineTax * qty / lineQty : 0);

// /** Stored in BusinessSetting "tax" (no DB import here so client code can use the helpers above). */
// export function parseTaxSettings(raw: unknown): TaxSettings {
//   const values = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}, rate = Number(values.rate);
//   return { enabled: values.enabled === true, rate: Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 0, name: typeof values.name === "string" && values.name.trim() ? values.name.trim().slice(0, 20) : DEFAULT_TAX.name };
// }
