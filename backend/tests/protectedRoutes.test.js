import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';

// Fake values that exist only inside this test file
const TEST_SECRET = 'test-only-secret-not-used-anywhere-else';
const SOME_ID = '507f1f77bcf86cd799439011';

let savedSecret;

beforeAll(() => {
  savedSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = TEST_SECRET;
});

afterAll(() => {
  if (savedSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = savedSecret;
});

const protectedRoutes = [
  ['get', '/api/vehicles'],
  ['post', '/api/vehicles'],
  ['get', `/api/vehicles/${SOME_ID}`],
  ['put', `/api/vehicles/${SOME_ID}`],
  ['delete', `/api/vehicles/${SOME_ID}`],
  ['put', `/api/vehicles/${SOME_ID}/driver`],
  ['get', '/api/drivers'],
  ['post', '/api/drivers'],
  ['get', `/api/drivers/${SOME_ID}`],
  ['put', `/api/drivers/${SOME_ID}`],
  ['delete', `/api/drivers/${SOME_ID}`],
  ['get', '/api/maintenance'],
  ['post', '/api/maintenance'],
  ['get', `/api/maintenance/${SOME_ID}`],
  ['put', `/api/maintenance/${SOME_ID}`],
  ['delete', `/api/maintenance/${SOME_ID}`],
  ['get', '/api/dashboard'],
];

const routeGroups = ['/api/vehicles', '/api/drivers', '/api/maintenance', '/api/dashboard'];

describe('protected routes', () => {
  it.each(protectedRoutes)('%s %s rejects a request with no token', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it.each(routeGroups)('%s rejects a token signed with the wrong secret', async (path) => {
    const token = jwt.sign({ sub: 'user123', role: 'manager' }, 'some-other-secret', {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await request(app).get(path).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });
});

describe('public routes', () => {
  it('keeps /api/health open without a token', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('keeps /api/auth/login open: bad input gets 400, not 401 from the middleware', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});