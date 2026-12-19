"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "./shadcn/toast";
import { Dialog, DialogContent } from "@/components/shadcn/dialog";
import { Badge as ShadBadge } from "@/components/shadcn/badge";
import { DataTable } from "@/components/data-table";
import showToast from "./Toast";
import NoBusiness from "./no-business";
import { errorMessage, type ActionResult } from "@/lib/action-errors";
import { useTranslator } from "@/i18n/provider";
export type { ActionResult };

/** Runs a server action, shows its error, refreshes server data on success. */
export function useRun() {
  const router = useRouter();
  const { translator: t } = useTranslator();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  /** A result shaped { pending: true } means "sent for approval": show a notice instead of running the success callback. */
  const run = <T,>(
    action: () => Promise<ActionResult<T>>,
    after?: (data: T) => void,
  ) =>
    start(async () => {
      const result = await action();
      if (!result.ok) setErr(errorMessage(result, t));
      else {
        setErr("");
        if (
          result.data &&
          typeof result.data === "object" &&
          (result.data as { pending?: unknown }).pending === true
        )
          showToast({ title: t("sentForApproval"), type: "info" });
        else after?.(result.data);
        router.refresh();
      }
    });
  return { pending, err, setErr, run };
}
/** Li valè yon fòm HTML an objè {non: valè}. */
export const form = (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<
    string,
    string
  >;
};
/** shadcn/ui Dialog (accessible: focus trap, Esc, labelled). */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent title={title}>{children}</DialogContent>
    </Dialog>
  );
}
/** Afiche yon mesaj erè si genyen. */
export const ErrorText = ({ e: message }: { e: string }) =>
  message === "NO_BUSINESS" ? (
    <NoBusiness compact />
  ) : message ? (
    <p className="text-sm text-red-600">{message}</p>
  ) : null;
/** Etikèt estati (avètisman, ok, move). */
export const Badge = ({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: "warn" | "ok" | "bad";
}) => (
  <ShadBadge
    variant={
      tone === "warn"
        ? "secondary"
        : tone === "ok"
          ? "default"
          : tone === "bad"
            ? "destructive"
            : "outline"
    }
  >
    {children}
  </ShadBadge>
);
/** Every list table: TanStack sorting + pagination (see components/data-table.tsx). */
export function Table({
  head,
  rows,
  empty,
}: {
  head: string[];
  rows: React.ReactNode[][];
  empty: string;
}) {
  return <DataTable head={head} rows={rows} empty={empty} />;
}
/** Lis dewoulant (select) senp. */
export const Select = ({
  name,
  items,
  placeholder,
  required,
}: {
  name: string;
  items: { id: string; name: string }[];
  placeholder?: string;
  required?: boolean;
}) => (
  <select name={name} required={required} className="input">
    {placeholder && <option value="">{placeholder}</option>}
    {items.map((i) => (
      <option key={i.id} value={i.id}>
        {i.name}
      </option>
    ))}
  </select>
);
