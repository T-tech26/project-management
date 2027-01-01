import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { getCookieAndTokenValue } from "../cookie.js";
import request from 'supertest';
import app from "../../app.js";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD } from "../test.constant.js";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const GET_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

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

afterAll(async () => {
    await prisma.$disconnect();
});