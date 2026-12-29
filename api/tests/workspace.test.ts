import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma";
import app from "../app";
import request from 'supertest';
import { getCookieAndTokenValue } from "./cookie";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD, THIRD_TEST_USER_EMAIL, THIRD_TEST_USER_PASSWORD } from "./test.constant";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LIST_WORKSPACE_ENDPOINT = '/api/workspaces/';
const GET_WORKSPACE_ENDPOINT = '/api/workspaces/';
const DELETE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const ADD_MEMBER_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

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

describe('GET /api/workspaces/:workspaceId', () => {
    test(`Returns the workspace to its owner`, async () => {
        const { cookie } = await getCookieAndTokenValue();

        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);

        const response = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', cookie);
        
        expect(response.status).toBe(200);
        expect(response.body.data.id).toBe(workspace.body.data.id);
        expect(response.body.data.name).toBe(workspace.body.data.name);
        expect(response.body.data).keys(['id', 'name', 'createdAt']);
    });

    test(`Returns the workspace to a member`, async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie, userId: userBId } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);

        await prisma.workspace.update({
            where: {
                id: workspace.body.data.id
            },
            data: { memberships: { create: { userId: userBId, role: 'member' }}}
        });

        const response = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', userBCookie);
        
        expect(response.status).toBe(200);
        expect(response.body.data.id).toBe(workspace.body.data.id);
        expect(response.body.data.name).toBe(workspace.body.data.name);
        expect(response.body.data).keys(['id', 'name', 'createdAt']);
    });
    
    test(`Hides workspaces from non-members`, async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);

        const withWorkspaceId = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', userBCookie);

        const madeUpWorkspaceId = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}abcdefgh`)
            .set('Cookie', userBCookie);
        
        expect(withWorkspaceId.status).toBe(404);
        expect(withWorkspaceId.status).toEqual(madeUpWorkspaceId.status);

        expect(withWorkspaceId.body).toEqual({ status: 'error', code: 'NOT_FOUND', message: 'No workspace found' });
        expect(withWorkspaceId.body).toEqual(madeUpWorkspaceId.body);
    });

    test(`Rejects a logged-out user`, async () => {
        const { cookie } = await getCookieAndTokenValue();

        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);
        
        await request(app)
            .post(LOGOUT_ENDPOINT)
            .set('Cookie', cookie);

        const response = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', cookie);
        
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('UNAUTHORIZED');
    });
})

describe('DELETE /api/workspaces/:workspaceId', () => {
    test('Returns 403 for member', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie, userId: userBId } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);

        await prisma.workspace.update({
            where: { id: workspace.body.data.id },
            data: { memberships: { create: { userId: userBId, role: 'member' }}}
        });

        const response = await request(app)
            .delete(`${DELETE_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', userBCookie);
        
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('FORBIDDEN');
        expect(await prisma.workspace.count()).toBe(1);
    });

    test('Lets the owner delete only that workspace', async () => {
        const { cookie, userId } = await getCookieAndTokenValue();

        // User A workspace
        const workspaceOne = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace 1' })
            .set('Cookie', cookie);

        const workspaceTwo = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace 2' })
            .set('Cookie', cookie);

        const firstWorkspace = await request(app)
            .delete(`${DELETE_WORKSPACE_ENDPOINT}${workspaceOne.body.data.id}`)
            .set('Cookie', cookie);

        const secondWorkspace = await request(app)
            .get(`${GET_WORKSPACE_ENDPOINT}${workspaceTwo.body.data.id}`)
            .set('Cookie', cookie);

        const secondWorkspaceMember = await prisma.membership.findUnique({
            where: {
                userId_workspaceId: { userId, workspaceId: secondWorkspace.body.data.id }
            },
            select: { userId: true }
        })
        
        expect(firstWorkspace.status).toBe(204);
        expect(await prisma.workspace.count()).toBe(1);
        expect(await prisma.membership.count()).toBe(1);

        expect(secondWorkspaceMember?.userId).toBe(userId);
        expect(secondWorkspace.body.data.id).toBe(workspaceTwo.body.data.id);
        expect(secondWorkspace.body.data.name).toBe(workspaceTwo.body.data.name);
    });

    test('Hides workspaces from non-members', async () => {
        const { cookie } = await getCookieAndTokenValue();
        const { cookie: userBCookie } = await getCookieAndTokenValue('User B', SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD);

        // User A workspace
        const workspaceOne = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace 1' })
            .set('Cookie', cookie);

        const withWorkspaceId = await request(app)
            .delete(`${DELETE_WORKSPACE_ENDPOINT}${workspaceOne.body.data.id}`)
            .set('Cookie', userBCookie);

        const madeUpWorkspaceId = await request(app)
            .delete(`${DELETE_WORKSPACE_ENDPOINT}abcdefgh`)
            .set('Cookie', userBCookie);
        
        expect(withWorkspaceId.status).toBe(404);
        expect(madeUpWorkspaceId.status).toEqual(withWorkspaceId.status);
        
        expect(withWorkspaceId.body).toEqual({ status: 'error', code: 'NOT_FOUND', message: 'No workspace found' });
        expect(withWorkspaceId.body).toEqual(madeUpWorkspaceId.body);

        expect(await prisma.workspace.count()).toBe(1);
    });

    test(`Rejects a logged-out user`, async () => {
        const { cookie } = await getCookieAndTokenValue();

        const workspace = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'Test user workspace' })
            .set('Cookie', cookie);
        
        await request(app)
            .post(LOGOUT_ENDPOINT)
            .set('Cookie', cookie);

        const response = await request(app)
            .delete(`${DELETE_WORKSPACE_ENDPOINT}${workspace.body.data.id}`)
            .set('Cookie', cookie);
        
        expect(response.status).toBe(401);
        expect(response.body.code).toBe('UNAUTHORIZED');
        expect(await prisma.workspace.count()).toBe(1);
    });
})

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