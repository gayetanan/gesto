import z from "zod";


export const baseLogin = z.object({
    type: z.literal("login"),
    email: z.email("required_email"),
    password: z.string("required_password").trim().min(8, "invalid_password"),
})
const logingCode = baseLogin.extend({
    type: z.literal("need2fa"),
    code: z.string().length(6, "required_code")
})
export const emailInput = baseLogin.pick({ email: true }).extend({

})

export const loginSchema = z.discriminatedUnion("type", [baseLogin, logingCode])



export const registerSchema = z.object({
    name: z.string().trim().min(2, "required_name"),
    email: z.email("required_email"),
    password: z.string("required_password").min(8, "invalid_password"),
    phone: z.string().trim().optional(),
})

export type EmailInputTs = z.infer<typeof emailInput>
export type LoginInputs = z.infer<typeof loginSchema>
export type RegisterInputs = z.infer<typeof registerSchema>
