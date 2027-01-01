import request from "supertest";
import { beforeEach, describe, test, expect, afterAll } from "vitest";
import app from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { getCookieAndTokenValue } from "../cookie.js";
import { SECOND_TEST_USER_EMAIL, SECOND_TEST_USER_PASSWORD } from "../test.constant.js";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LIST_WORKSPACE_ENDPOINT = '/api/workspaces/';
const LOGOUT_ENDPOINT = '/api/auth/logout';

beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.workspace.deleteMany();
});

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