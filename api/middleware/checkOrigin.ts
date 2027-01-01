import type { NextFunction, Request, Response } from "express";
import { ForbiddenError } from "../lib/errors.js";
import { CLIENT_ORIGIN } from "../lib/config.js";

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']); 

export const checkOrigin = (req: Request, res: Response, next: NextFunction) => {
    if(ALLOWED_METHODS.has(req.method)) return next();

    const origin = req.get('Origin');

    if(origin === undefined) {
        if(process.env.NODE_ENV === 'production') throw new ForbiddenError();
        return next();
    }

    if(origin !== CLIENT_ORIGIN) throw new ForbiddenError();

    next()
}