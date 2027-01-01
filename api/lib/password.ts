import * as argon2 from 'argon2';
import { AppError } from './errors.js';

export const hashPassword = async (password: string): Promise<string> => {
    return await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
    });
};

export const verifyPassword = async (storedPassword: string, password: string): Promise<boolean> => {
    try {
        return await argon2.verify(storedPassword, password);
    } catch (error) {
        console.error(error);
        throw new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
    }
}