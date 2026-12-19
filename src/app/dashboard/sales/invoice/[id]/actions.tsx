"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { emailInvoice } from "@/actions/documents";
import { useRun, ErrorText, Badge } from "@/components/ui";
/** Bouton fakti: enprime, telechaje PDF, voye pa imèl ak istorik. */
export default function Actions({ id, number, email, history }: { id: string; number: string; email: string; history: { id: string; to: string; status: string; error: string; date: string }[] }) {
  const { translator: t } = useTranslator(); const { pending, err, run } = useRun(); const [to, setTo] = useState(email); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [open, setOpen] = useState(false);
  return (<div className="no-print w-full max-w-[8.5in] space-y-2"><div className="flex flex-wrap items-center gap-2">
      <button className="btn" onClick={() => window.print()}>{t("print")}</button><a className="rounded-md border border-border px-4 py-2 text-sm" href={`/api/documents/invoice/${id}`}>{t("inv_downloadPdf")}</a>
      <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={() => setOpen(open => !open)}>{t("inv_email")}</button><Link className="ml-auto text-sm underline" href={`/dashboard/pos/receipt/${id}`}>{t("inv_receipt80")}</Link></div>
    {open && <form className="card space-y-2" onSubmit={event => { event.preventDefault(); setOk(false); run(() => emailInvoice({ orderId: id, to, message: msg || undefined }), () => setOk(true)); }}>
      <input type="email" required className="input" placeholder={t("email")} value={to} onChange={event => setTo(event.target.value)} /><textarea className="input" rows={2} placeholder={t("inv_message")} value={msg} onChange={event => setMsg(event.target.value)} />
      <button className="btn" disabled={pending}>{pending ? "…" : `${t("inv_send")} ${number}`}</button>{ok && <span className="ml-2 text-green-700">{t("emailSent")}</span>}<ErrorText e={err} /></form>}
    {history.length > 0 && <ul className="text-xs text-sub">{history.map(log => <li key={log.id}>{log.date} · {log.to} · <Badge tone={log.status === "SENT" ? "ok" : "bad"}>{t("em_" + log.status)}</Badge>{log.error && ` · ${log.error}`}</li>)}</ul>}</div>);
}
