import express, { type Express, type Request, type Response } from "express";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import cookieParser from "cookie-parser";

const app: Express = express();

app.use(express.json({ limit: '100kb' }));

app.use(cookieParser());

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);

app.use(errorHandler);

export default app;