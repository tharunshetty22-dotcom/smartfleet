import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';

process.env.JWT_SECRET = 'test-only-secret-for-create-manager';
const token = jwt.sign({ sub: 'test-manager-id', role: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const auth = { Authorization: 'Bearer ' + token };
const validBody = { username: 'NewManager', password: 'a-long-enough-password' };

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('POST /api/auth/users', () => {
  it('refuses a request without a login token', async () => {
    const res = await request(app).post('/api/auth/users').send(validBody);
    expect(res.status).toBe(401);
    expect(await User.countDocuments()).toBe(0);
  });

  it('creates a manager and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/users').set(auth).send(validBody);
    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe('newmanager');
    expect(res.body.user.passwordHash).toBeUndefined();
    const saved = await User.findOne({ username: 'newmanager' });
    expect(saved.passwordHash).not.toBe(validBody.password);
    expect(await bcrypt.compare(validBody.password, saved.passwordHash)).toBe(true);
  });

  it('lets the new manager log in', async () => {
    await request(app).post('/api/auth/users').set(auth).send(validBody);
    const res = await request(app).post('/api/auth/login').send({ username: 'newmanager', password: validBody.password });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
  });

  it('rejects a password shorter than 12 characters', async () => {
    const res = await request(app).post('/api/auth/users').set(auth).send({ username: 'shortpass', password: 'too-short' });
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it('rejects a username that already exists, ignoring case', async () => {
    await request(app).post('/api/auth/users').set(auth).send(validBody);
    const res = await request(app).post('/api/auth/users').set(auth).send({ username: 'NEWMANAGER', password: 'another-long-password' });
    expect(res.status).toBe(409);
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects unexpected extra fields', async () => {
    const res = await request(app).post('/api/auth/users').set(auth).send({ ...validBody, isAdmin: true });
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });
});


describe('POST /api/auth/users roles', () => {
  it('creates an admin when asked and defaults to manager', async () => {
    const a = await request(app).post('/api/auth/users').set(auth).send({ username: 'boss', password: 'a-long-enough-password', role: 'admin' });
    expect(a.status).toBe(201);
    expect(a.body.user.role).toBe('admin');
    const m = await request(app).post('/api/auth/users').set(auth).send(validBody);
    expect(m.body.user.role).toBe('manager');
  });
});

