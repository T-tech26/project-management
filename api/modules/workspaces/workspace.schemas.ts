import { z } from "zod";
import { emailSchema } from "../../lib/email-schema.js";

export const createWorkspaceSchema = z.object({
    name: z.string('Name must be a valid string.')
        .trim()
        .min(2, 'Name should be at least 2 characters.')
        .max(50, 'Name must not exceed 50 characters.')
});

export const addMemberSchema = z.object({
    email: emailSchema
});

export type WorkspaceSchemaType = z.infer<typeof createWorkspaceSchema>;
export type AddMemberSchemaType = z.infer<typeof addMemberSchema>;