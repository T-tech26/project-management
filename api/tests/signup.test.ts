import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "../lib/prisma.js";
import request from 'supertest';
import app from "../app.js";

const SIGNUP_API_URL='/api/auth/signup';

beforeEach(async () => {
    await prisma.user.deleteMany();
})

describe('POST /signup', () => {
    test('Create a user and never return a password hash', async () => {

        const user = await request(app)
            .post(SIGNUP_API_URL)
            .send({
                name: 'Tari',
                email: 'test_user@email.test',
                password: '11111111'
            });

        const password = await prisma.user.findUnique({
            where: { id: user.body.data.id },
            select: { passwordHash: true }
        });

        expect(user.status).toBe(201);
        expect(user.body.status).toBe('success');
        expect(user.body.data).keys(['id', 'name', 'email', 'createdAt']);
        expect(user.body.data.passwordHash).toBeUndefined();
        expect(await prisma.user.count()).toBe(1);
        expect(password?.passwordHash.startsWith('$argon2id$')).toBeTruthy();
    });

    test('Create two users with duplicate email and expect 409 conflict error', async () => {
        await request(app)
            .post(SIGNUP_API_URL)
            .send({
                name: 'Test',
                email: 'test_user@email.test',
                password: '11111111'
            });

        const user2 = await request(app)
            .post(SIGNUP_API_URL)
            .send({
                name: 'Test',
                email: '  TEST_user@email.test   ',
                password: '11111111'
            });
            
        expect(user2.status).toBe(409);
        expect(user2.body.code).toBe('CONFLICT');
        expect(await prisma.user.count()).toBe(1);
    })

    test('Create a user with a bad request body, with reponse code VALIDATION_ERROR and expect no user to be created', async () => {
        const user = await request(app)
            .post(SIGNUP_API_URL)
            .send({
                name: 'TestUser',
                email: 'second_test_user@email.test',
            });

        expect(user.status).toBe(400);
        expect(user.body.code).toBe('VALIDATION_ERROR');
        expect(user.body.errors.fieldErrors).key('password');
        expect(await prisma.user.count()).toBe(0);
    })
})


afterAll(async () => {
    await prisma.$disconnect();
});