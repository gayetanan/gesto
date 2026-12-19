import { profileData } from "@/actions/account";
import Client from "./client";
import NoAccess from "@/components/no-access";
/** Paj pwofil (ka mande aktive 2FA si politik la egzije l). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ need2fa?: string }>;
}) {
  const query = await searchParams;
  try {
    return <Client p={await profileData()} need2fa={!!query.need2fa} />;
  } catch (error) {
    return <NoAccess e={error} />;
  }
}
