import type { Request, Response } from "express";
import { createWorkspace, getWorkspace, listUserWorkspaces } from "./workspace.service";
import type { WorkspaceSchemaType } from "./workspace.schemas";

export const create = async (req: Request, res: Response) => {
    const { id: userId } = res.locals.user;

    const workspace = await createWorkspace(req.body as WorkspaceSchemaType, userId);

    res.status(201).json({ status: 'success', data: workspace });
}

export const list = async (req: Request, res: Response) => {
    const { id: userId } = res.locals.user;
    
    const workspaces = await listUserWorkspaces(userId);

    res.status(200).json({ status: 'success', data: workspaces });
}

export const getOne = async (req: Request<{ workspaceId: string}>, res: Response) => {
    const { id: userId } = res.locals.user;
    const { workspaceId } = req.params;

    const workspace = await getWorkspace(workspaceId, userId);

    res.status(200).json({ status: 'success', data: workspace });
}