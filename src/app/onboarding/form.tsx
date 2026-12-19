"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import LangSwitch from "@/components/lang-switch";
import { createBusiness } from "@/actions/auth";
import { uploadLogo } from "@/actions/settings";
import { useRun, form, ErrorText } from "@/components/ui";
import Link from "next/link";
import Steps from "./steps";

export const COMMON_CURRENCIES = [
  "HTG",
  "USD",
  "EUR",
  "DOP",
  "CAD",
  "GBP",
  "MXN",
  "BRL",
  "CNY",
  "JPY",
  "CHF",
];
const DEFAULT_TZ = "America/Port-au-Prince";

/** Fòm kreyasyon antrepriz (non, deviz prensipal, lòt deviz). */
export default function Form({ hasBusiness }: { hasBusiness: boolean }) {
  const { translator: t } = useTranslator();
  const router = useRouter();
  const { pending, err, run } = useRun();
  const [extra, setExtra] = useState<string[]>(["USD"]);
  const [primary, setPrimary] = useState("HTG");
  // Zòn lè yo kalkile sèlman nan navigatè a: si yo kalkile sou sèvè a, zòn sèvè a (souvan UTC) pa koresponn ak pa kliyan an → erè hydration.
  const [zones, setZones] = useState<string[]>([DEFAULT_TZ]);
  const [tz, setTz] = useState(DEFAULT_TZ);
  useEffect(() => {
    if (typeof Intl.supportedValuesOf === "function")
      setZones(Intl.supportedValuesOf("timeZone"));
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TZ);
  }, []);

  return (
    <main className="grid min-h-screen place-items-center bg-muted p-4">
      <form
        className="card w-full max-w-2xl space-y-3"
        encType="multipart/form-data"
        onSubmit={(event) => {
          const formElement = event.currentTarget,
            values = form(event),
            file = (
              formElement.elements.namedItem("logo") as HTMLInputElement | null
            )?.files?.[0];
          run(
            () =>
              createBusiness({
                ...values,
                primaryCurrency: primary,
                supportedCurrencies: extra.filter(
                  (currencyCode) => currencyCode !== primary,
                ),
              }),
            async () => {
              if (file) {
                const formData = new FormData();
                formData.set("file", file);
                const result = await uploadLogo(formData);
                if (!result.ok) {
                  router.push("/onboarding/setup?logoError=1");
                  return;
                }
              }
              router.push("/onboarding/setup");
            },
          );
        }}
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">{t("t_onboarding")}</h1>
          <LangSwitch />
        </div>
        <Steps step={1} />
        <p className="text-sm text-sub">{t("onboardingIntro")}</p>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="name"
            required
            minLength={2}
            className="input"
            placeholder={t("businessName")}
          />
          <input
            name="category"
            className="input"
            placeholder={t("category")}
          />
          <input
            name="email"
            type="email"
            className="input"
            placeholder={t("email")}
          />
          <input name="phone" className="input" placeholder={t("phoneOpt")} />
          <input name="address" className="input" placeholder={t("address")} />
          <input name="country" className="input" placeholder={t("country")} />
          <input name="taxId" className="input" placeholder={t("taxId")} />
          <select
            name="timezone"
            className="input"
            value={tz}
            onChange={(event) => setTz(event.target.value)}
          >
            {zones.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
        </div>
        <textarea
          name="description"
          rows={2}
          className="input"
          placeholder={t("description")}
        />
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            {t("primaryCurrency")}
            <select
              className="input mt-1"
              value={primary}
              onChange={(event) => setPrimary(event.target.value)}
            >
              {COMMON_CURRENCIES.map((commonCurrency) => (
                <option key={commonCurrency}>{commonCurrency}</option>
              ))}
            </select>
          </label>
          <div className="text-sm">
            <p>{t("supportedCurrencies")}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {COMMON_CURRENCIES.filter(
                (commonCurrency) => commonCurrency !== primary,
              ).map((commonCurrency) => (
                <label key={commonCurrency} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={extra.includes(commonCurrency)}
                    onChange={() =>
                      setExtra((list) =>
                        list.includes(commonCurrency)
                          ? list.filter(
                              (currencyCode) => currencyCode !== commonCurrency,
                            )
                          : [...list, commonCurrency],
                      )
                    }
                  />
                  {commonCurrency}
                </label>
              ))}
            </div>
          </div>
        </div>
        <label className="block text-sm">
          {t("logo")}
          <input
            name="logo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="mt-1 block"
          />
        </label>
        <ErrorText e={err} />
        <button className="btn w-full py-3" disabled={pending}>
          {pending ? "…" : t("create")}
        </button>
        <Link href="/dashboard" className="block text-center text-sm underline">
          {t(hasBusiness ? "backToDashboard" : "ob_skip")}
        </Link>
      </form>
    </main>
  );
}
