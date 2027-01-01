import type { NextFunction, Request, Response } from "express";
import { AppError, ValidationError } from "../lib/errors.js";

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

    if(typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.parse.failed') {
        res.status(400).json({
            status: 'error',
            code: 'INVALID_JSON',
            message: 'Invalid request body'
        });
        return;
    }

    if(typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.too.large') {
        res.status(413).json({
            status: 'error',
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Request body too large'
        });
        return;
    }

    console.error(err);
    res.status(500).json({
        status: 'error',
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong'
    })
}