import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma";
import app from "../app";
import request from 'supertest';
import { getCookieAndTokenValue } from "./cookie";
import { hashSessionToken } from "../lib/session-token";

const CREATE_WORKSPACE_ENDPOINT = '/api/workspaces/';
const SIGNUP_ENDPOINT='/api/auth/signup';
const LOGIN_ENDPOINT='/api/auth/login';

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
        const { cookie, token } = await getCookieAndTokenValue();

        // Create second user
        await request(app)
            .post(SIGNUP_ENDPOINT)
            .send({ 
                name: 'Second user',
                email: 'secondtestuser@email.test',
                password: '12345678'
            });

        // Login second user
        const user = await request.agent(app)
            .post(LOGIN_ENDPOINT)
            .send({
                email: 'secondtestuser@email.test',
                password: '12345678'
            });

        // Create workspace with second user id
        const response = await request(app)
            .post(CREATE_WORKSPACE_ENDPOINT)
            .send({ name: 'New workspace ', userId: user.body.data.id })
            .set('Cookie', cookie);

        const member = await prisma.membership.findFirst({
            select: {
                userId: true
            }
        })

        // Get the first user id from the session
        const firstUserId = await prisma.session.findUnique({
            where: { tokenHash: hashSessionToken(token) },
            select: {
                userId: true
            }
        })

        expect(response.status).toBe(201);
        expect(member?.userId).toBe(firstUserId?.userId);
        expect(member?.userId).not.toBe(user.body.data.id);
    })
})

afterAll(async () => {
    await prisma.$disconnect();
});