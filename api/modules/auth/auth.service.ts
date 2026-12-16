import { prisma } from "../../lib/prisma";
import type { LoginSchemaType, SignupSchemaType } from "./auth.schemas";
import { hashPassword, verifyPassword } from "../../lib/password";
import { Prisma } from "../../generated/prisma/client";
import { ConflictError, UnauthorizedError } from "../../lib/errors";
import { generateSessionToken } from "../../lib/session-token";

type UserReturnType = {
    id: string,
    name: string,
    email: string,
    createdAt: Date
}

const SESSION_LIFETIME_MS = 5 * 24 * 60 * 60 * 1000; // 5 Days
const SESSION_IDLE_TIMEOUT_MS = 24 * 60 * 60 * 1000; // 24 hours

export const registerUser = async (data: SignupSchemaType): Promise<UserReturnType> => {
    try {

        const passwordHash = await hashPassword(data.password);
        
        return await prisma.user.create({
            data: {
                name: data.name,
                email: data.email,
                passwordHash: passwordHash
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true
            }
        })
    } catch (error) {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'){
            throw new ConflictError('An account with this email already exists');
        }
        throw error;
    }

}

export const loginUser = async (data: LoginSchemaType) => {

    const user = await prisma.user.findUnique({ where: {email: data.email }});

    if(!user || !(await verifyPassword(user.passwordHash, data.password))) {
        throw new UnauthorizedError('Email or password incorrect');
    }

    const { token, tokenHash } = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

    await prisma.session.create({
        data: {
            tokenHash: tokenHash,
            userId: user.id,
            expiresAt: expiresAt,
        }
    })

    return { token, expiresAt, user: { id: user.id, name: user.name }};
}