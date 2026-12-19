import { randomUUID } from "crypto";

/** Referans kout pou konekte mesaj kliyan an ak liy log sèvè a. */
export const newRef = () => randomUUID().slice(0, 8);

/**
 * Erè entèn ki deja ekri nan log sèvè a. `message` li jenerik (pa gen sekrè, kòd, ni detay teknik),
 * kidonk li ka travèse `safe()` oswa Auth.js san danje. Kliyan an resevwa sèlman `errServer` + `ref`.
 * Fichye sa a pa depann de Next/NextAuth/Prisma: nenpòt modil `lib/` ka itilize l.
 */
export class InternalError extends Error {
    readonly ref: string;
    constructor(scope: string, cause: unknown, context: Record<string, string | number> = {}) {
        const ref = newRef();
        super(`Internal error (ref ${ref})`);
        this.name = "InternalError";
        this.ref = ref;
        // Sèlman non/mesaj erè a + kontèks ki pa sansib (egz. userId). Pa janm kòd, modpas oswa sekrè.
        const detail = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
        console.error(`[${scope} ${ref}]`, detail, context);
    }
}
