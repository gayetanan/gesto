"use client";
import { useRef, useState } from "react";
import { Dialog, DialogContent } from "@/components/shadcn/dialog";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { useTranslator } from "@/i18n/provider";
/** Accessible replacement for window.prompt: `const [ask, promptEl] = usePrompt(); const v = await ask(label, default)` – render {promptEl}. Resolves null on cancel. */
export function usePrompt() {
  const { translator: t } = useTranslator(); const [state, setSt] = useState<{ title: string } | null>(null); const [val, setVal] = useState(""); const res = useRef<((value: string | null) => void) | null>(null);
  const ask = (title: string, def = "") => new Promise<string | null>(resolve => { res.current?.(null); res.current = resolve; setVal(def); setSt({ title }); });
  const close = (value: string | null) => { res.current?.(value); res.current = null; setSt(null); };
  const dialogElement = state ? <Dialog open onOpenChange={open => { if (!open) close(null); }}><DialogContent title={state.title}>
    <form className="space-y-3" onSubmit={event => { event.preventDefault(); close(val); }}><Input autoFocus aria-label={state.title} value={val} onChange={event => setVal(event.target.value)} />
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => close(null)}>{t("cancel")}</Button><Button type="submit">{t("ok")}</Button></div></form></DialogContent></Dialog> : null;
  return [ask, dialogElement] as const;
}
