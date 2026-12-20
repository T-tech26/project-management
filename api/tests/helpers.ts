import request from 'supertest';
import app from '../app';

const SIGNUP_API_URL='/api/auth/signup';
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