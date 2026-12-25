import express, { type Express, type Request, type Response } from "express";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import cookieParser from "cookie-parser";
import cors from 'cors';
import { CLIENT_ORIGIN } from "./lib/config";
import { checkOrigin } from "./middleware/checkOrigin";
import { workspaceRouter } from "./modules/workspaces/workspace.routes";

const app: Express = express();

app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));

app.use(express.json({ limit: '100kb' }));

app.use(checkOrigin);

app.use(cookieParser());

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/workspaces', workspaceRouter);

app.use(errorHandler);

export default app;