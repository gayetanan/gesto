"use client";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { startTransition, useActionState, useEffect } from "react";
import { registerUser, RegisterResult } from "@/actions/auth";
import showToast from "@/components/Toast";
import { useTranslator } from "@/i18n/provider";
import LangSwitch from "@/components/lang-switch";
import {
  RegisterInputs,
  registerSchema,
} from "@/lib/validations/validation.client";
import { Button } from "@/components/shadcn/button";
import { Spinner } from "@/components/shadcn/spinner";
import { Field, FieldError, FieldGroup } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";

const FIELDS: {
  name: keyof RegisterInputs;
  type: string;
  placeholder: string;
  autoComplete: string;
}[] = [
  { name: "name", type: "text", placeholder: "fullName", autoComplete: "name" },
  { name: "email", type: "email", placeholder: "email", autoComplete: "email" },
  {
    name: "password",
    type: "password",
    placeholder: "password",
    autoComplete: "new-password",
  },
  { name: "phone", type: "tel", placeholder: "phoneOpt", autoComplete: "tel" },
];

const INITIAL: RegisterResult = { ok: false, errors: [] };

/** Paj enskripsyon nouvo itilizatè. */
export default function Register() {
  const { translator: translator } = useTranslator();
  const form = useForm<RegisterInputs>({
    defaultValues: { name: "", email: "", password: "", phone: "" },
    resolver: zodResolver(registerSchema),
  });

  // Sèvè a kreye kont lan, konekte itilizatè a epi redirije l sou /onboarding.
  const [state, dispatcher, isPending] = useActionState(
    (prevState: RegisterResult, payload: RegisterInputs) =>
      registerUser({ prevState, payload }),
    INITIAL,
  );

  useEffect(() => {
    if (state.ok) return;
    state.errors.forEach((error) => {
      const message = translator(error.message);
      const fieldName = error.field as keyof RegisterInputs | undefined;
      if (fieldName && fieldName in form.getValues())
        form.setError(fieldName, { message });
      else
        showToast({
          title: translator("register"),
          description: error.ref
            ? `${message} (${translator("errRef")}: ${error.ref})`
            : message,
        });
    });
  }, [state]);

  const onSubmit: SubmitHandler<RegisterInputs> = (values) =>
    startTransition(() => dispatcher(values));

  return (
    <main className="min-h-screen grid place-items-center bg-muted">
      <form
        className="card w-96 space-y-3"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">
            {translator("createAccount")}
          </h1>
          <LangSwitch />
        </div>
        <FieldGroup>
          {FIELDS.map(({ name, type, placeholder, autoComplete }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id={field.name}
                    type={type}
                    autoComplete={autoComplete}
                    placeholder={
                      translator(placeholder) +
                      (name === "password" ? " (8+)" : "")
                    }
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError>
                      {translator(fieldState.error?.message ?? "")}
                    </FieldError>
                  )}
                </Field>
              )}
            />
          ))}
        </FieldGroup>
        <Button className="w-full" type="submit" disabled={isPending}>
          {isPending ? <Spinner /> : translator("register")}
        </Button>
      </form>
    </main>
  );
}
