// /** Minimal RFC-4180 parser (quotes, CRLF, BOM; auto-detects ';' or ','). */
// export function parseCsv(text: string): string[][] {
//   const content = text.replace(/^\uFEFF/, ""), first = content.split(/\r?\n/)[0] ?? "", separator = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
//   const rows: string[][] = []; let row: string[] = [], cell = "", inQuotes = false;
//   for (let i = 0; i < content.length; i++) {
//     const character = content[i];
//     if (inQuotes) { if (character === '"') { if (content[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false; } else cell += character; }
//     else if (character === '"') inQuotes = true; else if (character === separator) { row.push(cell); cell = ""; }
//     else if (character === "\n" || character === "\r") { if (character === "\r" && content[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some(cell => cell.trim() !== "")) rows.push(row); row = []; }
//     else cell += character;
//   }
//   row.push(cell); if (row.some(cell => cell.trim() !== "")) rows.push(row);
//   return rows;
// }
// /** Konvèti liy CSV an objè ak premye liy lan kòm non kolòn. */
// export const toRecords = (table: string[][]) => { const [headers = [], ...rows] = table; const keys = headers.map(header => header.trim()); return rows.map(row => Object.fromEntries(keys.map((key, i) => [key, (row[i] ?? "").trim()]))); };
// // Prefix formula-looking cells with ' to prevent CSV/Excel injection.
// const safe = (value: string | number) => typeof value === "string" && /^[=+\-@]/.test(value) ? "'" + value : value;
// export const toCsv = (head: string[], rows: (string | number)[][]) => [head, ...rows].map(row => row.map(cell => `"${String(safe(cell)).replace(/"/g, '""')}"`).join(",")).join("\r\n");
// export { safe as csvSafe };
