import { cookies } from "next/headers";
import { LOCALES, DEFAULT_LOCALE, type Locale, type Key, translate, fmtMoney, fmtDate } from "./dict";
/** Li lang itilizatè a nan cookie a (HT pa defo). */
export async function getLocale(): Promise<Locale> {
  const cookieValue = (await cookies()).get("locale")?.value;
  return (LOCALES as readonly string[]).includes(cookieValue ?? "") ? (cookieValue as Locale) : DEFAULT_LOCALE;
}
/** Zouti tradiksyon/fòma pou konpozan sèvè yo. */
export async function getTranslate() {
  const locale = await getLocale();
  return {
    locale,
    translate: (key: string) => translate(locale, key),
    money: (value: number, currency?: string) => fmtMoney(locale, value, currency),
    date: (date: string | Date) => fmtDate(locale, date)
  };
}
