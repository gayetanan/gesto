import { taxData } from "@/actions/tax";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj taks sou vant. */
export default async function Page() { try { return <Client d={await taxData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
