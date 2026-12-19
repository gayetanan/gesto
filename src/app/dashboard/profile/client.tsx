"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import {
  updateProfile,
  changePassword,
  twofaStart,
  twofaConfirm,
  twofaDisable,
} from "@/actions/account";
import { useRun, form, ErrorText, Badge } from "@/components/ui";
type P = Awaited<ReturnType<typeof import("@/actions/account").profileData>>;
/** Entèfas pwofil: enfòmasyon, modpas, 2FA. */
export default function Client({
  p: profile,
  need2fa,
}: {
  p: P;
  need2fa?: boolean;
}) {
  const { translator: t } = useTranslator();
  const profileRun = useRun(),
    passwordRun = useRun(),
    twoFactorRun = useRun(),
    [done, setDone] = useState("");
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(
    null,
  );
  const [codes, setCodes] = useState<string[] | null>(null);
  const [on, setOn] = useState(profile.twofa);
  return (
    <main className="max-w-xl space-y-5 p-4 md:p-8">
      <h1 className="text-2xl font-semibold">{t("t_profile")}</h1>
      {need2fa && !profile.twofa && (
        <p className="rounded-md bg-red-100 p-3 text-sm text-red-900">
          {t("twofaRequiredBanner")}
        </p>
      )}
      {profile.mustChange && (
        <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
          {t("mustChangeBanner")}
        </p>
      )}
      <form
        className="card space-y-2"
        onSubmit={(event) => {
          const values = form(event);
          profileRun.run(
            () => updateProfile(values),
            () => setDone("✓"),
          );
        }}
      >
        <p className="text-sm text-sub">{profile.email}</p>
        <input
          name="name"
          required
          defaultValue={profile.name}
          className="input"
          placeholder={t("fullName")}
        />
        <input
          name="phone"
          defaultValue={profile.phone}
          className="input"
          placeholder={t("phoneOpt")}
        />
        <ErrorText e={profileRun.err} />
        <button className="btn" disabled={profileRun.pending}>
          {t("save")}
        </button>
        {done && <span className="ml-2 text-green-700">{done}</span>}
      </form>
      <form
        className="card space-y-2"
        onSubmit={(event) => {
          const formElement = event.currentTarget,
            values = form(event);
          passwordRun.run(
            () =>
              changePassword({ current: values.current, next: values.next }),
            () => {
              formElement.reset();
              setDone(t("passwordChanged"));
            },
          );
        }}
      >
        <h2 className="font-semibold">{t("changePassword")}</h2>
        <input
          name="current"
          type="password"
          required
          className="input"
          placeholder={t("currentPassword")}
        />
        <input
          name="next"
          type="password"
          minLength={8}
          required
          className="input"
          placeholder={t("newPassword")}
        />
        <ErrorText e={passwordRun.err} />
        <button className="btn" disabled={passwordRun.pending}>
          {t("changePassword")}
        </button>
      </form>
      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold">{t("twofa")}</h2>
          <Badge tone={on ? "ok" : undefined}>
            {on ? t("twofaOn") : t("twofaOff")}
          </Badge>
        </div>
        <ErrorText e={twoFactorRun.err} />
        {codes && (
          <div className="rounded-md bg-muted p-3 text-sm">
            <p className="font-medium">{t("recoveryCodes")}</p>
            <ul
              data-testid="recovery-codes"
              className="mt-2 grid grid-cols-2 gap-1 font-mono"
            >
              {codes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
          </div>
        )}
        {!on && !setup && (
          <button
            className="btn"
            disabled={twoFactorRun.pending}
            onClick={() =>
              twoFactorRun.run(twofaStart, (setup) => setSetup(setup))
            }
          >
            {t("twofaEnable")}
          </button>
        )}
        {!on && setup && (
          <form
            className="space-y-2"
            onSubmit={(event) => {
              const values = form(event);
              twoFactorRun.run(
                () => twofaConfirm(values.code),
                (result) => {
                  setCodes(result.recoveryCodes);
                  setOn(true);
                  setSetup(null);
                },
              );
            }}
          >
            <p className="text-sm text-sub">{t("twofaScan")}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR" width={220} height={220} />
            <code
              data-testid="totp-secret"
              className="block break-all rounded bg-muted p-2 text-sm"
            >
              {setup.secret}
            </code>
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              className="input"
              placeholder={t("twofaCode")}
            />
            <button className="btn" disabled={twoFactorRun.pending}>
              {t("twofaConfirm")}
            </button>
          </form>
        )}
        {on && (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              const values = form(event);
              twoFactorRun.run(
                () => twofaDisable(values),
                () => {
                  setOn(false);
                  setCodes(null);
                },
              );
            }}
          >
            <input
              name="password"
              type="password"
              required
              className="input w-48"
              placeholder={t("currentPassword")}
            />
            <input
              name="code"
              required
              className="input w-56"
              placeholder={t("twofaCodeOrRecovery")}
            />
            <button
              className="rounded-md border border-border px-4 py-2 text-sm"
              disabled={twoFactorRun.pending}
            >
              {t("twofaDisable")}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
