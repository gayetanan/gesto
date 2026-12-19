import { redirect } from "next/navigation";
import { getTranslate } from "@/i18n/server";
import NoBusiness from "./no-business";
import { isAppError } from "@/lib/app-error";
import { newRef } from "@/lib/internal-error";
import { unstable_rethrow } from "next/navigation";
/** Afiche 'pa gen aksè', oswa voye sou onboarding/2FA si se rezon an. */
export default async function NoAccess({ e: error }: { e: unknown }) {
  unstable_rethrow(error);
  if (isAppError(error, "NO_BUSINESS")) {
    return <NoBusiness />;
  }
  if (isAppError(error, "UNAUTHENTICATED")) redirect("/login");
  if (isAppError(error, "TWOFA_REQUIRED"))
    redirect("/dashboard/profile?need2fa=1");
  const { translate } = await getTranslate();
  // Erè ki pa atann (Prisma, bug...): pa montre mesaj brit la, log li ak yon ref.
  if (!isAppError(error)) {
    const ref = newRef();
    console.error(`[page-error ${ref}]`, error);
    return (
      <main className="p-8">
        {translate("errServer")} ({translate("errRef")}: {ref})
      </main>
    );
  }
  return (
    <main className="p-8">
      {translate("noAccess")} {translate(error.message)}
    </main>
  );
}
