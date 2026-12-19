import { isAppError } from "@/lib/app-error";
import { redirect } from "next/navigation";
import { setupData } from "@/actions/onboarding";
import Setup from "./setup";
/** Paj etap 2 onboarding: filyal, deviz, to chanj, logo. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ logoError?: string }>;
}) {
  const query = await searchParams;
  let data;
  try {
    data = await setupData();
  } catch (error) {
    if (isAppError(error, "UNAUTHENTICATED")) redirect("/login");
    if (isAppError(error, "NO_BUSINESS")) redirect("/onboarding");
    redirect("/dashboard");
  }
  return <Setup d={data} logoError={!!query.logoError} />;
}
