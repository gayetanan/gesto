"use client";
import { errorMessage } from "@/lib/action-errors";
import { useActionState, useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import {
  RPR_Result,
  requestPasswordReset,
  resetPassword,
} from "@/actions/account";
import { emailInput, EmailInputTs } from "@/lib/validations/validation.client";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
interface Props {
  email: string;
  token: string;
}
const INITIAL: RPR_Result = { ok: false, errors: [] };
/** Fòm nouvo modpas ak token imèl la. */
export default function ResetForm({ email, token }: Props) {
  const { translator: t } = useTranslator();
  const emailForm = useForm<EmailInputTs>({
    defaultValues: { email: "" },
    resolver: zodResolver(emailInput),
  });

  const [state, dispatcher, isPending] = useActionState(
    (prevState: RPR_Result, payload: { email: string }) => {
      return requestPasswordReset({ prevState, payload });
    },
    INITIAL,
  );
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  const onSubmit: SubmitHandler<EmailInputTs> = async (values) => {};

  return (
    <main className="grid min-h-screen place-items-center bg-muted">
      <form
        className="card w-96 space-y-3"
        onSubmit={emailForm.handleSubmit(onSubmit)}
      >
        <h1 className="text-xl font-semibold">{t("setPassword")}</h1>
        <p className="text-sm text-sub">{email}</p>

        {ok && <p className="text-sm text-green-700">{t("passwordChanged")}</p>}
        <p className="text-sm">
          <Link href="/login" className="underline">
            {t("backToLogin")}
          </Link>
        </p>
      </form>
    </main>
  );
}
