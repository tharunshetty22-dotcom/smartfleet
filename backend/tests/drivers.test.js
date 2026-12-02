import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from './helpers/authedRequest.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Driver from '../models/Driver.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Driver.init(); // build the unique index before testing duplicates
}, 60000);

beforeEach(async () => {
  await Driver.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const valid = { name: 'Test Driver', phone: '9000000000', licenceNumber: 'test123' };
const createDriver = (data = valid) => request(app).post('/api/drivers').send(data);

describe('Driver API', () => {
  it('creates a driver with defaults', async () => {
    const res = await createDriver();
    expect(res.status).toBe(201);
    expect(res.body.licenceNumber).toBe('TEST123');
    expect(res.body.available).toBe(true);
  });

  it('rejects a missing name', async () => {
    const res = await createDriver({ phone: '9000000000', licenceNumber: 'A1' });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid phone number', async () => {
    const res = await createDriver({ ...valid, phone: '12ab' });
    expect(res.status).toBe(400);
  });

  it('rejects unknown fields', async () => {
    const res = await createDriver({ ...valid, role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('rejects a duplicate licence number, ignoring case', async () => {
    await createDriver();
    const res = await createDriver({ ...valid, licenceNumber: 'TEST123' });
    expect(res.status).toBe(409);
  });

  it('lists drivers', async () => {
    await createDriver();
    const res = await request(app).get('/api/drivers');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('updates a driver', async () => {
    const { body } = await createDriver();
    const res = await request(app)
      .put(`/api/drivers/${body._id}`)
      .send({ ...valid, available: false });
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
  });

  it('rejects an invalid id', async () => {
    const res = await request(app).get('/api/drivers/abc');
    expect(res.status).toBe(400);
  });

  it('deletes a driver', async () => {
    const { body } = await createDriver();
    const deleted = await request(app).delete(`/api/drivers/${body._id}`);
    expect(deleted.status).toBe(204);
    const after = await request(app).get(`/api/drivers/${body._id}`);
    expect(after.status).toBe(404);
  });
});