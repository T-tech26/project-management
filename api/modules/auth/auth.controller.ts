import type { Request, Response } from "express";
import { loginUser, registerUser } from "./auth.service";
import type { LoginSchemaType, SignupSchemaType } from "./auth.schemas";
import { COOKIE_NAME, cookieOptions } from "../../lib/session-cookie";

export const signup = async (req: Request, res: Response) => {
    const user = await registerUser(req.body as SignupSchemaType);
    res.status(201).json({ status: 'success', data: user })
};

export const login = async (req: Request, res: Response) => {
    const { token, expiresAt, user } = await loginUser(req.body as LoginSchemaType);

    res.cookie(COOKIE_NAME, token, { ...cookieOptions, expires: expiresAt });
    res.status(200).json({ status: 'success', data: user });
}

export const me = async (req: Request, res: Response) => {
    res.json({ status: 'success', data: res.locals.user });
}