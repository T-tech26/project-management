import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/requireAuth";
import { addMemberSchema, createWorkspaceSchema } from "./workspace.schemas";
import { add, create, getOne, list, removal, remove } from "./workspace.controller";

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.post('/', validate(createWorkspaceSchema), create);

workspaceRouter.get('/', list);

workspaceRouter.get('/:workspaceId', getOne);

workspaceRouter.delete('/:workspaceId', remove);

workspaceRouter.post('/:workspaceId/members', validate(addMemberSchema), add);

workspaceRouter.delete('/:workspaceId/members/:memberId', removal);