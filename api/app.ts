import express, { type Express, type Request, type Response } from "express";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import cookieParser from "cookie-parser";
import cors from 'cors';
import { requireEnv } from "./lib/require-env";

const app: Express = express();

app.use(cors({ origin: requireEnv(process.env.CLIENT_ORIGIN, 'CLIENT_ORIGIN'), credentials: true }));

app.use(express.json({ limit: '100kb' }));

app.use(cookieParser());

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);

app.use(errorHandler);

export default app;