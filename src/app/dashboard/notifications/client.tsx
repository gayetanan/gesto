"use client";
import { useTranslator } from "@/i18n/provider";
import { markAllRead, checkAlertsNow } from "@/actions/notifications";
import { useRun, ErrorText, Badge } from "@/components/ui";
/** Entèfas lis notifikasyon yo. */
export default function Client({ rows }: { rows: Awaited<ReturnType<typeof import("@/actions/notifications").listNotifications>> }) {
  const { translator: t } = useTranslator(); const { pending, err, run } = useRun();
  return (<main className="max-w-3xl space-y-4 p-4 md:p-8"><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">{t("t_notifications")}</h1>
    <button className="ml-auto rounded-md border border-border px-3 py-2 text-sm" disabled={pending} onClick={() => run(checkAlertsNow)}>{t("checkAlerts")}</button><button className="btn" disabled={pending} onClick={() => run(markAllRead)}>{t("markAllRead")}</button></div><ErrorText e={err} />
    <ul className="card divide-y divide-border p-0">{rows.map(notification => <li key={notification.id} className={"flex items-center gap-3 p-3 text-sm " + (notification.read ? "text-sub" : "font-medium")}><Badge tone={notification.read ? undefined : "warn"}>{notification.type}</Badge><span className="flex-1">{notification.message}</span><span className="text-xs text-sub">{notification.date}</span></li>)}
      {rows.length === 0 && <li className="p-6 text-sub">{t("none")}</li>}</ul></main>);
}
