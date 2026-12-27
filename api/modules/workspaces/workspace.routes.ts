import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/requireAuth";
import { createWorkspaceSchema } from "./workspace.schemas";
import { create, getOne, list, remove } from "./workspace.controller";

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.post('/', validate(createWorkspaceSchema), create);

workspaceRouter.get('/', list);

workspaceRouter.get('/:workspaceId', getOne);

workspaceRouter.delete('/:workspaceId', remove);