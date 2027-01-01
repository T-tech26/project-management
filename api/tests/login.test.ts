import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma.js";
import request from 'supertest';
import app from "../app.js";
import { SESSION_LIFETIME_MS } from "../lib/session.js";
import { hashSessionToken } from "../lib/session-token.js";
import { createTestUser } from "./helpers.js";
import { COOKIE_NAME } from "../lib/session-cookie.js";
import { getCookieValue } from "./cookie.js";
import { FIRST_TEST_USER_EMAIL, FIRST_TEST_USER_PASSWORD } from "./test.constant.js";

const LOGIN_API_URL='/api/auth/login';

beforeEach(async () => {
    await prisma.user.deleteMany();
})

describe('POST /login', () => {

    test('Create a user and login successfully', async () => {
        await createTestUser('Tari', FIRST_TEST_USER_EMAIL, FIRST_TEST_USER_PASSWORD);

        const loginUser = await request.agent(app)
            .post(LOGIN_API_URL)
            .send({
                email: FIRST_TEST_USER_EMAIL,
                password: FIRST_TEST_USER_PASSWORD
            });

        const session = await prisma.session.findFirst({
            select: {
                expiresAt: true,
                tokenHash: true
            }
        }); 
        
        expect(loginUser.status).toBe(200);
        expect(loginUser.body.data).keys(['id', 'name']);
        expect(loginUser.body.token).toBeFalsy();
        expect(loginUser.body.tokenHash).toBeFalsy();
        expect(await prisma.session.count()).toBe(1);

        const remainingSessionMs = session ? session?.expiresAt.getTime() - Date.now() : undefined;

        expect(remainingSessionMs).toBeDefined();
        expect(remainingSessionMs).toBeLessThanOrEqual(SESSION_LIFETIME_MS);
        expect(remainingSessionMs).toBeGreaterThan(SESSION_LIFETIME_MS - 10000);

        const setCookie = loginUser.headers['set-cookie'] as string[] | undefined;

        expect(setCookie?.toString()).toContain(COOKIE_NAME);
        expect(setCookie?.toString()).toContain('HttpOnly');
        expect(setCookie?.toString()).toContain('SameSite=Lax');

        const token = getCookieValue(setCookie, COOKIE_NAME);
        expect(token).toBeTruthy();
        expect(session?.tokenHash).not.toBe(token);
        expect(session?.tokenHash).toBe(hashSessionToken(token as string));
    })

    test('Return 401 with identical bodies for an unknown email and a wrong password', async () => {
        await createTestUser('Tari', FIRST_TEST_USER_EMAIL, FIRST_TEST_USER_PASSWORD);

        const wrongEmail = await request.agent(app)
            .post(LOGIN_API_URL)
            .send({
                email: 'another_test@email.test',
                password: FIRST_TEST_USER_PASSWORD
            });

        const wrongPassword = await request.agent(app)
            .post(LOGIN_API_URL)
            .send({
                email: FIRST_TEST_USER_EMAIL,
                password: '1111dddd1111'
            });
            
        expect(wrongEmail.status).toBe(401);
        expect(wrongEmail.status).toEqual(wrongPassword.status);
        expect(wrongEmail.body).toEqual(wrongPassword.body);
        expect(wrongEmail.body).toEqual({
            status: 'error',
            code: 'UNAUTHORIZED',
            message: 'Email or password incorrect'
        });
        expect(wrongEmail.header['set-cookie']).toBeUndefined();
        expect(wrongPassword.header['set-cookie']).toBeUndefined();
        expect(await prisma.session.count()).toBe(0);
    })

    test('Return 400 and create no session', async () => {
        const user = await request.agent(app)
            .post(LOGIN_API_URL)
            .send({});
            
        expect(user.status).toBe(400);
        expect(user.body.code).toBe('VALIDATION_ERROR');
        expect(await prisma.session.count()).toBe(0);
    })
})

afterAll(async () => {
    await prisma.$disconnect();
})