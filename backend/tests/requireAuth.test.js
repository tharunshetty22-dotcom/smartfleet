import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/requireAuth.js';

// Fake value that exists only inside this test file
const TEST_SECRET = 'test-only-secret-not-used-anywhere-else';

let savedSecret;

beforeAll(() => {
  savedSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = TEST_SECRET;
});

afterAll(() => {
  if (savedSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = savedSecret;
});

// A tiny app with one protected route, so the middleware is tested on its own
const app = express();
app.get('/protected', requireAuth, (req, res) => res.json({ user: req.user }));

const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const nowSeconds = () => Math.floor(Date.now() / 1000);

const validToken = () =>
  jwt.sign({ sub: 'user123', role: 'manager' }, TEST_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });

const get = (authorization) => {
  const req = request(app).get('/protected');
  return authorization === undefined ? req : req.set('Authorization', authorization);
};

describe('requireAuth middleware', () => {
  it('rejects a request with no Authorization header', async () => {
    const res = await get();
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('rejects a scheme other than Bearer', async () => {
    const res = await get(`Basic ${validToken()}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('rejects Bearer with no token', async () => {
    const res = await get('Bearer');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('rejects a header with extra parts', async () => {
    const res = await get(`Bearer ${validToken()} extra`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('rejects a garbage token', async () => {
    const res = await get('Bearer not-a-real-token');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('rejects a token signed with a different secret', async () => {
    const token = jwt.sign({ sub: 'user123', role: 'manager' }, 'some-other-secret', {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const res = await get(`Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('rejects a token whose payload was changed after signing', async () => {
    const [head, , signature] = validToken().split('.');
    const forgedPayload = encode({ sub: 'user123', role: 'admin', exp: nowSeconds() + 3600 });
    const res = await get(`Bearer ${head}.${forgedPayload}.${signature}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('rejects an expired token', async () => {
    const token = jwt.sign(
      { sub: 'user123', role: 'manager', exp: nowSeconds() - 10 },
      TEST_SECRET,
      { algorithm: 'HS256' },
    );
    const res = await get(`Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('rejects a token signed with a different algorithm (HS512)', async () => {
    const token = jwt.sign({ sub: 'user123', role: 'manager' }, TEST_SECRET, {
      algorithm: 'HS512',
      expiresIn: '1h',
    });
    const res = await get(`Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('rejects an unsigned token that claims alg none', async () => {
    const token = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({
      sub: 'user123',
      role: 'manager',
      exp: nowSeconds() + 3600,
    })}.`;
    const res = await get(`Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('lets a valid token through and sets req.user', async () => {
    const res = await get(`Bearer ${validToken()}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'user123', role: 'manager' });
  });

  it('returns a 500 and never lets the request through when JWT_SECRET is missing', async () => {
    const token = validToken();
    delete process.env.JWT_SECRET;
    try {
      const res = await get(`Bearer ${token}`);
      expect(res.status).toBe(500);
      expect(res.body.user).toBeUndefined();
    } finally {
      process.env.JWT_SECRET = TEST_SECRET;
    }
  });
});