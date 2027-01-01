import type { Request, Response } from "express";
import { addMember, createWorkspace, deleteWorkspace, getWorkspace, listUserWorkspaces, removeMember } from "./workspace.service.js";
import type { AddMemberSchemaType, WorkspaceSchemaType } from "./workspace.schemas.js";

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

export const remove = async (req: Request<{ workspaceId: string}>, res: Response) => {
    const { id: userId } = res.locals.user;
    
    const { workspaceId } = req.params;

    await deleteWorkspace(workspaceId, userId);

    res.status(204).end();
}

export const add = async (req: Request<{ workspaceId: string}>, res: Response) => {
    const { id: userId } = res.locals.user;
    const { workspaceId } = req.params;

    const member = await addMember(req.body as AddMemberSchemaType, workspaceId, userId);

    res.status(201).json({ status: 'success', data: member });
} 

export const removal = async (req: Request<{workspaceId: string, memberId: string}>, res: Response) => {
    const { id: userId } = res.locals.user;
    const { workspaceId, memberId } = req.params;

    await removeMember(workspaceId, userId, memberId);

    res.status(204).end();
}