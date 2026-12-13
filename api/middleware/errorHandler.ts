import type { NextFunction, Request, Response } from "express";
import { AppError, ValidationError } from "../lib/errors";

export const errorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if(res.headersSent) { return next(err) }

    if(err instanceof ValidationError) {
        res.status(err.statusCode).json({
            status: 'error',
            code: err.code,
            message: err.message,
            errors: err.details
        })
        return;
    }

    if(err instanceof AppError) {
        res.status(err.statusCode).json({
            status: 'error',
            code: err.code,
            message: err.message,
        })
        return;
    }

    console.error(err);
    res.status(500).json({
        status: 'error',
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong'
    })
}