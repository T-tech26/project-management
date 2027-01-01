import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { addMemberSchema, createWorkspaceSchema } from "./workspace.schemas.js";
import { add, create, getOne, list, removal, remove } from "./workspace.controller.js";

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.post('/', validate(createWorkspaceSchema), create);

workspaceRouter.get('/', list);

workspaceRouter.get('/:workspaceId', getOne);

workspaceRouter.delete('/:workspaceId', remove);

workspaceRouter.post('/:workspaceId/members', validate(addMemberSchema), add);

workspaceRouter.delete('/:workspaceId/members/:memberId', removal);