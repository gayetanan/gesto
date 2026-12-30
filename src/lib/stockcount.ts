// import { adjustStockPosted } from "./inventoryops";
// import type { Tx } from "./ledger";
// export type CountLine = { productId: string; counted: number; systemQty: number };
// /** Pure: only lines whose count differs from the system quantity at count time; delta = counted − system. */
// export const countDeltas = (lines: CountLine[]) => lines.map(line => ({ ...line, delta: Math.round((line.counted - line.systemQty) * 1000) / 1000 })).filter(line => line.delta !== 0);
// /** Physical inventory: applies the variances found (not the absolute count), so sales made after the count stay correct. One adjustment + journal entry per product. */
// export async function applyStockCount(tx: Tx, input: { businessId: string; userId: string; warehouseId: string; note: string; lines: CountLine[]; date: string }) {
//   let value = 0; const out: { productId: string; delta: number; value: number }[] = [];
//   for (const line of countDeltas(input.lines)) { const result = await adjustStockPosted(tx, { businessId: input.businessId, warehouseId: input.warehouseId, productId: line.productId, delta: line.delta, reason: `Stock count ${input.date}${input.note ? ": " + input.note : ""}`, userId: input.userId }); value += result.value; out.push({ productId: line.productId, delta: line.delta, value: result.value }); }
//   return { lines: out, value: Math.round(value * 100) / 100 };
// }
