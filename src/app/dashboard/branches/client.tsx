"use client";
import { errorMessage } from "@/lib/action-errors";
import { useEffect, useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { runBranchReport, createBranch } from "@/actions/branches";
import { useRun, form, ErrorText, Table } from "@/components/ui";
type Meta = Awaited<
  ReturnType<typeof import("@/actions/branches").branchesMeta>
>;
type BranchReport = Extract<
  Awaited<ReturnType<typeof runBranchReport>>,
  { ok: true }
>["data"];
/** Entèfas rapò pa filyal ak kreyasyon filyal. */
export default function Client({ meta }: { meta: Meta }) {
  const { translator: t, money } = useTranslator();
  const { pending, err, run } = useRun();
  const [report, setR] = useState<BranchReport | null>(null);
  const [filters, setF] = useState({ from: "", to: "" });
  const [dateError, setE2] = useState("");
  const load = () =>
    runBranchReport(filters).then((result) => {
      if (result.ok) {
        setR(result.data);
        setE2("");
      } else setE2(errorMessage(result, t));
    });
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, []);
  return (
    <main className="space-y-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">{t("t_branches")}</h1>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs">
          {t("date")} ⟶
          <input
            type="date"
            className="input"
            value={filters.from}
            onChange={(event) => setF({ ...filters, from: event.target.value })}
          />
        </label>
        <input
          type="date"
          className="input w-auto"
          value={filters.to}
          onChange={(event) => setF({ ...filters, to: event.target.value })}
        />
        <button className="btn" onClick={load}>
          OK
        </button>
      </div>
      <ErrorText e={dateError} />
      {report && (
        <>
          <Table
            empty={t("none")}
            head={[
              t("branch"),
              t("branchRevenue"),
              t("cogs"),
              t("grossProfit"),
              t("branchExpenses"),
              t("netProfit"),
              t("inventoryValue"),
            ]}
            rows={report.branches.map((branch) => [
              branch.name,
              money(branch.revenue),
              money(branch.cogs),
              money(branch.gross),
              money(branch.expenses),
              <b key="n" className={branch.net < 0 ? "text-red-600" : ""}>
                {money(branch.net)}
              </b>,
              money(branch.inventory),
            ])}
          />
          <h2 className="font-semibold">{t("cashiers")}</h2>
          <Table
            empty={t("none")}
            head={[t("branch"), t("cashier"), t("orders"), t("total")]}
            rows={report.cashiers.map((cashier) => [
              cashier.branch,
              cashier.cashier,
              cashier.orders,
              money(cashier.total),
            ])}
          />
        </>
      )}
      {meta.canCreate && (
        <form
          className="card flex flex-wrap gap-2"
          onSubmit={(event) => {
            const values = form(event);
            run(() => createBranch(values));
          }}
        >
          <input
            name="name"
            required
            placeholder={t("newBranch")}
            className="input w-56"
          />
          <input
            name="address"
            placeholder={t("u_address")}
            className="input w-56"
          />
          <input
            name="phone"
            placeholder={t("u_phone")}
            className="input w-40"
          />
          <button className="btn" disabled={pending}>
            {t("create")}
          </button>
          <ErrorText e={err} />
        </form>
      )}
      <p className="text-xs text-sub">
        {meta.primary} {t("u_branch_figures_use_journal_entri")}
      </p>
    </main>
  );
}
