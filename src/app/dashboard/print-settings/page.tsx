import { printSettingsData } from "@/actions/documents";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj preferans enpresyon. */
export default async function Page() { try { return <Client d={await printSettingsData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
