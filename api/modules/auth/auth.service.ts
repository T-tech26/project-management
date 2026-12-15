import { prisma } from "../../lib/prisma";
import type { SignupSchemaType } from "./auth.schemas";
import { hashPassword } from "../../lib/password";
import { Prisma } from "../../generated/prisma/client";
import { ConflictError } from "../../lib/errors";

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
            throw new ConflictError();
        }
        throw error;
    }

}