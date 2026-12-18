import { expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

test('GET /health check the api health', async () => {
    const response = await request(app).get('/health');
    
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status : 'ok' });
    expect(response.get('Content-type')).contain('json');
})