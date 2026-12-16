import { Router } from "express";
import { validate } from "../../middleware/validate";
import { loginSchema, signupSchema } from "./auth.schemas";
import { login, signup } from "./auth.controller";

export const authRouter = Router();

authRouter.post('/signup', validate(signupSchema), signup);

authRouter.post('/login', validate(loginSchema), login);