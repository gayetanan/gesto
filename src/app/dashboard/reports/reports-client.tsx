"use client";
import { errorMessage } from "@/lib/action-errors";
import { Table as STable, TableHeader as THead, TableBody as TBody, TableRow as TR, TableHead as TH, TableCell as TD } from "@/components/shadcn/table";
import { useState, useTransition } from "react";
import { useTranslator } from "@/i18n/provider";
import { hasKey } from "@/i18n/dict";
import { runReport } from "@/actions/reports";
type Meta = Awaited<ReturnType<typeof import("@/actions/reports").reportMeta>>;
type Res = Extract<Awaited<ReturnType<typeof runReport>>, { ok: true }>["data"];
const TYPES = [["IS", "r_title_is"], ["EX", "r_title_ex"], ["RV", "r_title_rv"], ["BS", "r_title_bs"], ["CF", "r_title_cf"], ["TB", "r_title_tb"], ["AP", "r_title_ap"], ["AR", "r_title_ar"], ["AS", "r_title_as"], ["GL", "r_title_gl"]];

/** Entèfas rapò: chwazi tip, peryòd, filyal, mòd deviz; afiche ak ekspòte. */
export default function ReportsClient({ meta }: { meta: Meta }) {
  const { translator: t, money } = useTranslator(); const [pending, start] = useTransition();
  const [filters, setF] = useState({ type: "IS", from: "", to: "", branchId: "", mode: "HOME", accountId: "" });
  const [res, setRes] = useState<Res | null>(null); const [err, setErr] = useState("");
  const translateCell = (cell: string | number) => typeof cell === "string" && hasKey(cell) ? t(cell) : cell;
  const title = (text: string) => { const [key, rest] = text.split("|"); return rest ? `${t(key)} – ${rest}` : t(key); };
  const run = () => start(async () => { const result = await runReport(filters); if (result.ok) { setRes(result.data); setErr(""); } else setErr(errorMessage(result, t)); });
  const dated = !["AP", "AR", "AS"].includes(filters.type);
  function csv() {
    if (!res) return;
    const quoteCsv = (value: string | number) => `"${String(translateCell(value)).replace(/"/g, '""')}"`;
    const out = res.sections.flatMap(section => [[title(res.title), section.currency].map(quoteCsv).join(","), section.table.head.map(quoteCsv).join(","), ...section.table.rows.map(row => row.cells.map(quoteCsv).join(","))]).join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob(["\uFEFF" + out], { type: "text/csv" })); link.download = `${filters.type}-report.csv`; link.click();
  }
  return (<main className="space-y-4 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("nav_reports")}</h1>
    <div className="no-print flex flex-wrap items-end gap-2">
      <select className="input w-60" value={filters.type} onChange={event => setF({ ...filters, type: event.target.value })}>{TYPES.map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select>
      {filters.type === "GL" && <select className="input w-56" value={filters.accountId} onChange={event => setF({ ...filters, accountId: event.target.value })}><option value="">{t("account")}…</option>{meta.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select>}
      {dated && filters.type !== "BS" && <label className="text-xs">{t("fromDate")}<input type="date" className="input" value={filters.from} onChange={event => setF({ ...filters, from: event.target.value })} /></label>}
      {dated && <label className="text-xs">{filters.type === "BS" ? t("asOf") : t("toDate")}<input type="date" className="input" value={filters.to} onChange={event => setF({ ...filters, to: event.target.value })} /></label>}
      {!meta.lockedBranch && <select className="input w-44" value={filters.branchId} onChange={event => setF({ ...filters, branchId: event.target.value })}><option value="">{t("allBranches")}</option>{meta.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select>}
      {!["GL", "AP", "AR", "AS", "EX", "RV"].includes(filters.type) && <select className="input w-56" value={filters.mode} onChange={event => setF({ ...filters, mode: event.target.value })}><option value="HOME">{t("consolidated")} ({meta.primary})</option><option value="SPLIT">{t("splitByCur")}</option></select>}
      <button className="btn" disabled={pending} onClick={run}>{pending ? "…" : t("generate")}</button>{res && meta.canExport && <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={csv}>CSV</button>}
      {res && <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={() => window.print()}>{t("print")} {t("u_pdf_2")}</button>}</div>
    {err && <p className="text-sm text-red-600">{err}</p>}
    {res && <div className="space-y-6"><h2 className="text-lg font-semibold">{title(res.title)}</h2>{res.sections.map((sectionValue, i) => (<section key={i} className="space-y-2">
      <p className="text-sm text-sub">{t("currency")}: {sectionValue.currency}{sectionValue.note && ` · ${translateCell(sectionValue.note)}`}</p>
      <div className="card overflow-x-auto p-0"><STable className="w-full text-sm"><THead><TR>{sectionValue.table.head.map((header, index) => <TH key={index} className="p-3 font-medium">{translateCell(header)}</TH>)}</TR></THead>
        <TBody>{sectionValue.table.rows.map((row, index) => <TR key={index} className={"border-t border-border " + (row.bold ? "bg-muted/50 font-semibold" : "")}>{row.cells.map((cell, j) => <TD key={j} className={"p-3 " + (typeof cell === "number" ? "text-right tabular-nums" : "")}>{typeof cell === "number" ? money(cell) : translateCell(cell)}</TD>)}</TR>)}</TBody></STable></div></section>))}</div>}
  </main>);
}
