import { Prisma } from "../../generated/prisma/client.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import type { AddMemberSchemaType, WorkspaceSchemaType } from "./workspace.schemas.js";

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

export const addMember = async (data: AddMemberSchemaType, id: string, userId: string) => {
    try {
        await requireOwner(id, userId);

        const user = await prisma.user.findUnique({
            where: { email: data.email },
            select: { id: true }
        });

        if(!user) throw new NotFoundError('User not found');

        return await prisma.membership.create({
            data: { userId: user.id, workspaceId: id, role: 'member' },
            select: { userId: true, role: true }
        });
    } catch (error) {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'){
            throw new ConflictError('A member with this email already exists');
        }
        throw error;
    }
}

export const removeMember = async (id: string, userId: string, memberId: string) => {
    try {
        await requireOwner(id, userId);

        if(userId === memberId) throw new ConflictError(`The owner of the workspace cannot be removed`);
    
        await prisma.membership.delete({
            where: { userId_workspaceId: { userId: memberId, workspaceId: id }}
        });
    } catch (error) {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundError('Member with this Id not found');

        throw error;
    }
}