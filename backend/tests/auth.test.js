import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';

// Fake values that exist only inside this test file
const TEST_SECRET = 'test-only-secret-not-used-anywhere-else';
const TEST_PASSWORD = 'correct-horse-battery';

let mongo;
let savedSecret;
let user;

beforeAll(async () => {
  savedSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = TEST_SECRET;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init(); // build the unique index
}, 60000);

beforeEach(async () => {
  await User.deleteMany({});
  // Low bcrypt rounds keep the tests fast
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
  user = await User.create({ username: 'testmanager', passwordHash });
});

afterAll(async () => {
  if (savedSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = savedSecret;
  await mongoose.disconnect();
  await mongo.stop();
});

const login = (body) => request(app).post('/api/auth/login').send(body);

describe('POST /api/auth/login', () => {
  it('returns a token and the user, never the password hash', async () => {
    const res = await login({ username: 'testmanager', password: TEST_PASSWORD });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.username).toBe('testmanager');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('issues a token with the user id, the role and a 1 hour expiry', async () => {
    const res = await login({ username: 'testmanager', password: TEST_PASSWORD });
    const payload = jwt.verify(res.body.token, TEST_SECRET);
    expect(payload.sub).toBe(user.id);
    expect(payload.role).toBe('manager');
    expect(payload.exp - payload.iat).toBe(3600);
  });

  it('ignores the case of the username', async () => {
    const res = await login({ username: 'TestManager', password: TEST_PASSWORD });
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await login({ username: 'testmanager', password: 'wrong-password-here' });
    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  it('gives an unknown user exactly the same response as a wrong password', async () => {
    const wrongPassword = await login({ username: 'testmanager', password: 'wrong-password-here' });
    const unknownUser = await login({ username: 'nobody', password: 'wrong-password-here' });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  it('rejects a missing password with 400', async () => {
    const res = await login({ username: 'testmanager' });
    expect(res.status).toBe(400);
  });

  it('rejects unexpected extra fields with 400', async () => {
    const res = await login({ username: 'testmanager', password: TEST_PASSWORD, role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('returns a generic 500 and no token when JWT_SECRET is missing', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    delete process.env.JWT_SECRET;
    try {
      const res = await login({ username: 'testmanager', password: TEST_PASSWORD });
      expect(res.status).toBe(500);
      expect(res.body.token).toBeUndefined();
    } finally {
      process.env.JWT_SECRET = TEST_SECRET;
      spy.mockRestore();
    }
  });
});