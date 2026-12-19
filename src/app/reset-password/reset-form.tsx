"use client";
import { errorMessage } from "@/lib/action-errors";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { resetPassword } from "@/actions/account";
/** Fòm nouvo modpas ak token imèl la. */
export default function ResetForm({ email, token }: { email: string; token: string }) {
  const { translator: t } = useTranslator(); const [pending, start] = useTransition(); const [err, setErr] = useState(""); const [ok, setOk] = useState(false);
  return (<main className="grid min-h-screen place-items-center bg-muted"><form className="card w-96 space-y-3" onSubmit={event => { event.preventDefault(); const password = String(new FormData(event.currentTarget).get("password")); start(async () => { const result = await resetPassword({ email, token, password }); if (result.ok) setOk(true); else setErr(errorMessage(result, t)); }); }}>
    <h1 className="text-xl font-semibold">{t("setPassword")}</h1><p className="text-sm text-sub">{email}</p>
    {!ok && <><input name="password" type="password" minLength={8} required placeholder={t("newPassword")} className="input" />{err && <p className="text-sm text-red-600">{err}</p>}<button className="btn w-full" disabled={pending}>{t("setPassword")}</button></>}
    {ok && <p className="text-sm text-green-700">{t("passwordChanged")}</p>}
    <p className="text-sm"><Link href="/login" className="underline">{t("backToLogin")}</Link></p></form></main>);
}
