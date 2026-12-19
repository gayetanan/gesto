import z from "zod";

export const loginPayloadSchema = z.object({
    email: z.email("required_email"),
    password: z.string("required_password").trim().min(8, "invalid_password"),
    code: z.string().regex(/^\d{6}$/, "required_code").optional()
})

export const registerPayloadSchema = z.object({
    name: z.string("required_name").min(2, "invalid_name"),
    email: z.email("required_email"),
    password: z.string("required_password").min(8, "invalid_password"),
    phone: z.string("required_phone").optional()
});
export type RegisterUserShape = z.infer<typeof registerPayloadSchema>
export type LoginShape = z.infer<typeof loginPayloadSchema>