"use client";
import { useEffect, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { diagnoseFailure } from "@/components/network-status";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Kò paj erè yo (error.tsx). An pwodiksyon Next kache mesaj erè sèvè a (sèlman `digest`),
 * kidonk nou mande /api/health pou konnen si se entènèt la, baz done a, oswa yon lòt pwoblèm.
 * `digest` la menm ak sa ki nan log sèvè a: itilizatè a ka bay li pou sipò.
 */
export default function ErrorView({ error, reset }: Props) {
  const { translator: t } = useTranslator();
  const router = useRouter();
  const [reason, setReason] = useState<string>("errPageLoad");

  useEffect(() => {
    console.error(error);
    diagnoseFailure().then(result => setReason(result === "errServer" ? "errPageLoad" : result));
  }, [error]);

  // refresh() rechaje done sèvè yo; reset() re-afiche segman an.
  const retry = () => startTransition(() => { router.refresh(); reset(); });

  return (
    <div role="alert" className="card mx-auto mt-10 max-w-md space-y-3 text-center">
      <p className="font-semibold">{t(reason)}</p>
      {error.digest && <p className="text-xs text-sub">{t("errRef")}: {error.digest}</p>}
      <button className="btn" onClick={retry}>{t("retry")}</button>
    </div>
  );
}
