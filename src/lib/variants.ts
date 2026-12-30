// import { AppError } from "@/lib/app-error";
// /** Pure helpers for product variants (no DB) — unit tested. */
// export type VariantOption = { name: string; values: string[] };
// /** Fè yon ti kòd majiskil depi yon tèks (pou SKU varyant). */
// export const slug = (text: string, maxLength = 6) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, maxLength) || "X";
// /** Cartesian product of the option values: Color[Red,Blue] × Size[S,M] → 4 combinations with a label, attributes and SKU suffix. */
// export function buildCombos(options: VariantOption[], max = 100) {
//   const opts = options.map(option => ({ name: option.name.trim(), values: [...new Set(option.values.map(value => value.trim()).filter(Boolean))] })).filter(option => option.name && option.values.length);
//   if (!opts.length) throw new AppError("Add at least one option with values");
//   if (new Set(opts.map(option => option.name.toLowerCase())).size !== opts.length) throw new AppError("Option names must be unique");
//   const total = opts.reduce((total, option) => total * option.values.length, 1); if (total > max) throw new AppError(`Too many combinations (${total} > ${max})`);
//   let combos: Record<string, string>[] = [{}];
//   for (const option of opts) combos = combos.flatMap(combo => option.values.map(value => ({ ...combo, [option.name]: value })));
//   return combos.map(attrs => ({ attrs, label: Object.values(attrs).join(" / "), skuSuffix: Object.values(attrs).map(value => slug(value)).join("-") }));
// }
// /** Verifye si de varyant gen menm atribi. */
// export const sameAttrs = (left: Record<string, string> | null | undefined, right: Record<string, string>) => !!left && Object.keys(left).length === Object.keys(right).length && Object.entries(right).every(([key, value]) => left[key] === value);
// /** First free SKU: base, base-2, base-3… */
// export function uniqueSku(base: string, taken: Set<string>) { if (!taken.has(base)) return base; for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`; }
// /** Signed quantity of a stock movement (OUT stored positive, ADJUST stored signed). */
// export const signedQty = (type: string, qty: number) => (type === "OUT" || type === "TRANSFER_OUT" ? -Math.abs(qty) : type === "ADJUST" ? qty : Math.abs(qty));
