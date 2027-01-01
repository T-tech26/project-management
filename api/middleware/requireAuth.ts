import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAME } from "../lib/session-cookie.js";
import { UnauthorizedError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { hashSessionToken } from "../lib/session-token.js";
import { SESSION_IDLE_TIMEOUT_MS, TOUCH_MS } from "../lib/session.js";

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const token: unknown = req.cookies?.[COOKIE_NAME];

    if(typeof token !== 'string' || token === '') throw new UnauthorizedError();

    const session = await prisma.session.findUnique({
        where: { tokenHash: hashSessionToken(token) },
        include: { 
            user: {
                select: { id: true, name: true, email: true }
            }
        }
    });

    if(!session) throw new UnauthorizedError();

    const now = Date.now();
    const expired = session.expiresAt.getTime() < now;
    const idle = now - session.lastSeenAt.getTime() > SESSION_IDLE_TIMEOUT_MS;

    if(expired || idle) {
        await prisma.session.deleteMany({ where: { id: session.id }});
        throw new UnauthorizedError();
    }

    if(now - session.lastSeenAt.getTime() > TOUCH_MS) {
        await prisma.session.update({ 
            where: { id: session.id },
            data: { lastSeenAt: new Date(now)}
        })
    }

    res.locals.user = session.user;
    next();
};