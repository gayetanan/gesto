"use client";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { LOCALES, LOCALE_NAMES } from "@/i18n/dict";
import { setLocale } from "@/actions/locale";
/** Seleksyon lang (HT/FR/EN). */
export default function LangSwitch() {
  const { locale, translator } = useTranslator();
  const router = useRouter();
  return (
    <select
      aria-label={translator("language")}
      className="input w-auto py-1 text-xs"
      value={locale}
      onChange={async (event) => {
        // mete lang nan cookie ak nan baz done itilizatè a si li konekte
        await setLocale(event.target.value);
        router.refresh();
      }}
    >
      {LOCALES.map((locale) => (
        <option key={locale} value={locale}>
          {LOCALE_NAMES[locale]}
        </option>
      ))}
    </select>
  );
}
