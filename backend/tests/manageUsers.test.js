import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';

process.env.JWT_SECRET = 'test-only-secret-for-manage-users';
const tokenFor = (user) => 'Bearer ' + jwt.sign({ sub: String(user._id), role: user.role }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });

let mongo;
let admin;
let worker;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  admin = await User.create({ username: 'admin1', passwordHash: 'x', role: 'admin' });
  worker = await User.create({ username: 'worker1', passwordHash: 'x', role: 'manager' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('manage users', () => {
  it('lists users without password hashes', async () => {
    const res = await request(app).get('/api/auth/users').set('Authorization', tokenFor(admin));
    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(2);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('lets an admin delete a manager', async () => {
    const res = await request(app).delete('/api/auth/users/' + worker._id).set('Authorization', tokenFor(admin));
    expect(res.status).toBe(204);
    expect(await User.countDocuments()).toBe(1);
  });

  it('refuses a manager on list and delete', async () => {
    const a = await request(app).get('/api/auth/users').set('Authorization', tokenFor(worker));
    const b = await request(app).delete('/api/auth/users/' + admin._id).set('Authorization', tokenFor(worker));
    expect([a.status, b.status]).toEqual([403, 403]);
    expect(await User.countDocuments()).toBe(2);
  });

  it('does not let an admin delete their own account', async () => {
    const res = await request(app).delete('/api/auth/users/' + admin._id).set('Authorization', tokenFor(admin));
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(2);
  });

  it('returns 400 for a bad id and 404 for an unknown one', async () => {
    const bad = await request(app).delete('/api/auth/users/not-an-id').set('Authorization', tokenFor(admin));
    const none = await request(app).delete('/api/auth/users/507f1f77bcf86cd799439011').set('Authorization', tokenFor(admin));
    expect([bad.status, none.status]).toEqual([400, 404]);
  });
});
