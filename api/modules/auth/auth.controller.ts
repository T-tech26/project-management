import type { Request, Response } from "express";
import { loginUser, logoutUser, registerUser } from "./auth.service.js";
import type { LoginSchemaType, SignupSchemaType } from "./auth.schemas.js";
import { COOKIE_NAME, cookieOptions } from "../../lib/session-cookie.js";

export const signup = async (req: Request, res: Response) => {
    const user = await registerUser(req.body as SignupSchemaType);
    res.status(201).json({ status: 'success', data: user })
};

export const login = async (req: Request, res: Response) => {
    const { token, expiresAt, user } = await loginUser(req.body as LoginSchemaType);

    res.cookie(COOKIE_NAME, token, { ...cookieOptions, expires: expiresAt });
    res.status(200).json({ status: 'success', data: user });
}

export const logout = async (req: Request, res: Response) => {
    const token: unknown = req.cookies?.[COOKIE_NAME];

    if(typeof token === 'string' && token !== '') {
        await logoutUser(token);
    }

    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(200).json({ status: 'success', data: null });
}

export const me = async (req: Request, res: Response) => {
    res.json({ status: 'success', data: res.locals.user });
}