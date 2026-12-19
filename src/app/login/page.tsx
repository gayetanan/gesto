"use client";
import LoginForm from "@/components/LoginForm";
import { useState } from "react";

/** Paj koneksyon (ak etap kòd 2FA si nesesè). */
export default function Login() {
  const [formType, setformType] = useState<"login" | "need2fa">("login");
  const handleFormType = (type: "login" | "need2fa") => setformType(type);
  return <LoginForm formType={formType} setFormType={handleFormType} />;
}
