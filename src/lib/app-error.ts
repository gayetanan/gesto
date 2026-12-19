/**
 * Erè ki *atann* (règ biznis, otorizasyon, done itilizatè a pa bon). `message` la se yon kle i18n
 * (egz. "NO_BUSINESS", "errDuplicate") oswa yon tèks lizib: li san danje pou voye bay kliyan an.
 * Tout lòt erè (bug, Prisma, rezo...) pa janm rive jwenn kliyan an: errorHandler ranplase yo ak `errServer` + `ref`.
 * Fichye sa a pa depann de anyen: kliyan an ak sèvè a ka enpòte l.
 */
export class AppError extends Error {
    readonly field?: string;
    constructor(message: string, options?: { field?: string; cause?: unknown }) {
        super(message, options?.cause === undefined ? undefined : { cause: options.cause });
        this.name = "AppError";
        this.field = options?.field;
    }
}

/** Kòd erè a: pati anvan ":" (egz. "FORBIDDEN: sales:print" → "FORBIDDEN"). */
export const errorCode = (error: unknown) =>
    error instanceof Error ? error.message.split(":")[0].trim() : undefined;

/** Verifye si se yon AppError (epi, si `code` bay, si se kòd sa a). */
export const isAppError = (error: unknown, code?: string): error is AppError =>
    error instanceof AppError && (code === undefined || errorCode(error) === code);
