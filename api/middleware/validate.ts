import type { NextFunction, Request, Response } from "express";
import { z, type ZodType } from "zod";

export const validate = (schema: ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {

        const result = schema.safeParse(req.body);

        if(!result.success) {
            const errors = z.flattenError(result.error);

            res.status(400).json({
                "status": "error",
                "code": "VALIDATION_ERROR",
                "message": "Invalid request data",
                "errors": {
                    "formErrors": errors.formErrors,
                    "fieldErrors": errors.fieldErrors,
                }
            })
            return;
        }

        req.body = result.data;

        next();
    }
}