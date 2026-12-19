
type Errors = {
    /** Kle i18n (oswa mesaj validasyon) – pase l nan translator() kote kliyan an. */
    message: string
    field?: string
    /** Referans erè a nan log sèvè a (pou sipò/debug). */
    ref?: string
}
export interface ErrorType {
    ok: false,
    errors: Errors[]
}
