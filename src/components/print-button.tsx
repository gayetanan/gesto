"use client";
import { useTranslator } from "@/i18n/provider";
/** Bouton pou enprime paj la. */
export default function PrintButton() { const { translator: t } = useTranslator(); return <button className="btn no-print mt-4" onClick={() => window.print()}>{t("print")}</button>; }
