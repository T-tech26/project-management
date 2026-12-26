import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma";
import app from "../app";
import request from 'supertest';
import { getCookieAndTokenValue } from "./cookie";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD } from "./test.constant";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LIST_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

describe('POST /', () => {
    test('Create workspace with valid name and return 201, with one workspace and one member with role as owner', async () => {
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

    test('Create workspace with an invalid name and return 400, with no workspace', async () => {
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

    test('Create workspace with valid name, but no cookie(not logged in), return 401 with no workspace', async () => {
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

    test('Create workspace with a valid name, but with another user ID, return 201, but member should be logged in user', async () => {
        // First user
        const { cookie, userId } = await getCookieAndTokenValue();
        
        // Create second user
        const { userId: secondUserId } = await getCookieAndTokenValue('Second user', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // Create workspace with second user id
        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace ', secondUserId })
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

describe('GET /api/workspaces', () => {
    test(`Lists only the user's own workspaces`, async () => {
            // First user
            const { cookie } = await getCookieAndTokenValue();
            
            // Second user
            const { cookie: secondUserCookie } = await getCookieAndTokenValue('SecondUser', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);
        
            // Create first user workspace
            await request(app)
                .post(CREATE_WORKSPACE_ENDPOINT)
                .send({ name: 'First user workspace' })
                .set('Cookie', cookie);

            // Create second user workspace
            await request(app)
                .post(CREATE_WORKSPACE_ENDPOINT)
                .send({ name: 'Second user workspace' })
                .set('Cookie', secondUserCookie);

            const listFirstUserWorkspace = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', cookie);

            const listSecondUserWorkspace = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', secondUserCookie);
            
            expect(listFirstUserWorkspace.status).toBe(200);
            expect(listFirstUserWorkspace.body.data[0].name).toBe('First user workspace');
            expect(listFirstUserWorkspace.body.data).toHaveLength(1);

            expect(listSecondUserWorkspace.status).toBe(200);
            expect(listSecondUserWorkspace.body.data[0].name).toBe('Second user workspace');
            expect(listSecondUserWorkspace.body.data).toHaveLength(1);
    })

    test(`Includes workspaces where the user is only a member`, async () => {
            // First user
            const { cookie } = await getCookieAndTokenValue();
            
            // Second user
            const { cookie: secondUserCookie, userId } = await getCookieAndTokenValue('SecondUser', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);
        
            // Create first user workspace
            const workspace = await request(app)
                .post(CREATE_WORKSPACE_ENDPOINT)
                .send({ name: 'First user workspace' })
                .set('Cookie', cookie);

            await prisma.workspace.update({
                where: { id: workspace.body.data.id },
                data: { memberships: { create: [{ userId: userId, role: 'member' }] }},
                select: { memberships: true }
            });
            
            const listFirstUserWorkspace = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', cookie);
            
            const listSecondUserWorkspace = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', secondUserCookie);
            
            expect(listFirstUserWorkspace.status).toBe(200);
            expect(listFirstUserWorkspace.body.data[0].name).toBe('First user workspace');
            expect(listFirstUserWorkspace.body.data).toHaveLength(1);

            expect(listSecondUserWorkspace.status).toBe(200);
            expect(listSecondUserWorkspace.body.data[0].name).toBe('First user workspace');
            expect(listSecondUserWorkspace.body.data).toHaveLength(1);
    })

    test('Lists workspaces newest first', async () => {
            const { cookie } = await getCookieAndTokenValue();

            await request(app)
                .post(CREATE_WORKSPACE_ENDPOINT)
                .send({ name: 'First workspace' })
                .set('Cookie', cookie);

            const secondWorkspace = await request(app)
                .post(CREATE_WORKSPACE_ENDPOINT)
                .send({ name: 'Second workspace' })
                .set('Cookie', cookie);

            await prisma.workspace.update({
                where: { id: secondWorkspace.body.data.id },
                data: { createdAt: new Date(Date.now() + 2 * 1000) }
            })

            const workspaces = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', cookie);

            expect(workspaces.status).toBe(200);
            expect(workspaces.body.data[0].name).toBe('Second workspace');
            expect(workspaces.body.data[1].name).toBe('First workspace');
        }
    )

    test('Return 200, with an empty list of workspace', async () => {
            const { cookie } = await getCookieAndTokenValue();

            const response = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', cookie);

            expect(response.status).toBe(200);
            expect(response.body.data).toHaveLength(0);
        }
    )

    test('Return 401 while listing workspaces without login', async () => {
            const { cookie } = await getCookieAndTokenValue();

            await request(app)
                .post(LOGOUT_ENDPOINT)
                .set('Cookie', cookie)

            const response = await request(app)
                .get(LIST_WORKSPACE_ENDPOINT)
                .set('Cookie', cookie)

            expect(response.status).toBe(401);
            expect(response.body.code).toBe('UNAUTHORIZED');
        }
    )
})

afterAll(async () => {
    await prisma.$disconnect();
});