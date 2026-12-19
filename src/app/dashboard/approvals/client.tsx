"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import {
  decideApproval,
  withdrawApproval,
  saveApprovalPolicy,
} from "@/actions/approvals";
import { useRun, ErrorText, Badge } from "@/components/ui";
type Data = Awaited<
  ReturnType<typeof import("@/actions/approvals").approvalsData>
>;
type Policy = NonNullable<Data["policy"]>;
const TONE: Record<string, "ok" | "bad" | "warn" | undefined> = {
  APPROVED: "ok",
  REJECTED: "bad",
  PENDING: "warn",
  CANCELLED: undefined,
};

/** Entèfas bwat apwobasyon an: deside demann yo epi konfigire politik la. */
export default function Client({ d: data }: { d: Data }) {
  const { translator: t, money } = useTranslator();
  const router = useRouter();
  const { pending, err, run } = useRun();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [policyValue, setPol] = useState<Policy | null>(data.policy);
  const [saved, setSaved] = useState(false);
  const go = (params: { view?: string; type?: string }) =>
    router.push(
      `/dashboard/approvals?${new URLSearchParams({ view: params.view ?? data.view, ...((params.type ?? "") ? { type: params.type! } : {}) })}`,
    );
  const PolicyToggle = ({ k: field }: { k: keyof Policy }) => (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={!!policyValue?.[field]}
        onChange={(event) =>
          setPol(
            (policy) => policy && { ...policy, [field]: event.target.checked },
          )
        }
      />
      {t("ap_pol_" + field)}
    </label>
  );
  const PolicyAmount = ({ k: field }: { k: keyof Policy }) => (
    <label className="text-xs">
      {t("ap_pol_" + field)} ({data.primary})
      <input
        type="number"
        min={0}
        className="input"
        value={Number(policyValue?.[field] ?? 0)}
        onChange={(event) =>
          setPol(
            (policy) =>
              policy && { ...policy, [field]: Number(event.target.value) || 0 },
          )
        }
      />
    </label>
  );
  return (
    <main className="space-y-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">{t("t_approvals")}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {(["todo", "mine", "history"] as const).map((view) => (
          <button
            key={view}
            onClick={() => go({ view: view })}
            className={
              "rounded-full border border-border px-4 py-2 text-sm " +
              (data.view === view ? "bg-primary text-white" : "bg-white")
            }
          >
            {t("ap_view_" + view)}
          </button>
        ))}
        <select
          aria-label={t("mv_type")}
          className="input ml-auto w-auto"
          defaultValue=""
          onChange={(event) => go({ type: event.target.value })}
        >
          <option value="">{t("ap_allTypes")}</option>
          {data.types.map((type) => (
            <option key={type} value={type}>
              {t("ap_type_" + type)}
            </option>
          ))}
        </select>
      </div>
      <ErrorText e={err} />
      <div className="space-y-3">
        {data.rows.map((request) => (
          <section key={request.id} className="card space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{t("ap_type_" + request.type)}</Badge>
              <Badge tone={TONE[request.status]}>
                {t("ap_st_" + request.status)}
              </Badge>
              <span className="text-xs text-sub">
                {request.date} · {t("ap_requestedBy")} {request.requester}
              </span>
              {request.amount !== null && (
                <b className="ml-auto">
                  {money(request.amount, request.currency)}
                </b>
              )}
            </div>
            <p className="text-sm">
              {request.link ? (
                <Link className="underline" href={request.link}>
                  {request.summary}
                </Link>
              ) : (
                request.summary
              )}
            </p>
            {request.reason && (
              <p className="text-xs text-sub">
                {t("u_reason_2")}: {request.reason}
              </p>
            )}
            {request.decider && (
              <p className="text-xs text-sub">
                {t("ap_decidedBy")} {request.decider} · {request.decided}
                {request.note && ` · “${request.note}”`}
              </p>
            )}
            {request.error && request.status === "PENDING" && (
              <p className="text-xs text-red-600">
                {t("ap_lastError")}: {request.error}
              </p>
            )}
            {request.canDecide && (
              <div className="flex flex-wrap gap-2">
                <input
                  className="input max-w-sm"
                  placeholder={t("ap_note")}
                  value={notes[request.id] ?? ""}
                  onChange={(event) =>
                    setNotes({ ...notes, [request.id]: event.target.value })
                  }
                />
                <button
                  className="btn"
                  disabled={pending}
                  onClick={() =>
                    run(() =>
                      decideApproval({
                        id: request.id,
                        approve: true,
                        note: notes[request.id],
                      }),
                    )
                  }
                >
                  {t("approve")}
                </button>
                <button
                  className="rounded-md border border-border px-4 py-2 text-sm text-red-600"
                  disabled={pending}
                  onClick={() =>
                    run(() =>
                      decideApproval({
                        id: request.id,
                        approve: false,
                        note: notes[request.id],
                      }),
                    )
                  }
                >
                  {t("reject")}
                </button>
              </div>
            )}
            {data.view === "mine" &&
              request.status === "PENDING" &&
              !["EXPENSE", "PURCHASE_ORDER"].includes(request.type) && (
                <button
                  className="text-sm underline"
                  disabled={pending}
                  onClick={() => run(() => withdrawApproval(request.id))}
                >
                  {t("ap_withdraw")}
                </button>
              )}
          </section>
        ))}
        {data.rows.length === 0 && <p className="text-sub">{t("none")}</p>}
      </div>
      {policyValue && (
        <section className="card space-y-3">
          <h2 className="font-semibold">{t("ap_policy")}</h2>
          <p className="text-xs text-sub">{t("ap_policyHint")}</p>
          <div className="grid gap-2 text-sm md:grid-cols-2">
            <PolicyToggle k="refunds" />
            <PolicyToggle k="orderCancellation" />
            <PolicyToggle k="stockAdjustments" />
            <PolicyToggle k="financialCorrections" />
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            <PolicyAmount k="stockAdjustThreshold" />
            <PolicyAmount k="purchaseThreshold" />
            <PolicyAmount k="expenseThreshold" />
          </div>
          <button
            className="btn"
            disabled={pending}
            onClick={() => {
              setSaved(false);
              run(
                () => saveApprovalPolicy(policyValue),
                () => setSaved(true),
              );
            }}
          >
            {t("save")}
          </button>
          {saved && <span className="ml-2 text-green-700">{t("saved")}</span>}
        </section>
      )}
    </main>
  );
}
