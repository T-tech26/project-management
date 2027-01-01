import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { getCookieAndTokenValue } from "../cookie.js";
import request from "supertest";
import app from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD } from "../test.constant.js";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

describe('POST /api/workspaces', () => {
    test('Creates a workspace with the user as its only owner', async () => {
        const { cookie } = await getCookieAndTokenValue();

        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' })
            .set("Cookie", cookie);

        const member = await prisma.membership.findFirst({
            select: {
                role: true
            }
        });
        
        expect(response.status).toBe(201);
        expect(response.body.data).keys(['id', 'name', 'createdAt']);
        expect(await prisma.workspace.count()).toBe(1);
        expect(await prisma.membership.count()).toBe(1);
        expect(member?.role).toBe('owner');
    });

    test('Rejects a blank name and creates nothing', async () => {
        const { cookie } = await getCookieAndTokenValue();

        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: '   ' })
            .set('Cookie', cookie);
        
        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            status: 'error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            errors: {
                formErrors: [],
                fieldErrors: { name: [ 'Name should be at least 2 characters.' ] }
            }
        })
        expect(await prisma.workspace.count()).toBe(0);
    })

    test('Rejects a logged-out user and creates nothing', async () => {
        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace' });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ 
            status: 'error', 
            code: 'UNAUTHORIZED', 
            message: 'Unauthorized user' 
        })
        expect(await prisma.workspace.count()).toBe(0);
    })

    test('Ignores a userId sent in the body', async () => {
        // First user
        const { cookie, userId } = await getCookieAndTokenValue();
        
        // Create second user
        const { userId: secondUserId } = await getCookieAndTokenValue('Second user', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // Create workspace with second user id
        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace', userId: secondUserId })
            .set('Cookie', cookie);

        const member = await prisma.membership.findFirst({
            select: {
                userId: true
            }
        })

        expect(response.status).toBe(201);
        expect(member?.userId).toBe(userId);
        expect(member?.userId).not.toBe(secondUserId);
    })
})

afterAll(async () => {
    await prisma.$disconnect();
});