import { ForbiddenError, NotFoundError } from "../../lib/errors";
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

export const listUserWorkspaces = async (userId: string) => {
    return await prisma.workspace.findMany({
        where: { 
            memberships: {
                some: {
                    userId: userId
                }
            }
        },
        select: {
            id: true,
            name: true,
            createdAt: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    })
}

export const getWorkspace = async (id: string, userId: string) => {
    const workspace = await prisma.workspace.findUnique({
        where: {
            id,
            memberships: { some: { userId } }
        },
        select: {
            id: true,
            name: true,
            createdAt: true
        }
    });

    if(!workspace) throw new NotFoundError('No workspace found');

    return workspace;
}

const requireOwner = async (id: string, userId: string) => {
    const member = await prisma.membership.findUnique({
        where: {
            userId_workspaceId: { userId, workspaceId: id}
        },
        select: { role: true }
    });

    if(!member) throw new NotFoundError('No workspace found');

    if(member.role !== 'owner') throw new ForbiddenError('Action forbidden');
}

export const deleteWorkspace = async (id: string, userId: string) => {
    await requireOwner(id, userId);

    await prisma.workspace.delete({
        where: { id }
    });
}