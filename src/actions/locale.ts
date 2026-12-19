"use server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { LOCALES } from "@/i18n/dict";
/** Chanje lang entèfas la (cookie 'locale'). */
export async function setLocale(locale: string) {

  if (!(LOCALES as readonly string[]).includes(locale)) return;

  (await cookies()).set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const uid = ((await auth())?.user as any)?.id as string | undefined;
  if (uid) await db.user.update({ where: { id: uid }, data: { locale: locale } }).catch(() => { });
}
