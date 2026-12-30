import ResetForm from "./reset-form";
/** Paj reyinisyalize modpas (depi lyen imèl la). */
export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const { email = "", token = "" } = await searchParams;
  return <ResetForm email={email} token={token} />;
}
