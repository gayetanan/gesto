// // Pure helpers (no Prisma import) so client components can use them.
// export type MaterialConfig = { productId: string; quantity: number; mode: string };
// export type MaterialLine = { productId: string; qty: number };

// /** FIXED: configured qty · VARIABLE: configured qty × service qty · MANUAL: user-entered qty · + extra stock products chosen by the cashier. */
// export function resolveMaterials(configValue: MaterialConfig[], qty: number, manual: MaterialLine[] = [], extra: MaterialLine[] = []): MaterialLine[] {
//   const quantities = new Map<string, number>(); const add = (id: string, quantity: number) => { if (quantity > 0) quantities.set(id, (quantities.get(id) ?? 0) + quantity); };
//   for (const config of configValue) {
//     if (config.mode === "FIXED") add(config.productId, config.quantity);
//     else if (config.mode === "VARIABLE") add(config.productId, config.quantity * qty);
//     else add(config.productId, manual.find(material => material.productId === config.productId)?.qty ?? 0);
//   }
//   for (const existing of extra) add(existing.productId, existing.qty);
//   return [...quantities].map(([productId, qty]) => ({ productId, qty }));
// }

