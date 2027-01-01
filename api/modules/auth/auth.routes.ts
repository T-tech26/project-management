import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { loginSchema, signupSchema } from "./auth.schemas.js";
import { login, logout, me, signup } from "./auth.controller.js";
import { requireAuth } from "../../middleware/requireAuth.js";

export const authRouter = Router();

authRouter.post('/signup', validate(signupSchema), signup);

authRouter.post('/login', validate(loginSchema), login);

authRouter.post('/logout', logout);

authRouter.get('/me', requireAuth, me);