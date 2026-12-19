"use client";
import {
  Table as STable,
  TableHeader as THead,
  TableBody as TBody,
  TableRow as TR,
  TableHead as TH,
  TableCell as TD,
} from "@/components/shadcn/table";
import { usePrompt } from "@/components/prompt";
import { useMemo, useState } from "react";
import { useTranslator } from "@/i18n/provider";
import {
  createAccountAction,
  updateAccountAction,
  deleteAccountAction,
  createFinancialAccountAction,
  toggleFinancialAccount,
  recordCapitalAction,
  manualEntryAction,
  reverseEntryAction,
  createPeriodAction,
  setPeriodClosedAction,
} from "@/actions/accounting";
import { useRun, form, ErrorText, Badge, Table, Select } from "@/components/ui";
type Data = Awaited<
  ReturnType<typeof import("@/actions/accounting").accountingData>
>;
const TYPES = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"];
type JournalLineDraft = {
  target: string;
  debit: string;
  credit: string;
  currency: string;
};

/** Entèfas kontablite a: plan kont, kont finansye, antre manyèl, peryòd. */
export default function Client({ d: data }: { d: Data }) {
  const [ask, promptEl] = usePrompt();
  const { translator: t, money, date } = useTranslator();
  const { pending, err, run } = useRun();
  const [tab, setTab] = useState("coa");
  const [edit, setEdit] = useState<{
    id: string;
    name: string;
    parentId: string;
    isGroup: boolean;
    branchId: string;
  } | null>(null);
  const [faLedger, setFaLedger] = useState(""); // kont kontab chwazi pou nouvo kont kès la
  const [cap, setCap] = useState<Record<string, string>>({});
  const [debts, setDebts] = useState<
    { party: string; amount: string; currency: string }[]
  >([]);
  const [lines, setLines] = useState<JournalLineDraft[]>([
    { target: "", debit: "", credit: "", currency: data.primary },
    { target: "", debit: "", credit: "", currency: data.primary },
  ]);
  const [query, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const tabs: [string, string][] = [
    ["coa", "tab_coa"],
    ["fa", "tab_fa"],
    ["capital", "tab_capital"],
    ["journal", "tab_journal"],
    ["periods", "tab_periods"],
  ];
  const parents = data.coa
    .filter((account) => account.group || account.system)
    .map((account) => ({
      id: account.id,
      name: `${account.code} – ${account.name}`,
    })); // paran = gwoup oswa kont sistèm
  // Filyal: yon sèl filyal → chan an bloke sou filyal prensipal la; "locked" → filyal la soti nan gwoup kont lan.
  const single = data.branches.length <= 1,
    branchName = (id: string) =>
      data.branches.find((branch) => branch.id === id)?.name ??
      t("allBranches");
  const branchField = (props: {
    name?: string;
    value?: string;
    onChange?: (value: string) => void;
    locked?: string;
  }) =>
    single || props.locked ? (
      <select className="input" disabled value="">
        <option value="">
          {props.locked
            ? branchName(props.locked)
            : (data.branches[0]?.name ?? t("allBranches"))}
        </option>
      </select>
    ) : (
      <select
        name={props.name}
        className="input"
        {...(props.onChange
          ? {
              value: props.value,
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) =>
                props.onChange!(event.target.value),
            }
          : { defaultValue: "" })}
      >
        <option value="">{t("allBranches")}</option>
        {data.branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name}
          </option>
        ))}
      </select>
    );
  const faById = useMemo(
    () =>
      new Map(
        data.fas.map((financialAccount) => [
          financialAccount.id,
          financialAccount,
        ]),
      ),
    [data.fas],
  );
  const targets = [
    ...data.coa
      .filter((account) => !account.group && !account.cash)
      .map((account) => ({
        id: "a:" + account.id,
        name: `${account.code} – ${account.name}`,
      })),
    ...data.fas
      .filter((financialAccount) => financialAccount.active)
      .map((financialAccount) => ({
        id: "f:" + financialAccount.id,
        name: `🏦 ${financialAccount.name} (${financialAccount.currency})`,
      })),
  ];
  const sameCur =
    lines.every(
      (line) => line.target.startsWith("a:") && line.currency === data.primary,
    ) ||
    lines.every(
      (line) =>
        !line.target ||
        (line.target.startsWith("a:") && line.currency === data.primary) ||
        faById.get(line.target.slice(2))?.currency === data.primary,
    );
  const totalDebit = lines.reduce(
      (total, line) => total + (Number(line.debit) || 0),
      0,
    ),
    totalCredit = lines.reduce(
      (total, line) => total + (Number(line.credit) || 0),
      0,
    );
  const updateLine = (i: number, patch: Partial<JournalLineDraft>) =>
    setLines((lines) =>
      lines.map((line, j) => (j === i ? { ...line, ...patch } : line)),
    );
  const entries = data.entries.filter(
    (entry) =>
      !query ||
      (entry.number + entry.description + entry.source)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <main className="space-y-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">{t("t_accounting")}</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={
              "rounded-full border border-border px-4 py-2 text-sm " +
              (tab === key ? "bg-primary text-white" : "bg-white")
            }
          >
            {t(label)}
          </button>
        ))}
      </div>
      <ErrorText e={err} />

      {tab === "coa" && (
        <>
          {data.flags.create && (
            <form
              className="card grid gap-2 md:grid-cols-7"
              onSubmit={(event) => {
                const values = form(event);
                run(() => createAccountAction(values as any));
              }}
            >
              <input
                name="code"
                required
                className="input"
                placeholder={t("accountCode")}
              />
              <input
                name="name"
                required
                className="input"
                placeholder={t("description")}
              />
              <select name="type" className="input">
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t("at_" + type)}
                  </option>
                ))}
              </select>
              <Select
                name="parentId"
                items={parents}
                placeholder={t("parentAccount")}
              />
              {branchField({ name: "branchId" })}
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isGroup" /> {t("groupAccount")}
              </label>
              <button className="btn" disabled={pending}>
                {t("create")}
              </button>
            </form>
          )}
          <Table
            empty={t("none")}
            head={[
              t("accountCode"),
              t("description"),
              t("r_type"),
              t("branch"),
              t("balance"),
              "",
            ]}
            rows={data.coa.map((account) => [
              account.code,
              <span
                key="n"
                className={account.group ? "font-medium" : ""}
                style={{ paddingLeft: account.depth * 16 }}
              >
                {account.name}
                {account.group && (
                  <span className="ml-2">
                    <Badge>{t("groupAccount")}</Badge>
                  </span>
                )}
                {account.system && (
                  <span className="ml-2 text-xs text-sub">({t("system")})</span>
                )}
              </span>,
              t("at_" + account.type),
              account.cashTree ? (
                <span key="b" className={account.branchId ? "" : "text-sub"}>
                  {branchName(account.effectiveBranchId)}
                </span>
              ) : (
                "—"
              ),
              money(account.balance, data.primary),
              <span key="a" className="space-x-3">
                {data.flags.update && (
                  <button
                    className="underline"
                    onClick={() =>
                      setEdit({
                        id: account.id,
                        name: account.name,
                        parentId: account.parentId,
                        isGroup: account.group,
                        branchId: account.branchId,
                      })
                    }
                  >
                    {t("edit")}
                  </button>
                )}
                {data.flags.delete && !account.system && !account.used && (
                  <button
                    className="underline"
                    disabled={pending}
                    onClick={() => run(() => deleteAccountAction(account.id))}
                  >
                    {t("delete")}
                  </button>
                )}
              </span>,
            ])}
          />
          {edit && (
            <form
              className="card flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                run(
                  () => updateAccountAction(edit),
                  () => setEdit(null),
                );
              }}
            >
              <input
                className="input w-64"
                value={edit.name}
                onChange={(event) =>
                  setEdit({ ...edit, name: event.target.value })
                }
              />
              <select
                className="input w-64"
                value={edit.parentId}
                onChange={(event) =>
                  setEdit({ ...edit, parentId: event.target.value })
                }
              >
                <option value="">{t("parentAccount")}</option>
                {parents
                  .filter((parent) => parent.id !== edit.id)
                  .map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.name}
                    </option>
                  ))}
              </select>
              {branchField({
                value: edit.branchId,
                onChange: (value) => setEdit({ ...edit, branchId: value }),
              })}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={edit.isGroup}
                  onChange={(event) =>
                    setEdit({ ...edit, isGroup: event.target.checked })
                  }
                />{" "}
                {t("groupAccount")}
              </label>
              <button className="btn">{t("save")}</button>
              <button
                type="button"
                className="px-3"
                onClick={() => setEdit(null)}
              >
                {t("cancel")}
              </button>
            </form>
          )}
        </>
      )}

      {tab === "fa" && (
        <>
          {data.flags.create && (
            <form
              className="card grid gap-2 md:grid-cols-5"
              onSubmit={(event) => {
                const values = form(event);
                run(() => createFinancialAccountAction(values));
              }}
            >
              <input
                name="name"
                required
                className="input"
                placeholder={t("description")}
              />
              <select
                name="currency"
                className="input"
                defaultValue={data.primary}
              >
                {data.currencies.map((currency) => (
                  <option key={currency}>{currency}</option>
                ))}
              </select>
              <select
                name="chartAccountId"
                required
                className="input"
                value={faLedger}
                onChange={(event) => setFaLedger(event.target.value)}
              >
                <option value="">{t("linkedLedger")}</option>
                {data.coa
                  .filter((account) => account.cash)
                  .map((account) => (
                    <option
                      key={account.id}
                      value={account.id}
                    >{`${account.code} – ${account.name}`}</option>
                  ))}
              </select>
              {branchField({
                name: "branchId",
                locked:
                  data.coa.find((account) => account.id === faLedger)
                    ?.effectiveBranchId || undefined,
              })}
              <button className="btn" disabled={pending}>
                {t("create")}
              </button>
            </form>
          )}
          <Table
            empty={t("none")}
            head={[
              t("description"),
              t("currency"),
              t("linkedLedger"),
              t("branch"),
              t("balance"),
              t("status"),
              "",
            ]}
            rows={data.fas.map((financialAccount) => [
              financialAccount.name,
              financialAccount.currency,
              data.coa.find(
                (account) => account.id === financialAccount.chartAccountId,
              )?.code ?? "",
              data.branches.find(
                (branch) => branch.id === financialAccount.branchId,
              )?.name ?? t("allBranches"),
              money(financialAccount.balance, financialAccount.currency),
              <Badge key="s" tone={financialAccount.active ? "ok" : "bad"}>
                {financialAccount.active ? t("active") : "OFF"}
              </Badge>,
              data.flags.update ? (
                <button
                  key="t"
                  className="underline"
                  disabled={pending}
                  onClick={() =>
                    run(() => toggleFinancialAccount(financialAccount.id))
                  }
                >
                  {financialAccount.active ? t("disable") : t("enable")}
                </button>
              ) : (
                ""
              ),
            ])}
          />
        </>
      )}

      {tab === "capital" && data.flags.create && (
        <form
          className="card space-y-3"
          onSubmit={(event) => {
            const values = form(event);
            run(
              () =>
                recordCapitalAction({
                  date: values.date,
                  description: values.description,
                  lines: Object.entries(cap)
                    .filter(([, value]) => Number(value) > 0)
                    .map(([financialAccountId, amount]) => ({
                      financialAccountId,
                      amount,
                    })),
                  debts: debts.filter(
                    (debt) => debt.party && Number(debt.amount) > 0,
                  ),
                }),
              () => {
                setCap({});
                setDebts([]);
              },
            );
          }}
        >
          <p className="text-sm text-sub">{t("capitalNote")}</p>
          <div className="grid gap-2 md:grid-cols-2">
            <input
              name="date"
              type="date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="input"
            />
            <input
              name="description"
              className="input"
              placeholder={t("description")}
            />
          </div>
          <h3 className="text-sm font-medium">{t("capitalLines")}</h3>
          <div className="grid gap-2 md:grid-cols-3">
            {data.fas
              .filter((financialAccount) => financialAccount.active)
              .map((financialAccount) => (
                <label key={financialAccount.id} className="text-xs">
                  {financialAccount.name} ({financialAccount.currency})
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input"
                    value={cap[financialAccount.id] ?? ""}
                    onChange={(event) =>
                      setCap({
                        ...cap,
                        [financialAccount.id]: event.target.value,
                      })
                    }
                  />
                </label>
              ))}
          </div>
          <h3 className="text-sm font-medium">{t("initialDebts")}</h3>
          {debts.map((debt, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="input"
                placeholder={t("party")}
                value={debt.party}
                onChange={(event) =>
                  setDebts((lines) =>
                    lines.map((line, j) =>
                      j === i ? { ...line, party: event.target.value } : line,
                    ),
                  )
                }
              />
              <input
                type="number"
                min="0"
                step="any"
                className="input w-32"
                placeholder={t("amount")}
                value={debt.amount}
                onChange={(event) =>
                  setDebts((lines) =>
                    lines.map((line, j) =>
                      j === i ? { ...line, amount: event.target.value } : line,
                    ),
                  )
                }
              />
              <select
                className="input w-24"
                value={debt.currency}
                onChange={(event) =>
                  setDebts((lines) =>
                    lines.map((line, j) =>
                      j === i
                        ? { ...line, currency: event.target.value }
                        : line,
                    ),
                  )
                }
              >
                {data.currencies.map((currency) => (
                  <option key={currency}>{currency}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setDebts((lines) => lines.filter((_, j) => j !== i))
                }
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-sm underline"
            onClick={() =>
              setDebts((lines) => [
                ...lines,
                { party: "", amount: "", currency: data.primary },
              ])
            }
          >
            {t("addDebt")}
          </button>
          <div>
            <button className="btn" disabled={pending}>
              {t("save")}
            </button>
          </div>
        </form>
      )}
      {tab === "capital" && (
        <Table
          empty={t("none")}
          head={["#", t("date"), t("description")]}
          rows={data.entries
            .filter((entry) => entry.source === "CAPITAL")
            .map((entry) => [
              entry.number,
              date(entry.date),
              entry.description,
            ])}
        />
      )}

      {tab === "journal" && (
        <>
          {data.flags.create && (
            <form
              className="card space-y-2"
              onSubmit={(event) => {
                const values = form(event);
                run(
                  () =>
                    manualEntryAction({
                      date: values.date,
                      description: values.description,
                      lines: lines
                        .filter((line) => line.target)
                        .map((line) => ({
                          accountId: line.target.startsWith("a:")
                            ? line.target.slice(2)
                            : undefined,
                          financialAccountId: line.target.startsWith("f:")
                            ? line.target.slice(2)
                            : undefined,
                          debit: Number(line.debit) || 0,
                          credit: Number(line.credit) || 0,
                          currency: line.currency,
                        })),
                    }),
                  () =>
                    setLines((lines) =>
                      lines.map((line) => ({ ...line, debit: "", credit: "" })),
                    ),
                );
              }}
            >
              <h2 className="font-semibold">{t("manualEntry")}</h2>
              <div className="grid gap-2 md:grid-cols-[160px_1fr]">
                <input
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="input"
                />
                <input
                  name="description"
                  required
                  minLength={3}
                  className="input"
                  placeholder={t("description")}
                />
              </div>
              {lines.map((line, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <select
                    className="input min-w-64 flex-1"
                    value={line.target}
                    onChange={(event) =>
                      updateLine(i, {
                        target: event.target.value,
                        currency: event.target.value.startsWith("f:")
                          ? faById.get(event.target.value.slice(2))!.currency
                          : line.currency,
                      })
                    }
                  >
                    <option value="">{t("account")}…</option>
                    {targets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input w-32"
                    placeholder={t("r_debit")}
                    value={line.debit}
                    onChange={(event) =>
                      updateLine(i, {
                        debit: event.target.value,
                        credit: event.target.value ? "" : line.credit,
                      })
                    }
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input w-32"
                    placeholder={t("r_credit")}
                    value={line.credit}
                    onChange={(event) =>
                      updateLine(i, {
                        credit: event.target.value,
                        debit: event.target.value ? "" : line.debit,
                      })
                    }
                  />
                  <select
                    className="input w-24"
                    disabled={line.target.startsWith("f:")}
                    value={line.currency}
                    onChange={(event) =>
                      updateLine(i, { currency: event.target.value })
                    }
                  >
                    {data.currencies.map((currency) => (
                      <option key={currency}>{currency}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setLines((lines) =>
                        lines.length > 2
                          ? lines.filter((_, j) => j !== i)
                          : lines,
                      )
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-4 text-sm">
                <button
                  type="button"
                  className="underline"
                  onClick={() =>
                    setLines((lines) => [
                      ...lines,
                      {
                        target: "",
                        debit: "",
                        credit: "",
                        currency: data.primary,
                      },
                    ])
                  }
                >
                  {t("addLine")}
                </button>
                {sameCur && (
                  <span
                    className={
                      Math.abs(totalDebit - totalCredit) < 0.005
                        ? "text-green-700"
                        : "text-red-600"
                    }
                  >
                    {t("balanceDiff")}:{" "}
                    {money(totalDebit - totalCredit, data.primary)}
                  </span>
                )}
              </div>
              <button className="btn" disabled={pending}>
                {t("save")}
              </button>
            </form>
          )}
          <input
            className="input max-w-xs"
            placeholder={t("search")}
            value={query}
            onChange={(event) => setQ(event.target.value)}
          />
          <div className="space-y-2">
            {entries.map((entry) => (
              <div key={entry.id} className="card p-0">
                <button
                  className="flex w-full flex-wrap items-center gap-3 p-3 text-left text-sm"
                  onClick={() => setOpen(open === entry.id ? null : entry.id)}
                >
                  <b>{entry.number}</b>
                  <span>{date(entry.date)}</span>
                  <span className="flex-1">{entry.description}</span>
                  <Badge>{entry.source || "–"}</Badge>
                  {entry.reversed && (
                    <Badge tone="bad">{t("reversedLbl")}</Badge>
                  )}
                </button>
                {open === entry.id && (
                  <div className="border-t border-border p-3 text-sm">
                    <STable className="w-full">
                      <TBody>
                        {entry.lines.map((line, i) => (
                          <TR key={i}>
                            <TD>
                              {line.account}
                              {line.fa && (
                                <span className="text-sub"> · {line.fa}</span>
                              )}
                            </TD>
                            <TD className="text-right tabular-nums">
                              {line.debit
                                ? money(line.debit, line.currency)
                                : ""}
                            </TD>
                            <TD className="text-right tabular-nums">
                              {line.credit
                                ? money(line.credit, line.currency)
                                : ""}
                            </TD>
                          </TR>
                        ))}
                      </TBody>
                    </STable>
                    {data.flags.cancel &&
                      !entry.reversed &&
                      !entry.isReversal && (
                        <button
                          className="mt-2 underline"
                          disabled={pending}
                          onClick={async () => {
                            const reason = await ask(t("description"));
                            if (reason)
                              run(() => reverseEntryAction(entry.id, reason));
                          }}
                        >
                          {t("reverse")}
                        </button>
                      )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "periods" && (
        <>
          <p className="text-sm text-sub">{t("periodsNote")}</p>
          {data.flags.approve && (
            <form
              className="card flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                const values = form(event);
                run(() => createPeriodAction(values));
              }}
            >
              <input
                name="name"
                required
                className="input w-48"
                placeholder={t("periodName")}
              />
              <label className="text-xs">
                {t("startDate")}
                <input name="start" type="date" required className="input" />
              </label>
              <label className="text-xs">
                {t("endDate")}
                <input name="end" type="date" required className="input" />
              </label>
              <button className="btn" disabled={pending}>
                {t("create")}
              </button>
            </form>
          )}
          <Table
            empty={t("none")}
            head={[
              t("periodName"),
              t("startDate"),
              t("endDate"),
              t("status"),
              "",
            ]}
            rows={data.periods.map((period) => [
              period.name,
              date(period.start),
              date(period.end),
              <Badge key="s" tone={period.closed ? "bad" : "ok"}>
                {period.closed ? t("closedLbl") : t("openLbl")}
              </Badge>,
              data.flags.approve ? (
                <button
                  key="b"
                  className="underline"
                  disabled={pending}
                  onClick={() =>
                    run(() => setPeriodClosedAction(period.id, !period.closed))
                  }
                >
                  {period.closed ? t("reopenPeriod") : t("closePeriod")}
                </button>
              ) : (
                ""
              ),
            ])}
          />
        </>
      )}
      {promptEl}
    </main>
  );
}
