import errorHandler from "./error-handler";
import type { ErrorType } from "../../types/errors";

/** Rezilta yon server action: done yo, oswa `ErrorType` (menm fòma ak errorHandler). */
export type ActionResult<T> = { ok: true; data: T } | ErrorType;

/**
 * Egzekite kò yon server action epi konvèti erè yo ak errorHandler:
 * AppError → mesaj li, Zod → erè pa chan, Prisma/lòt → `errServer` + `ref` (detay yo rete nan log sèvè a).
 * redirect()/notFound() Next yo re-voye (pa vale yo).
 */
export async function safe<T>(action: () => Promise<T>): Promise<ActionResult<T>> {
  try { return { ok: true as const, data: await action() }; }
  catch (error) { return errorHandler(error); }
}
