"use client";
import { useActionState, startTransition } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { requestPasswordReset, RPR_Result } from "@/actions/account";
import { emailInput, EmailInputTs } from "@/lib/validations/validation.client";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field, FieldGroup, FieldError } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";

const INITIAL: RPR_Result = { ok: false, errors: [] };
/** Paj 'Mwen bliye modpas': mande lyen reyinisyalizasyon pa imèl. */

export default function ForgotPassword() {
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

  const onSubmit: SubmitHandler<EmailInputTs> = async (values) => {
    startTransition(() => dispatcher(values));
  };

  return (
    <main className="grid min-h-screen place-items-center bg-muted">
      <form
        className="card w-96 space-y-3"
        onSubmit={emailForm.handleSubmit(onSubmit)}
      >
        <h1 className="text-xl font-semibold">{t("forgotPassword")}</h1>
        <FieldGroup>
          <Controller
            name="email"
            control={emailForm.control}
            render={({ fieldState, field }) => {
              return (
                <Field>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    type="email"
                    id={field.name}
                    placeholder={t("email")}
                  />

                  {fieldState.invalid && (
                    <FieldError>
                      {t(fieldState.error?.message ?? "")}
                    </FieldError>
                  )}
                </Field>
              );
            }}
          />
        </FieldGroup>
        <button className="btn w-full" disabled={isPending}>
          {t("sendResetLink")}
        </button>
        {/* {done && <p className="text-sm text-green-700">{t("resetSent")}</p>}
        <button className="btn w-full" disabled={pending}>
          {t("sendResetLink")}
        </button> */}
        <p className="text-sm">
          <Link href="/login" className="underline">
            {t("backToLogin")}
          </Link>
        </p>
      </form>
    </main>
  );
}
