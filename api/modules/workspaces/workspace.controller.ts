import type { Request, Response } from "express";
import { createWorkspace } from "./workspace.service";
import type { WorkspaceSchemaType } from "./workspace.schemas";

export const create = async (req: Request, res: Response) => {
    const { id: userId } = res.locals.user;

    const workspace = await createWorkspace(req.body as WorkspaceSchemaType, userId);

    res.status(201).json({ status: 'success', data: workspace });
}