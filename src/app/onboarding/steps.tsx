"use client";
import { useTranslator } from "@/i18n/provider";
/** Endikatè etap onboarding (1 oswa 2). */
export default function Steps({ step }: { step: 1 | 2 }) {
  const { translator: t } = useTranslator();
  return (
    <ol className="flex gap-2 text-xs">
      {[t("ob_step1"), t("ob_step2")].map((label, i) => (
        <li
          key={label}
          className={
            "flex-1 rounded-full px-3 py-1 text-center " +
            (i + 1 === step
              ? "bg-primary text-white"
              : i + 1 < step
                ? "bg-green-100 text-green-800"
                : "bg-muted text-sub")
          }
        >
          {i + 1}. {label}
        </li>
      ))}
    </ol>
  );
}
