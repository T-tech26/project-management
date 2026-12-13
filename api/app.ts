import express, { type Express, type Request, type Response } from "express";
import { errorHandler } from "./middleware/errorHandler";

const app: Express = express();

app.use(express.json())

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
});


app.use(errorHandler);

export default app;