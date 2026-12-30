// import { isValidElement, type ReactNode } from "react";
// /** Sort value of a table cell: numbers stay numbers, formatted money ("1,250.00 HTG") becomes a number, elements use their text content. */
// export function textOf(node: ReactNode): string {
//   if (node === null || node === undefined || typeof node === "boolean") return "";
//   if (typeof node === "string" || typeof node === "number") return String(node);
//   if (Array.isArray(node)) return node.map(textOf).join("");
//   if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
//   return "";
// }
// /** Valè pou triye yon selil tablo (nonb oswa tèks). */
// export function sortKey(node: ReactNode): string | number | undefined {
//   if (typeof node === "number") return node;
//   const text = textOf(node).trim(); if (!text || text === "–" || text === "-") return undefined;
//   const numeric = /^[+\-−]?\s?[\d\s.,]+(?:\s?[A-Z]{3})?$/.test(text) ? Number(text.replace(/[A-Z\s]/g, "").replace("−", "-").replace(/,(?=\d{3}(\D|$))/g, "").replace(",", ".")) : NaN;
//   return Number.isFinite(numeric) ? numeric : text.toLowerCase();
// }
