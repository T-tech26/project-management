import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../../lib/prisma";
import { getCookieAndTokenValue } from "../cookie";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD, THIRD_TEST_USER_EMAIL, THIRD_TEST_USER_PASSWORD } from "../test.constant";
import request from 'supertest';
import app from "../../app";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const ADD_MEMBER_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

describe('POST /api/workspaces/:workspaceId/members', () => {
    test('Adds a registered user as a member', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { userId: userBId } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        const addMember = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: '  SecondTestUser@email.test   '})
            .set('Cookie', cookie);

        expect(addMember.status).toBe(201);
        expect(addMember.body.data.userId).toBe(userBId);
        expect(addMember.body.data.role).toBe('member');
        expect(await prisma.membership.count()).toBe(2);
    });

    test('Forbids members from adding users', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);
        const { } = await getCookieAndTokenValue('User C', THIRD_TEST_USER_EMAIL, THIRD_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        // User A adds user B
        await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: SECOND_TEST_USER_EMAIL})
            .set('Cookie', cookie);

        // User B adds user C
        const addMember = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: THIRD_TEST_USER_EMAIL})
            .set('Cookie', userBCookie);
        
        expect(addMember.status).toBe(403);
        expect(addMember.body).toEqual({ status: 'error', code: 'FORBIDDEN', message: 'Action forbidden' });
        expect(await prisma.membership.count()).toBe(2);
    });

    test('Hides the workspace from non-members', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);
        const {  } = await getCookieAndTokenValue('User C', THIRD_TEST_USER_EMAIL, THIRD_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        // User B adds user C
        const responseOne = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: THIRD_TEST_USER_EMAIL })
            .set('Cookie', userBCookie);

        // User B adds non-user
        const responseTwo = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: 'nonUser@email.test' })
            .set('Cookie', userBCookie);
        
        expect(responseOne.status).toBe(404);
        expect(responseOne.status).toBe(responseTwo.status);
        
        expect(responseOne.body).toEqual({ status: 'error', code: 'NOT_FOUND', message: 'No workspace found' });
        expect(responseOne.body).toEqual(responseTwo.body);
        expect(await prisma.membership.count()).toBe(1);
    });

    test('Rejects for already added member', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        // User A adds user B
        await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: SECOND_TEST_USER_EMAIL })
            .set('Cookie', cookie);
        
        expect(await prisma.membership.count()).toBe(2);

        // User A adds user B again
        const response = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: SECOND_TEST_USER_EMAIL })
            .set('Cookie', cookie);

        expect(response.status).toBe(409);
        
        expect(response.body).toEqual({
            status: 'error',
            code: 'CONFLICT',
            message: 'A member with this email already exists'
        });
        expect(await prisma.membership.count()).toBe(2);
    });

    test('Rejects unknown email from owner add action', async () => {
        const { cookie } = await getCookieAndTokenValue();

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        // User A adds unknown email
        const response = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: SECOND_TEST_USER_EMAIL })
            .set('Cookie', cookie);
        
        expect(response.status).toBe(404);
        
        expect(response.body).toEqual({ status: 'error', code: 'NOT_FOUND', message: 'User not found' });
        expect(await prisma.membership.count()).toBe(1);
    });
    
    test('Rejects invalid email from owner add action', async () => {
        const { cookie } = await getCookieAndTokenValue();

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        // User A adds unknown email
        const response = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: 'not-a-valid-email' })
            .set('Cookie', cookie);
        
        expect(response.status).toBe(400);
        
        expect(response.body).toEqual({
            status: 'error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            errors: {
                formErrors: [],
                fieldErrors: { email: [ 'Enter a valid email address.' ] }
            }
        });
        expect(await prisma.membership.count()).toBe(1);
    });

    test('Rejects a logged-out owner add action', async () => {
        const { cookie } = await getCookieAndTokenValue();

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set('Cookie', cookie);

        await request(app)
            .post(LOGOUT_ENDPOINT)
            .set('Cookie', cookie);

        const response = await request(app)
            .post(`${ADD_MEMBER_ENDPOINT}${workspace.body.data.id}/members`)
            .send({ email: SECOND_TEST_USER_EMAIL })
            .set('Cookie', cookie);
        
        expect(response.status).toBe(401);
        
        expect(response.body).toEqual({ status: 'error', code: 'UNAUTHORIZED', message: 'Unauthorized user' });
        expect(await prisma.membership.count()).toBe(1);
    });
})

afterAll(async () => {
    await prisma.$disconnect();
});