"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { completeSetup } from "@/actions/onboarding";
import { useRun, ErrorText } from "@/components/ui";
import Steps from "../steps";
type Data = Awaited<
  ReturnType<typeof import("@/actions/onboarding").setupData>
>;
type BranchDraft = {
  id?: string;
  name: string;
  address: string;
  phone: string;
};
interface Props {
  d: Data;
  logoError: boolean;
}

/** Entèfas etap 2 onboarding: konfigire filyal, to chanj ak logo. */
export default function Setup({ d: data, logoError }: Props) {
  const { translator } = useTranslator();
  const router = useRouter();
  const { pending, err, run } = useRun();
  
  const [branches, setBranches] = useState<BranchDraft[]>(
    data.branches.map((branch) => ({
      id: branch.id,
      name: branch.name === "Main" ? "" : branch.name,
      address: branch.address,
      phone: branch.phone,
    })),
  );
  const [rates, setRates] = useState(
    data.foreign.map((rate) => ({
      code: rate.code,
      rate: rate.rate ? String(rate.rate) : "",
    })),
  );
  const updateBranch = (i: number, patch: Partial<BranchDraft>) =>
    setBranches((branches) =>
      branches.map((branch, j) => (j === i ? { ...branch, ...patch } : branch)),
    );
  return (
    <main className="grid min-h-screen place-items-center bg-muted p-4">
      <form
        className="card w-full max-w-2xl space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () =>
              completeSetup({
                branches: branches.map((branch) => ({
                  ...branch,
                  name: branch.name.trim() || "Main",
                })),
                rates,
              }),
            () => router.push("/dashboard"),
          );
        }}
      >
        <h1 className="text-xl font-semibold">{data.business}</h1>
        <Steps step={2} />
        {logoError && (
          <p className="rounded-md bg-amber-100 p-2 text-sm text-amber-900">
            {translator("ob_logoError")}
          </p>
        )}
        <p className="text-sm text-sub">{translator("ob_setupIntro")}</p>
        <section className="space-y-2">
          <h2 className="font-medium">{translator("ob_branches")}</h2>
          {branches.map((branch, i) => (
            <div
              key={i}
              className="grid gap-2 md:grid-cols-[1fr_1fr_160px_auto]"
            >
              <input
                required={i > 0}
                minLength={2}
                className="input"
                placeholder={
                  i === 0 ? translator("ob_mainBranch") : translator("branch")
                }
                value={branch.name}
                onChange={(event) =>
                  updateBranch(i, { name: event.target.value })
                }
              />
              <input
                className="input"
                placeholder={translator("address")}
                value={branch.address}
                onChange={(event) =>
                  updateBranch(i, { address: event.target.value })
                }
              />
              <input
                className="input"
                placeholder={translator("phoneOpt")}
                value={branch.phone}
                onChange={(event) =>
                  updateBranch(i, { phone: event.target.value })
                }
              />
              {!branch.id ? (
                <button
                  type="button"
                  aria-label={translator("delete")}
                  onClick={() =>
                    setBranches((branches) =>
                      branches.filter((_, j) => j !== i),
                    )
                  }
                >
                  ✕
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          <button
            type="button"
            className="text-sm underline"
            onClick={() =>
              setBranches((branches) => [
                ...branches,
                { name: "", address: "", phone: "" },
              ])
            }
          >
            + {translator("newBranch")}
          </button>
        </section>
        {rates.length > 0 && (
          <section className="space-y-2">
            <h2 className="font-medium">{translator("rates")}</h2>
            {rates.map((rateValue, i) => (
              <label
                key={rateValue.code}
                className="flex items-center gap-2 text-sm"
              >
                1 {rateValue.code} =
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input w-36"
                  value={rateValue.rate}
                  onChange={(event) =>
                    setRates((rates) =>
                      rates.map((rate, j) =>
                        j === i ? { ...rate, rate: event.target.value } : rate,
                      ),
                    )
                  }
                />
                {data.primary}
              </label>
            ))}
            <p className="text-xs text-sub">{translator("ob_ratesHint")}</p>
          </section>
        )}
        <ErrorText e={err} />
        <div className="flex items-center gap-3">
          <button className="btn flex-1 py-3" disabled={pending}>
            {pending ? "…" : translator("ob_finish")}
          </button>
          <Link href="/dashboard" className="text-sm underline">
            {translator("ob_skip")}
          </Link>
        </div>
        <p className="text-xs text-sub">{translator("ob_next")}</p>
      </form>
    </main>
  );
}
