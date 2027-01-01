import request from 'supertest';
import app from '../app.js';

const SIGNUP_API_URL='/api/auth/signup';
const LOGIN_API_URL='/api/auth/login';

export const createTestUser = async (name: string, email: string, password: string) => {
    return await request(app)
        .post(SIGNUP_API_URL)
        .send({
            name: name,
            email: email,
            password: password
        });
};

export const loginTestUser = async (email: string, password: string) => {
    return await request.agent(app)
        .post(LOGIN_API_URL)
        .send({
            email: email,
            password: password
        })
}