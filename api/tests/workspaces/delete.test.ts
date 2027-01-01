import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { getCookieAndTokenValue } from "../cookie.js";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD } from "../test.constant.js";
import request from 'supertest';
import app from "../../app.js";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const DELETE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const GET_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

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

afterAll(async () => {
    await prisma.$disconnect();
});