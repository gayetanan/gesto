// Usage: node scripts/i18n-extract.mjs list            → prints translatable literals (JSON)
//        node scripts/i18n-extract.mjs apply tr.json   → rewrites sources with t("key") and writes src/i18n/ui.ts
import ts from "ts5"; import fs from "fs"; import path from "path";
const mode = process.argv[2], ATTRS = new Set(["placeholder", "title", "aria-label", "alt", "label", "l"]);
const KEEP = new Set(["ABC", "OK", "CSV", "PO", "PDF", "Excel", "ON", "OFF", "SL", "DB", "Max", "DEBT", "Qty", "Order", "Cashier"]);
const walkDir = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walkDir(path.join(d, e.name)) : e.name.endsWith(".tsx") ? [path.join(d, e.name)] : []);
const files = ["src/app", "src/components"].flatMap(walkDir).filter(f => !f.endsWith("lang-switch.tsx") && !f.endsWith("no-access.tsx"));
const norm = s => s.replace(/\s+/g, " ").trim();
const looksText = s => { const t = norm(s); if (!t || !/[A-Za-zÀ-ÿ]/.test(t) || KEEP.has(t)) return false; if (/^[A-Z0-9_\-\/.]+$/.test(t)) return false; if (/^[a-z][\w./:-]*$/.test(t)) return false; return true; };
const found = []; // {file, start, end, text, kind}
for (const f of files) {
  const src = fs.readFileSync(f, "utf8"), sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), edits = [];
  const isT = n => n.parent && ts.isCallExpression(n.parent) && ts.isIdentifier(n.parent.expression) && ["t", "tx", "title", "hasKey", "useT", "getT"].includes(n.parent.expression.text);
  const inChild = n => { for (let p = n.parent; p; p = p.parent) { if (ts.isJsxAttribute(p)) return false; if (ts.isJsxExpression(p)) return p.parent && (ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent)); if (ts.isImportDeclaration(p)) return false; } return false; };
  (function visit(n) {
    if (ts.isJsxText(n)) { const raw = src.slice(n.pos, n.end), t = norm(raw); if (looksText(t) || (t && /[A-Za-zÀ-ÿ]/.test(t) && !KEEP.has(t) && !/^[A-Z0-9_\-\/.]+$/.test(t))) { const lead = raw.length - raw.trimStart().length, trail = raw.length - raw.trimEnd().length; edits.push({ start: n.pos + lead, end: n.end - trail, text: t, kind: "jsx" }); } }
    else if (ts.isStringLiteral(n) && !isT(n)) {
      if (ts.isJsxAttribute(n.parent) && ATTRS.has(n.parent.name.text) && looksText(n.text)) edits.push({ start: n.getStart(), end: n.end, text: norm(n.text), kind: "attr" });
      else if (ts.isCallExpression(n.parent) && n.parent.expression.getText() === "window.prompt" && n.parent.arguments[0] === n) edits.push({ start: n.getStart(), end: n.end, text: norm(n.text), kind: "expr" });
      else if (!ts.isJsxAttribute(n.parent) && inChild(n) && looksText(n.text)) {
        const p = n.parent;
        if (!(ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(p.operatorToken.kind)) && !ts.isElementAccessExpression(p) && !ts.isPropertyAssignment(p) && !(ts.isCallExpression(p) && /includes|get|has|startsWith/.test(p.expression.getText())))
          edits.push({ start: n.getStart(), end: n.end, text: norm(n.text), kind: "expr" });
      }
    }
    ts.forEachChild(n, visit);
  })(sf);
  if (edits.length) found.push({ file: f, src, edits, sf });
}
if (mode === "list") { const m = new Map(); for (const f of found) for (const e of f.edits) { const x = m.get(e.text) ?? { n: 0, f: f.file.replace("src/app/", "") }; x.n++; m.set(e.text, x); } console.log(JSON.stringify([...m].map(([k, v]) => [k, v.n, v.f]), null, 0)); console.error(m.size + " unique strings in " + found.length + " files"); }
else if (mode === "apply") {
  const tr = JSON.parse(fs.readFileSync(process.argv[3], "utf8")), keys = new Map(), used = new Set(), out = {};
  const keyOf = orig => { if (keys.has(orig)) return keys.get(orig); const e = tr[orig]; if (!e) throw new Error("Missing translation: " + orig); let base = "u_" + e.en.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32), k = base, i = 2; while (used.has(k)) k = base + "_" + i++; used.add(k); keys.set(orig, k); out[k] = { ht: e.ht, fr: e.fr, en: e.en }; return k; };
  for (const f of found) {
    let s = f.src; const client = /^\s*["']use client["']/.test(s);
    for (const e of f.edits.sort((a, b) => b.start - a.start)) { const k = keyOf(e.text), call = `t("${k}")`; s = s.slice(0, e.start) + (e.kind === "jsx" || e.kind === "attr" ? `{${call}}` : call) + s.slice(e.end); }
    if (client && !/useT\(\)/.test(s)) { s = s.replace(/(["']use client["'];?\n)/, `$1import { useT } from "@/i18n/provider";\n`); s = s.replace(/(export default function \w+\([^)]*\)[^{]*\{)/, `$1\n  const { t } = useT();`); }
    else if (!client && !/getT\(\)/.test(s)) { s = `import { getT } from "@/i18n/server";\n` + s; s = s.replace(/(export default async function \w+\([^)]*\)[^{]*\{)/, `$1\n  const { t } = await getT();`); }
    fs.writeFileSync(f.file, s);
  }
  fs.writeFileSync("src/i18n/ui.ts", `import type { Locale } from "./dict";\n/** Auto-generated by scripts/i18n-extract.mjs (older modules' strings). */\nexport const ui: Record<string, Record<Locale, string>> = ${JSON.stringify(out, null, 1)};\n`);
  console.error("applied: " + keys.size + " keys");
}
