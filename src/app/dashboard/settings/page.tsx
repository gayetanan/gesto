import { settingsData, emailSettingsData } from "@/actions/settings";
import NoAccess from "@/components/no-access";
import Client from "./client";
import EmailSection from "./email-section";
/** Paj paramèt (+ seksyon imèl pou moun ki ka modifye). */
export default async function Page() {
  try { const data = await settingsData(), mail = data.canEdit ? await emailSettingsData() : null;
    return <>{<Client d={data} />}{mail && <div className="max-w-3xl px-4 pb-8 md:px-8"><EmailSection d={mail} /></div>}</>; }
  catch (error: any) { return <NoAccess e={error} />; }
}
