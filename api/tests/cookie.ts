import { COOKIE_NAME } from "../lib/session-cookie";
import { createTestUser, loginTestUser } from "./helpers";

export const getCookieValue = (setCookie: string[] | undefined, name: string): string | undefined => {
    const cookie = setCookie?.find(entry => entry.startsWith(`${name}=`));
    if(!cookie) return undefined;
    
    const nameAndValue = cookie.split(';')[0]??'';
    return nameAndValue.slice(nameAndValue.indexOf('=') + 1);
}

export const getCookieAndTokenValue = async () => {
    await createTestUser();

    const session = await loginTestUser();

    const cookie = session.headers['set-cookie'] as string[] | undefined;

    if(!cookie) throw new Error('Cookie value missing')

    const token = getCookieValue(cookie, COOKIE_NAME);

    if(!token) throw new Error('Cookie token missing');

    return { cookie, token }
}