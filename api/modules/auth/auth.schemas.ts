import { z } from "zod";

export const signupSchema = z.object({
    name: z.string().trim().min(1).max(50),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128)
});

export type SignupSchemaType = z.infer<typeof signupSchema>;