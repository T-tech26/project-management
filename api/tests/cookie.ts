import { COOKIE_NAME } from "../lib/session-cookie.js";
import { createTestUser, loginTestUser } from "./helpers.js";
import { FIRST_TEST_USER_EMAIL, FIRST_TEST_USER_PASSWORD } from "./test.constant.js";

export const getCookieValue = (setCookie: string[] | undefined, name: string): string | undefined => {
    const cookie = setCookie?.find(entry => entry.startsWith(`${name}=`));
    if(!cookie) return undefined;
    
    const nameAndValue = cookie.split(';')[0]??'';
    return nameAndValue.slice(nameAndValue.indexOf('=') + 1);
}

export const getCookieAndTokenValue = async (
    name = 'Tari', 
    email = FIRST_TEST_USER_EMAIL, 
    password = FIRST_TEST_USER_PASSWORD
) => {
    await createTestUser(name, email, password);

    const session = await loginTestUser(email, password);

    const cookie = session.headers['set-cookie'] as string[] | undefined;

    if(!cookie) throw new Error('Cookie value missing')

    const token = getCookieValue(cookie, COOKIE_NAME);

    if(!token) throw new Error('Cookie token missing');

    return { cookie, token, userId: session.body.data.id }
}