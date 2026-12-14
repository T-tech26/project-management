import { createHash, randomBytes } from "node:crypto";

type GeneratedTokens = {
    token: string,
    tokenHash: string
}

export const generateSessionToken = (): GeneratedTokens => {
    const token = randomBytes(16).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    return { token, tokenHash };
}

export const hashSessionToken = (token: string) => {
    return createHash('sha256').update(token).digest('hex');
}