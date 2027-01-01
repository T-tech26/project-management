import type { NextFunction, Request, Response } from "express";
import { z, type ZodType } from "zod";
import { ValidationError } from "../lib/errors.js";

export const validate = (schema: ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {

        const result = schema.safeParse(req.body);

        if(!result.success) {
            const errors = z.flattenError(result.error);

            throw new ValidationError({
                formErrors: errors.formErrors,
                fieldErrors: errors.fieldErrors
            });
        }

        req.body = result.data;

        next();
    }
}