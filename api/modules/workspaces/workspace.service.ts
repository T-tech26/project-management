import { prisma } from "../../lib/prisma";
import type { WorkspaceSchemaType } from "./workspace.schemas";

export const createWorkspace = async (data: WorkspaceSchemaType, userId: string) => {
    return await prisma.workspace.create({
        data: {
            name: data.name,
            memberships: {
                create: [{
                    userId: userId,
                    role: 'owner'
                }]
            }
        },
        select: {
            id: true,
            name: true,
            createdAt: true
        }
    })
}