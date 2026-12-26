"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import showToast from "@/components/Toast";

/**
 * Detekte lè machin itilizatè a pèdi entènèt (evènman `offline`/`online` navigatè a).
 * - Offline: yon bandwòl rete anlè paj la tank koneksyon an pa tounen.
 * - Online ankò: toast "koneksyon an tounen" + router.refresh() pou rechaje done yo.
 * Remak: `navigator.onLine === true` vle di sèlman gen yon rezo (Wi-Fi/kab), pa ke entènèt la mache vre.
 * Se poutèt sa paj erè yo verifye /api/health tou (gade `diagnoseFailure`).
 */
export default function NetworkStatus() {
  const { translator: t } = useTranslator();
  const router = useRouter();
  const [online, setOnline] = useState(true);

  // toggler
  useEffect(() => {
    setOnline(navigator.onLine);
    const goOffline = () => setOnline(false);
    const goOnline = () => {
      setOnline(true);
      showToast({ title: t("backOnline"), type: "success" });
      router.refresh();
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [router, t]);
  // disabled html body
  useEffect(() => {
    if (!online) {
      const main = document.querySelector("main");
      return main?.setAttribute("inert", "true");
    }
    const main = document.querySelector("main");
    return main?.removeAttribute("inert");
  }, [online]);

  if (online) return null;
  return (
    <div
      role="alert"
      className="no-print fixed inset-x-0 top-0 z-50 bg-foreground px-4 py-2 text-center text-sm font-medium text-white"
    >
      {t("errOffline")}
    </div>
  );
}

/**
 * Lè yon bagay echwe kote kliyan an, chèche konnen poukisa:
 * - "errOffline": machin nan pa gen entènèt (oswa li pa ka rive jwenn sèvè a ditou).
 * - "errDbUnavailable": sèvè a reponn, men li pa ka pale ak baz done a (/api/health → 503).
 * - "errServer": sèvè a ak DB a mache: se yon lòt erè (bug, done...).
 */
export async function diagnoseFailure(): Promise<
  "errOffline" | "errDbUnavailable" | "errServer"
> {
  if (typeof navigator !== "undefined" && !navigator.onLine)
    return "errOffline";
  try {
    const response = await fetch("/api/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? "errServer" : "errDbUnavailable";
  } catch {
    return "errOffline"; // fetch la menm echwe: pa gen rezo, oswa sèvè a pa reponn
  }
}
