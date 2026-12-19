import type { ErrorType } from "../../types/errors";
export type { ErrorType };

/** Rezilta yon server action jan kliyan an wè l (menm fòma ak `safe()` / errorHandler). */
export type ActionResult<T = unknown> = { ok: true; data: T } | ErrorType;

/** Tradui erè yon aksyon an yon sèl tèks pou montre itilizatè a (chan + mesaj + ref log la si genyen). */
export const errorMessage = (result: ErrorType, t: (key: string) => string) =>
  result.errors
    .map((error) => (error.field ? error.field + ": " : "") + t(error.message) + (error.ref ? ` (${t("errRef")}: ${error.ref})` : ""))
    .join(" · ") || t("errServer");
