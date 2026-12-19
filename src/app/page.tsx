import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
/** Paj akèy: voye sou tablodbò si konekte, sinon sou koneksyon. */
export default async function Home() {
  redirect((await auth()) ? "/dashboard" : "/login");
}
