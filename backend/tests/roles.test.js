import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { requireRole } from '../middleware/requireRole.js';

process.env.JWT_SECRET = 'test-only-secret-for-roles';
const sign = (role) => jwt.sign({ sub: 'u1', role }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const manager = { Authorization: 'Bearer ' + sign('manager') };
const id = '507f1f77bcf86cd799439011';

describe('role rules', () => {
  const blocked = [
    ['put', '/api/vehicles/' + id],
    ['delete', '/api/vehicles/' + id],
    ['put', '/api/drivers/' + id],
    ['delete', '/api/drivers/' + id],
    ['put', '/api/maintenance/' + id],
    ['delete', '/api/maintenance/' + id],
  ];

  it.each(blocked)('refuses a manager on %s %s', async (method, url) => {
    const res = await request(app)[method](url).set(manager).send({});
    expect(res.status).toBe(403);
  });

  function run(role) {
    const res = { status: (code) => { res.code = code; return res; }, json: () => res };
    let called = false;
    requireRole('admin')({ user: role ? { role } : undefined }, res, () => { called = true; });
    return { called, code: res.code };
  }

  it('lets an admin through', () => {
    expect(run('admin').called).toBe(true);
  });

  it('refuses a manager and a request with no user', () => {
    expect(run('manager')).toEqual({ called: false, code: 403 });
    expect(run(undefined)).toEqual({ called: false, code: 403 });
  });
});

describe('account creation', () => {
  it('refuses a manager on POST /api/auth/users', async () => {
    const res = await request(app).post('/api/auth/users').set(manager).send({ username: 'abc', password: 'a-long-enough-password' });
    expect(res.status).toBe(403);
  });
});
