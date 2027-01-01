import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma.js";
import request from 'supertest';
import app from "../app.js";
import { getCookieAndTokenValue, getCookieValue } from "./cookie.js";
import { hashSessionToken } from "../lib/session-token.js";
import { SESSION_IDLE_TIMEOUT_MS, SESSION_LIFETIME_MS, TOUCH_MS } from "../lib/session.js";
import { COOKIE_NAME } from "../lib/session-cookie.js";
import { FIRST_TEST_USER_EMAIL } from "./test.constant.js";

const ME_API_ENDPOINT='/api/auth/me';
const LOGOUT_ENDPOINT = '/api/auth/logout';
const SESSION_LIFE_PASS = SESSION_LIFETIME_MS * 1.1;
const IDLE_TIME_PASS = SESSION_IDLE_TIMEOUT_MS * 1.1;
const TOUCH_PASS_TIME = TOUCH_MS * 1.5;

beforeEach(async () => {
    await prisma.user.deleteMany();
});

describe('GET /me', () => {

    test('Return 200 on api/auth/me endpoint when session is valid', async () => {
        
        const { cookie } = await getCookieAndTokenValue();

        const user = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);

        expect(user.status).toBe(200);
        expect(user.body.data).keys(['id', 'name', 'email']);
        expect(user.body.data.email).toBe(FIRST_TEST_USER_EMAIL);
    })

    test('Return 401 on api/auth/me endpoint when there is no cookie or made up cookie', async () => {
        await getCookieAndTokenValue();

        const noCookie = await request.agent(app)
            .get(ME_API_ENDPOINT)

        const madeUpCookie = await request.agent(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', ['user-session=value45qafqFQ#T#$QFF#QFEETQEQ#']);
       
        expect(noCookie.status).toBe(401);
        expect(noCookie.status).toEqual(madeUpCookie.status);
        
        expect(noCookie.body).toEqual({ status: 'error', code: 'UNAUTHORIZED', message: 'Unauthorized user' });
        expect(noCookie.body).toEqual(madeUpCookie.body);
    })

    test('Return 401 on api/auth/me endpoint when session expires', async () => {
        
        const { cookie, token } = await getCookieAndTokenValue();

        const time = new Date(Date.now()).getTime() - SESSION_LIFE_PASS;

        await prisma.session.update({
            where: { tokenHash: hashSessionToken(token) },
            data: { expiresAt: new Date(time) }
        })

        const response = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);
       
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ status: 'error', code: 'UNAUTHORIZED', message: 'Unauthorized user' });
        expect(await prisma.session.count()).toBe(0);
    })

    test('Return 401 on api/auth/me endpoint when idle time pass', async () => {
        
        const { cookie, token } = await getCookieAndTokenValue();
        
        const time = new Date(Date.now()).getTime() - IDLE_TIME_PASS;

        await prisma.session.update({
            where: { tokenHash: hashSessionToken(token) },
            data: { lastSeenAt: new Date(time) }
        })

        const response = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);
       
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ status: 'error', code: 'UNAUTHORIZED', message: 'Unauthorized user' });
        expect(await prisma.session.count()).toBe(0);
    })

    test('Return 200 on api/auth/me endpoint and forward the lastSeenAt if lastSeenAt > touch time', async () => {
        
        const { cookie, token } = await getCookieAndTokenValue();

        const session = await prisma.session.update({
            where: { tokenHash: hashSessionToken(token) },
            data: { lastSeenAt: new Date(Date.now() - TOUCH_PASS_TIME) },
            select: { lastSeenAt: true }
        })
        
        const age = Date.now() - session?.lastSeenAt.getTime();

        expect(age).toBeGreaterThan(TOUCH_MS)
        expect(age).toBeLessThan(SESSION_IDLE_TIMEOUT_MS)

        const response = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);

        const newSession = await prisma.session.findUnique({
            where: { tokenHash: hashSessionToken(token) },
            select: { lastSeenAt: true }
        })

        expect(response.status).toBe(200);
        expect(newSession?.lastSeenAt.getTime()).toBeGreaterThan(session.lastSeenAt.getTime());
    })

    test('Return 200 on api/auth/me endpoint and do not forward the lastSeenAt, if lastSeenAt < touch time', async () => {
        
        const { cookie, token } = await getCookieAndTokenValue();

        const session = await prisma.session.findUnique({
            where: { tokenHash: hashSessionToken(token) },
            select: { lastSeenAt: true }
        })

        if(!session) throw new Error('Session not found');

        await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);

        const secondSession = await prisma.session.findUnique({
            where: { tokenHash: hashSessionToken(token) },
            select: { lastSeenAt: true }
        })

        expect(secondSession?.lastSeenAt.getTime()).toEqual(session.lastSeenAt.getTime());
    })
});

describe('POST /logout', () => {

    test('Return 401 on api/auth/me endpoint when user logs out with a valid cookie', async () => {
        
        const { cookie } = await getCookieAndTokenValue();
    
        const logout = await request(app)
            .post(LOGOUT_ENDPOINT)
            .set('Cookie', cookie);
    
        const response = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', cookie);
       
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ status: 'error', code: 'UNAUTHORIZED', message: 'Unauthorized user' });
        expect(await prisma.session.count()).toBe(0);
    
        const cookieValue = logout.headers['set-cookie'] as string[] | undefined;
        
        expect(getCookieValue(cookieValue, COOKIE_NAME)).toBe('');
    })

    test('Return 200 on logout without a session', async () => {
        await getCookieAndTokenValue();
        
        const response = await request(app)
        .post(LOGOUT_ENDPOINT);
    
        expect(response.status).toBe(200);
        expect(await prisma.session.count()).toBe(1);
    
        const cookieValue = response.headers['set-cookie'] as string[] | undefined;
        
        expect(getCookieValue(cookieValue, COOKIE_NAME)).toBe('');
    })
    
    test('Return 200 on /api/auth/me endpoint when a user login twice, and logs out from one session, the second session still works and 1 session left in database', async () => {
    
        const { cookie: firstUser, token: firstToken } = await getCookieAndTokenValue();
        const { cookie: secondUser, token: secondToken } = await getCookieAndTokenValue();
    
        expect(firstToken).not.toEqual(secondToken);
        
        await request(app)
            .post(LOGOUT_ENDPOINT)
            .set('Cookie', firstUser);
    
        const response = await request(app)
            .get(ME_API_ENDPOINT)
            .set('Cookie', secondUser);
    
        expect(response.status).toBe(200);
        expect(await prisma.session.count()).toBe(1);
    })
});

afterAll(async () => {
    await prisma.$disconnect();
});