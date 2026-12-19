"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { saveEmailSettings, sendTestEmail } from "@/actions/settings";
import { useRun, ErrorText } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/settings").emailSettingsData>>;
/** Seksyon konfigirasyon imèl antrepriz la (SMTP/Resend) ak tès. */
export default function EmailSection({ d: data }: { d: D }) {
  const { translator: t } = useTranslator(); const saveRun = useRun(), testRun = useRun(); const [values, setV] = useState({ ...data.config, secret: "" }); const [to, setTo] = useState(data.me); const [msg, setMsg] = useState("");
  const set = (patch: Partial<typeof values>) => setV(previous => ({ ...previous, ...patch }));
  return (<section className="card space-y-3"><h2 className="font-semibold">{t("mail_title")}</h2><p className="text-xs text-sub">{t("mail_hint")}</p>
    <label className="block text-sm">{t("mail_provider")}<select className="input mt-1" value={values.provider} onChange={event => set({ provider: event.target.value as typeof values.provider, secret: "" })}>
      <option value="env">{t("mail_env")}{data.envAvailable ? " ✓" : ""}</option><option value="smtp">SMTP</option><option value="resend">Resend</option></select></label>
    {values.provider !== "env" && <div className="grid gap-2 md:grid-cols-2"><label className="text-xs">{t("mail_fromName")}<input className="input" value={values.fromName} onChange={event => set({ fromName: event.target.value })} /></label>
      <label className="text-xs">{t("mail_fromEmail")}<input type="email" required className="input" value={values.fromEmail} onChange={event => set({ fromEmail: event.target.value })} /></label></div>}
    {values.provider === "smtp" && <div className="grid gap-2 md:grid-cols-3"><label className="text-xs md:col-span-2">{t("mail_host")}<input className="input" placeholder="smtp.gmail.com" value={values.smtpHost} onChange={event => set({ smtpHost: event.target.value })} /></label>
      <label className="text-xs">{t("mail_port")}<select className="input" value={values.smtpPort} onChange={event => set({ smtpPort: Number(event.target.value) })}>{[587, 465, 2525, 25].map(port => <option key={port} value={port}>{port}{port === 465 ? " (SSL)" : port === 587 ? " (STARTTLS)" : ""}</option>)}</select></label>
      <label className="text-xs">{t("mail_user")}<input className="input" autoComplete="off" value={values.smtpUser} onChange={event => set({ smtpUser: event.target.value })} /></label>
      <label className="text-xs md:col-span-2">{t("password")}<input type="password" autoComplete="new-password" className="input" placeholder={values.hasSecret ? t("mail_keep") : ""} value={values.secret} onChange={event => set({ secret: event.target.value })} /></label></div>}
    {values.provider === "resend" && <label className="block text-xs">{t("mail_apiKey")}<input type="password" autoComplete="new-password" className="input" placeholder={values.hasSecret ? t("mail_keep") : "re_…"} value={values.secret} onChange={event => set({ secret: event.target.value })} /></label>}
    <p className="text-xs text-sub">{t("mail_secretNote")}</p><ErrorText e={saveRun.err || testRun.err} />{msg && <p className="text-sm text-green-700">{msg}</p>}
    <div className="flex flex-wrap items-center gap-2"><button className="btn" disabled={saveRun.pending} onClick={() => saveRun.run(() => saveEmailSettings(values), () => { setMsg(t("saved")); set({ secret: "", hasSecret: values.hasSecret || !!values.secret }); })}>{t("save")}</button>
      <input type="email" className="input w-64" value={to} onChange={event => setTo(event.target.value)} /><button className="rounded-md border border-border px-4 py-2 text-sm" disabled={testRun.pending || !to} onClick={() => testRun.run(() => sendTestEmail(to), result => setMsg(`${t("mail_testOk")} (${result.via})`))}>{t("mail_test")}</button></div></section>);
}
