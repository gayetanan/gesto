"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { requestPasswordReset } from "@/actions/account";
/** Paj 'Mwen bliye modpas': mande lyen reyinisyalizasyon pa imèl. */
export default function ForgotPassword() {
  const { translator: t } = useTranslator(); const [pending, start] = useTransition(); const [done, setDone] = useState(false);
  return (<main className="grid min-h-screen place-items-center bg-muted"><form className="card w-96 space-y-3" onSubmit={event => { event.preventDefault(); const email = String(new FormData(event.currentTarget).get("email")); start(async () => { await requestPasswordReset(email); setDone(true); }); }}>
    <h1 className="text-xl font-semibold">{t("forgotPassword")}</h1>
    <input name="email" type="email" required placeholder={t("email")} className="input" />
    {done && <p className="text-sm text-green-700">{t("resetSent")}</p>}
    <button className="btn w-full" disabled={pending}>{t("sendResetLink")}</button>
    <p className="text-sm"><Link href="/login" className="underline">{t("backToLogin")}</Link></p></form></main>);
}
