"use client";
import { errorMessage } from "@/lib/action-errors";
import { useCallback, useEffect, useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { listAttachments, uploadAttachment, deleteAttachment } from "@/actions/attachments";
import { Modal, ErrorText } from "@/components/ui";
type AttachmentList = Awaited<ReturnType<typeof listAttachments>>;

/** Panèl fichye atache: lis, telechaje, ajoute, efase. */
export function AttachmentsPanel({ entity, entityId }: { entity: string; entityId: string }) {
  const { translator: t, date } = useTranslator(); const [permissionsInfo, setL] = useState<AttachmentList | null>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(() => { listAttachments(entity, entityId).then(setL).catch(event => setErr(String(event.message ?? event))); }, [entity, entityId]);
  useEffect(load, [load]);
  async function eventValue(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return; setBusy(true);
    const formData = new FormData(); formData.set("entity", entity); formData.set("entityId", entityId); formData.set("file", file);
    const result = await uploadAttachment(formData); setBusy(false); event.target.value = ""; if (result.ok) { setErr(""); load(); } else setErr(errorMessage(result, t));
  }
  return (<section className="card space-y-2"><h3 className="font-semibold">{t("attachments")}</h3>
    <ul className="divide-y divide-border text-sm">{permissionsInfo?.files.map(file => <li key={file.id} className="flex items-center gap-3 py-2"><a className="flex-1 underline" href={file.url} target="_blank" rel="noopener noreferrer">{file.name}</a><span className="text-xs text-sub">{file.size ? `${(file.size / 1024).toFixed(0)} KB · ` : ""}{date(file.date)}</span>
      {permissionsInfo.canDelete && !file.external && <button onClick={async () => { const result = await deleteAttachment(file.id); if (result.ok) load(); else setErr(errorMessage(result, t)); }}>✕</button>}</li>)}{permissionsInfo && permissionsInfo.files.length === 0 && <li className="py-2 text-sub">{t("none")}</li>}</ul>
    {permissionsInfo?.canUpload && <label className="block text-sm"><span className="text-sub">{t("uploadFile")} · {t("fileRules")}</span><input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" disabled={busy} onChange={eventValue} className="mt-1 block" /></label>}<ErrorText e={err} /></section>);
}
/** Bouton 📎 ki ouvri panèl fichye atache yo nan yon fenèt. */
export function AttachmentsButton({ entity, entityId }: { entity: string; entityId: string }) {
  const { translator: t } = useTranslator(); const [open, setOpen] = useState(false);
  return <>{<button className="underline" onClick={() => setOpen(true)} title={t("attachments")}>📎</button>}{open && <Modal title={t("attachments")} onClose={() => setOpen(false)}><AttachmentsPanel entity={entity} entityId={entityId} /></Modal>}</>;
}
