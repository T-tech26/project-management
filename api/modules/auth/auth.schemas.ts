import { z } from "zod";

export const signupSchema = z.object({
    name: z.string('Name must be a valid string.')
        .trim().min(2, 'Enter a valid name.')
        .max(50, 'Name must not exceed 50 characters.'),

    email: z.string('Enter a valid email.')
        .trim().toLowerCase()
        .pipe(z.email('Enter a valid email address.')),

    password: z.string('Password must be a valid string.')
        .min(8, 'Password must be at least 8 characters.')
        .max(128, 'Password must not exceed 128 characters.')
});

export const loginSchema = z.object({
    email: z.string('Enter a valid email.')
        .trim().toLowerCase()
        .pipe(z.email('Enter a valid email address.')),

    password: z.string('Password must be a valid string.')
        .min(1, 'Enter your password.')
        .max(128, 'Password must not exceed 128 characters.')
})

export type SignupSchemaType = z.infer<typeof signupSchema>;
export type LoginSchemaType = z.infer<typeof loginSchema>;