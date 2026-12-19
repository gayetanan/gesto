"use client";
import { createContext, useContext } from "react";
import { type Locale, type Key, translate, fmtMoney, fmtDate } from "./dict";
const LocaleContext = createContext<Locale>("ht");

interface Props {
  locale: Locale;
  children: React.ReactNode;
}

/** Founisè lang pou konpozan kliyan yo. */
export function I18nProvider({ locale, children }: Props) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}
/** Client hook: language(key), money(n, cur), date(iso) follow the user's language. */
export function useTranslator() {
  const locale = useContext(LocaleContext);
  return {
    locale,
    translator: (key: string) => translate(locale, key),
    money: (value: number, currency?: string) =>
      fmtMoney(locale, value, currency),
    date: (date: string | Date) => fmtDate(locale, date),
  };
}
