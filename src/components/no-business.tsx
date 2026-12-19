"use client";
import Link from "next/link";
import { BuildingIcon } from "lucide-react";
import { useTranslator } from "@/i18n/provider";
import { buttonVariants } from "./shadcn/button";

/** Afiche lè itilizatè a poko gen antrepriz (li te sote onboarding): envite l kreye youn. `compact` pou anndan yon fòm/dyalòg. */
export default function NoBusiness({ compact = false }: { compact?: boolean }) {
  const { translator: t } = useTranslator();
  return (
    <div
      className={
        "mx-auto flex max-w-md flex-col items-center gap-3 px-4 text-center " +
        (compact ? "py-4" : "py-24")
      }
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <BuildingIcon className="size-6" aria-hidden="true" />
      </span>
      <h1
        className={
          compact ? "text-base font-semibold" : "text-2xl font-semibold"
        }
      >
        {t("nb_title")}
      </h1>
      <p className="text-sm text-muted-foreground">{t("nb_desc")}</p>
      <Link
        href="/onboarding"
        className={buttonVariants({ className: "mt-2" })}
      >
        {t("nb_create")}
      </Link>
    </div>
  );
}
