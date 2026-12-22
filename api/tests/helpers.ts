import request from 'supertest';
import app from '../app';

const SIGNUP_API_URL='/api/auth/signup';
const LOGIN_API_URL='/api/auth/login';
export const TEST_USER_EMAIL='test@email.test';
export const TEST_USER_PASSWORD='12345678';

export const createTestUser = async () => {
    return await request(app)
        .post(SIGNUP_API_URL)
        .send({
            name: 'Tari',
            email: TEST_USER_EMAIL,
            password: TEST_USER_PASSWORD
        });
};

export const loginTestUser = async () => {
    return await request.agent(app)
        .post(LOGIN_API_URL)
        .send({
            email: TEST_USER_EMAIL,
            password: TEST_USER_PASSWORD
        })
}