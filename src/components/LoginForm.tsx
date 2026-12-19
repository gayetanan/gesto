"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import LangSwitch from "@/components/lang-switch";

import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { LoginInputs, loginSchema } from "@/lib/validations/validation.client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/shadcn/button";
import { Spinner } from "@/components/shadcn/spinner";
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldError,
} from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/shadcn/input-group";
import { EyeIcon } from "lucide-react";
import showToast from "@/components/Toast";
import { authPrecheck, LoginType } from "@/actions/account";
const INITIAL: LoginType = {
  ok: false,
  errors: [],
};

interface Props {
  formType: "login" | "need2fa";
  setFormType: (type: "login" | "need2fa") => void;
}

export default function LoginForm({ formType, setFormType }: Props) {
  const [showPassword, setShowPassword] = useState<"text" | "password">(
    "password",
  );

  const [loginState, dispatcher, isPending] = useActionState(
    async (prevState: LoginType, payload: LoginInputs) => {
      return authPrecheck({ prevState: prevState, payload });
    },
    INITIAL,
  );

  const need2fa = loginState.ok && loginState.data.needs2fa;

  const { translator } = useTranslator();

  const form = useForm<LoginInputs>({
    defaultValues: {
      type: formType,
      email: "",
      password: "",
      code: "",
    },
    resolver: zodResolver(loginSchema),
  });

  const submit = async (inputs: LoginInputs) =>
    startTransition(() => dispatcher(inputs));

  useEffect(() => {
    if (!loginState.ok) {
      loginState.errors.forEach((error) => {
        // `message` se yon kle i18n (oswa yon mesaj Zod: translator retounen l jan l ye).
        const message = translator(error.message);
        const errorField = error.field as "email" | "password";
        if (error.field) form.setError(errorField, { message });
        else
          showToast({
            title: translator("login"),
            description: error.ref
              ? `${message} (${translator("errRef")}: ${error.ref})`
              : message,
          });
      });
    }
  }, [loginState]);

  useEffect(() => {
    if (loginState.ok && loginState.data.needs2fa) {
      form.setValue("type", formType);
      setFormType("need2fa");
    }
  }, [loginState]);

  const onSubmit: SubmitHandler<LoginInputs> = (data) => {
    submit(data);
  };

  return (
    <main className="grid min-h-screen place-items-center bg-muted">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="card w-96 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Gesto</h1>
          <LangSwitch />
        </div>

        <FieldGroup>
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => {
              return (
                <Field>
                  <FieldLabel htmlFor={field.name}></FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    name={field.name}
                    placeholder={translator(field.name)}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError>{fieldState.error?.message}</FieldError>
                  )}
                </Field>
              );
            }}
          />
        </FieldGroup>
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => {
            return (
              <>
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    type={showPassword}
                    name={field.name}
                    placeholder={translator(field.name)}
                    aria-invalid={fieldState.invalid}
                    onClick={(e) => {
                      if (fieldState.invalid)
                        form.resetField(field.name, { defaultValue: "" });
                    }}
                  />
                  <InputGroupAddon
                    align={"inline-end"}
                    className="cursor-pointer"
                    onClick={() => {
                      setShowPassword(
                        showPassword === "text" ? "password" : "text",
                      );
                    }}
                  >
                    <EyeIcon />
                  </InputGroupAddon>
                </InputGroup>
                {fieldState.invalid && (
                  <FieldError>
                    {translator(fieldState.error?.message || "")}
                  </FieldError>
                )}
              </>
            );
          }}
        />

        {formType === "need2fa" && (
          <FieldGroup>
            <Controller
              name="code"
              control={form.control}
              render={({ field, fieldState }) => (
                <>
                  <Input
                    {...field}
                    name={field.name}
                    type="text"
                    autoFocus
                    autoComplete="one-time-code"
                    placeholder={translator("twofaCodeOrRecovery")}
                  />
                  {fieldState.invalid && (
                    <FieldError>
                      {translator(fieldState.error?.message || "")}
                    </FieldError>
                  )}
                </>
              )}
            />
          </FieldGroup>
        )}

        <Button className="w-full" type="submit" disabled={isPending}>
          {isPending && !need2fa ? (
            <Spinner />
          ) : need2fa ? (
            translator("continueBtn")
          ) : (
            translator("login")
          )}
        </Button>

        <p className="text-sm text-sub">
          {translator("noAccountYet")}{" "}
          <Link href="/register" className="underline">
            {translator("register")}
          </Link>
        </p>
        <p className="text-sm">
          <Link href="/forgot-password" className="underline">
            {translator("forgotPassword")}
          </Link>
        </p>
      </form>
    </main>
  );
}
