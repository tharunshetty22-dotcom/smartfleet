import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from './helpers/authedRequest.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';

let mongo;
let truck;
let van;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Vehicle.init(), Maintenance.init()]);
}, 60000);

beforeEach(async () => {
  await Promise.all([Vehicle.deleteMany({}), Maintenance.deleteMany({})]);
  truck = await Vehicle.create({ registrationNumber: 'TEST1', type: 'truck' });
  van = await Vehicle.create({ registrationNumber: 'TEST2', type: 'van' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const job = (extra = {}) => ({
  vehicle: truck.id,
  serviceType: 'Oil change',
  dueDate: '2027-01-15',
  ...extra,
});
const create = (data = job()) => request(app).post('/api/maintenance').send(data);

describe('Maintenance API', () => {
  it('creates a scheduled record', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body.dueDate).toBe('2027-01-15T00:00:00.000Z');
  });

  it('rejects unfinished work without due information', async () => {
    const res = await create({ vehicle: truck.id, serviceType: 'Oil change' });
    expect(res.status).toBe(400);
  });

  it('accepts completed work without due information', async () => {
    const res = await create({
      vehicle: truck.id,
      serviceType: 'Tyre change',
      completedAt: '2026-11-01',
    });
    expect(res.status).toBe(201);
  });

  it('rejects a wrong date format', async () => {
    const res = await create(job({ dueDate: '15-01-2027' }));
    expect(res.status).toBe(400);
  });

  it('rejects a negative cost', async () => {
    const res = await create(job({ cost: -50 }));
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown vehicle', async () => {
    const res = await create(job({ vehicle: new mongoose.Types.ObjectId().toString() }));
    expect(res.status).toBe(404);
  });

  it('lists history for one vehicle', async () => {
    await create();
    await create(job({ vehicle: van.id }));
    const res = await request(app).get(`/api/maintenance?vehicle=${truck.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].vehicle).toBe(truck.id);
  });

  it('rejects an invalid vehicle filter', async () => {
    const res = await request(app).get('/api/maintenance?vehicle=abc');
    expect(res.status).toBe(400);
  });

  it('marks a job as completed', async () => {
    const { body } = await create();
    const res = await request(app)
      .put(`/api/maintenance/${body._id}`)
      .send(job({ completedAt: '2026-11-30', cost: 1500 }));
    expect(res.status).toBe(200);
    expect(res.body.completedAt).toBe('2026-11-30T00:00:00.000Z');
  });

  it('rejects an invalid record id', async () => {
    const res = await request(app).get('/api/maintenance/abc');
    expect(res.status).toBe(400);
  });

  it('deletes a record', async () => {
    const { body } = await create();
    const deleted = await request(app).delete(`/api/maintenance/${body._id}`);
    expect(deleted.status).toBe(204);
    const after = await request(app).get(`/api/maintenance/${body._id}`);
    expect(after.status).toBe(404);
  });

  it('blocks deleting a vehicle that has records', async () => {
    const { body } = await create();
    const blocked = await request(app).delete(`/api/vehicles/${truck.id}`);
    expect(blocked.status).toBe(409);
    await request(app).delete(`/api/maintenance/${body._id}`);
    const deleted = await request(app).delete(`/api/vehicles/${truck.id}`);
    expect(deleted.status).toBe(204);
  });
});