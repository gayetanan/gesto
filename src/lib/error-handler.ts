import { InternalError, newRef } from "./internal-error";
import { AppError } from "./app-error";
import { ErrorType } from "../../types/errors";
import z from "zod";
import { PrismaClientInitializationError, PrismaClientKnownRequestError, PrismaClientValidationError } from "@prisma/client/runtime/client";
import { unstable_rethrow } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";

/** Kòd Prisma → kle i18n. Mesaj brit baz done a (non tab, kolòn, kontrent) pa janm rive jwenn kliyan an. */
const PRISMA_MESSAGES: Record<string, string> = {
    P2002: "errDuplicate", // unique constraint
    P2003: "errRelation",  // foreign key constraint
    P2025: "errNotFound",  // record not found
};

export { InternalError, newRef, AppError };

/**
 * Kòd Prisma ki vle di "sèvè a pa ka pale ak baz done a" (rezo tonbe, DB etenn, timeout, twòp koneksyon).
 * P1001 pa ka jwenn DB · P1002/P1008 timeout · P1017 koneksyon fèmen · P2024 pool la plen · P2037 twòp koneksyon.
 */
const DB_UNAVAILABLE_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024", "P2037"]);
/** Mesaj brit pg/Node lè koneksyon an echwe san Prisma pa ba l yon kòd. */
const DB_UNAVAILABLE_TEXT = /can't reach database server|timed out fetching a new connection|too many (database )?connections|timeout exceeded when trying to connect|connection terminated|query read timeout|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|canceling statement due to statement timeout/i;

/** Verifye si erè a se yon pwoblèm koneksyon ak baz done a (pa yon bug nan kòd la). */
export const isDbUnavailable = (error: unknown): boolean => {
    if (error instanceof PrismaClientInitializationError) return true;
    if (error instanceof PrismaClientKnownRequestError && DB_UNAVAILABLE_CODES.has(error.code)) return true;
    // Ak driver adapter (pg), Prisma mete kalite erè a nan meta.driverAdapterError.cause.kind (egz. P2010 pou $queryRaw).
    const kind = (error as { meta?: { driverAdapterError?: { cause?: { kind?: string } } } } | undefined)?.meta?.driverAdapterError?.cause?.kind;
    if (kind && ["DatabaseNotReachable", "ConnectionClosed", "SocketTimeout", "TooManyConnections", "TlsConnectionError"].includes(kind)) return true;
    for (let current = error, depth = 0; current instanceof Error && depth < 5; current = current.cause, depth++) {
        if (DB_UNAVAILABLE_TEXT.test(current.message) || DB_UNAVAILABLE_TEXT.test(String((current as { code?: unknown }).code ?? ""))) return true;
    }
    return false;
};

/** Auth.js vlope erè orijinal yo nan `cause.err` (egz. CallbackRouteError). */
const unwrapAuthCause = (error: AuthError): unknown =>
    (error.cause as { err?: unknown } | undefined)?.err ?? error.cause;

/**
 * Konvèti yon erè an `ErrorType` ki san danje pou voye bay kliyan an.
 * - Erè navigasyon Next (redirect, notFound) re-voye.
 * - `AppError`: mesaj la (kle i18n oswa tèks lizib) ale tel kel bay kliyan an.
 * - `message` se yon kle i18n (oswa mesaj Zod la) – kliyan an pase l nan `translator()`.
 * - Detay teknik yo ekri sèlman nan log sèvè a, ak yon `ref`.
 */
const errorHandler = (error: unknown): ErrorType => {
    unstable_rethrow(error);

    // Erè atann (règ biznis, otorizasyon): mesaj la fèt pou itilizatè a, pa bezwen log.
    if (error instanceof AppError) {
        return { ok: false, errors: [{ message: error.message, ...(error.field ? { field: error.field } : {}) }] };
    }

    if (error instanceof InternalError) {
        return { ok: false, errors: [{ message: "errServer", ref: error.ref }] };
    }
    // if (error instanceof CredentialsSignin) {
    //     if (error.code === "2fa_required") return { ok: true, data: { needs2fa: true } }
    //     return { ok: false, errors: [{ message: LOGIN_MESSAGES[error.code] ?? "invalidCreds" }] }
    //   }
    if (error instanceof CredentialsSignin) {

        return { ok: false, errors: [{ message: "invalidCreds" }] };
    }

    if (error instanceof AuthError) {
        // Pa yon move modpas: yon vrè pwoblèm sèvè (konfig, DB, 2FA…) ke Auth.js vlope.
        const cause = unwrapAuthCause(error);
        if (cause instanceof InternalError) return { ok: false, errors: [{ message: "errServer", ref: cause.ref }] };
        const ref = newRef();
        if (isDbUnavailable(cause)) {
            console.error(`[db-unavailable ${ref}]`, cause instanceof Error ? `${cause.name}: ${cause.message}` : "");
            return { ok: false, errors: [{ message: "errDbUnavailable", ref }] };
        }
        console.error(`[auth-error ${ref}]`, error.type, cause instanceof Error ? `${cause.name}: ${cause.message}` : "");
        return { ok: false, errors: [{ message: "errServer", ref }] };
    }

    if (error instanceof z.ZodError) {
        const errors = error.issues.map((issue) => {
            const field = issue.path.join(".");
            return field ? { field, message: issue.message } : { message: issue.message };
        });
        return { ok: false, errors };
    }

    // DB a pa disponib: se pa fòt itilizatè a, li ka eseye ankò. Log li kanmenm pou n wè pann yo.
    if (isDbUnavailable(error)) {
        const ref = newRef();
        console.error(`[db-unavailable ${ref}]`, error instanceof Error ? `${error.name}: ${error.message}` : error);
        return { ok: false, errors: [{ message: "errDbUnavailable", ref }] };
    }

    if (error instanceof PrismaClientKnownRequestError) {
        const ref = newRef();
        console.error(`[db-error ${ref}]`, error.code, error.meta);
        return { ok: false, errors: [{ message: PRISMA_MESSAGES[error.code] ?? "errServer", ref }] };
    }

    if (error instanceof PrismaClientValidationError) {
        const ref = newRef();
        console.error(`[db-validation ${ref}]`, error.message);
        return { ok: false, errors: [{ message: "errServer", ref }] };
    }

    const ref = newRef();
    console.error(`[unknown-error ${ref}]`, error);
    return { ok: false, errors: [{ message: "errServer", ref }] };
};

export default errorHandler;
