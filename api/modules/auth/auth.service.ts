import { prisma } from "../../lib/prisma.js";
import type { LoginSchemaType, SignupSchemaType } from "./auth.schemas.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { Prisma } from "../../generated/prisma/client.js";
import { ConflictError, UnauthorizedError } from "../../lib/errors.js";
import { generateSessionToken, hashSessionToken } from "../../lib/session-token.js";
import { SESSION_LIFETIME_MS } from "../../lib/session.js";

type UserReturnType = {
    id: string,
    name: string,
    email: string,
    createdAt: Date
}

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

export const logoutUser = async (token: string) => {
    await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) }});
}