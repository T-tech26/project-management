import type { Request, Response } from "express";
import { registerUser } from "./auth.service";
import type { SignupSchemaType } from "./auth.schemas";

export const signup = async (req: Request, res: Response) => {
    const user = await registerUser(req.body as SignupSchemaType);
    res.status(201).json({ status: 'success', data: user })
};