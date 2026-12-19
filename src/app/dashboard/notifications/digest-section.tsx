"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { saveDigest, sendDigestNow } from "@/actions/digest";
import { useRun, ErrorText, Badge } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/digest").digestData>>;
/** Seksyon konfigirasyon rezime imèl chak jou. */
export default function DigestSection({ d: data }: { d: D }) {
  const { translator: t } = useTranslator(); const saveRun = useRun(), sendRun = useRun(); const [settings, setV] = useState(data.cfg.types.length ? data.cfg : { ...data.cfg, types: data.types }); const [msg, setMsg] = useState("");
  const toggleItem = (field: "types" | "recipients", item: string) => setV(previous => ({ ...previous, [field]: previous[field].includes(item) ? previous[field].filter(entry => entry !== item) : [...previous[field], item] }));
  return (<section className="card space-y-3"><h2 className="font-semibold">{t("dg_title")}</h2><p className="text-xs text-sub">{t("dg_hint")}</p>{!data.configured && <p className="rounded-md bg-amber-100 p-2 text-xs text-amber-900">{t("em_NOT_CONFIGURED")} — <a className="underline" href="/dashboard/settings">{t("mail_title")}</a></p>}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.enabled} onChange={event => setV({ ...settings, enabled: event.target.checked })} />{t("dg_enabled")}</label>
    <div className="text-sm"><p className="font-medium">{t("dg_types")}</p><div className="mt-1 flex flex-wrap gap-3">{data.types.map(type => <label key={type} className="flex items-center gap-1"><input type="checkbox" checked={settings.types.includes(type)} onChange={() => toggleItem("types", type)} />{t("nt_" + type)}</label>)}</div></div>
    <div className="text-sm"><p className="font-medium">{t("dg_recipients")}</p><div className="mt-1 grid gap-1 md:grid-cols-2">{data.members.map(member => <label key={member.id} className="flex items-center gap-2"><input type="checkbox" checked={settings.recipients.includes(member.id)} onChange={() => toggleItem("recipients", member.id)} />{member.name} <span className="text-xs text-sub">{member.email} · {member.role}</span></label>)}</div></div>
    <ErrorText e={saveRun.err || sendRun.err} />{msg && <p className="text-sm text-green-700">{msg}</p>}
    <div className="flex gap-2"><button className="btn" disabled={saveRun.pending} onClick={() => saveRun.run(() => saveDigest(settings), () => setMsg(t("saved")))}>{t("save")}</button><button className="rounded-md border border-border px-4 py-2 text-sm" disabled={sendRun.pending || !data.configured} onClick={() => sendRun.run(sendDigestNow, result => setMsg(`✓ ${result.sent}`))}>{t("dg_sendNow")}</button></div>
    {data.logs.length > 0 && <ul className="text-xs text-sub">{data.logs.map(log => <li key={log.id}>{log.date} · {log.to} · <Badge tone={log.status === "SENT" ? "ok" : "bad"}>{t("em_" + log.status)}</Badge></li>)}</ul>}</section>);
}
