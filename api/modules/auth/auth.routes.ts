import { Router } from "express";
import { validate } from "../../middleware/validate";
import { loginSchema, signupSchema } from "./auth.schemas";
import { login, logout, me, signup } from "./auth.controller";
import { requireAuth } from "../../middleware/requireAuth";

export const authRouter = Router();

authRouter.post('/signup', validate(signupSchema), signup);

authRouter.post('/login', validate(loginSchema), login);

authRouter.post('/logout', logout);

authRouter.get('/me', requireAuth, me);