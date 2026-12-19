import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import Form from "./form";
/** Paj onboarding: kreye premye antrepriz itilizatè a. */
export default async function Onboarding() {
  const uid = ((await auth())?.user as any)?.id as string | undefined;
  if (!uid) redirect("/login");
  return (
    <Form
      hasBusiness={
        (await db.businessMember.count({
          where: { userId: uid, active: true },
        })) > 0
      }
    />
  );
}
