import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from './helpers/authedRequest.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Vehicle from '../models/Vehicle.js';

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Vehicle.init(); // make sure the unique index exists
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Vehicle.deleteMany({});
});

const validVehicle = {
  registrationNumber: 'KA01AB1234',
  type: 'truck',
  odometerKm: 1000,
};

describe('POST /api/vehicles', () => {
  it('creates a vehicle', async () => {
    const res = await request(app).post('/api/vehicles').send(validVehicle);
    expect(res.status).toBe(201);
    expect(res.body.registrationNumber).toBe('KA01AB1234');
    expect(res.body.status).toBe('active');
  });

  it('rejects invalid input with 400', async () => {
    const res = await request(app).post('/api/vehicles').send({ type: 'truck' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('rejects a duplicate registration with 409', async () => {
    await request(app).post('/api/vehicles').send(validVehicle);
    const res = await request(app).post('/api/vehicles').send(validVehicle);
    expect(res.status).toBe(409);
  });
});

describe('GET /api/vehicles', () => {
  it('lists vehicles', async () => {
    await request(app).post('/api/vehicles').send(validVehicle);
    const res = await request(app).get('/api/vehicles');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe('GET /api/vehicles/:id', () => {
  it('returns one vehicle', async () => {
    const created = await request(app).post('/api/vehicles').send(validVehicle);
    const res = await request(app).get(`/api/vehicles/${created.body._id}`);
    expect(res.status).toBe(200);
    expect(res.body.type).toBe('truck');
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get(`/api/vehicles/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/vehicles/not-an-id');
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/vehicles/:id', () => {
  it('updates a vehicle', async () => {
    const created = await request(app).post('/api/vehicles').send(validVehicle);
    const res = await request(app)
      .put(`/api/vehicles/${created.body._id}`)
      .send({ ...validVehicle, status: 'maintenance' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('maintenance');
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app)
      .put(`/api/vehicles/${new mongoose.Types.ObjectId()}`)
      .send(validVehicle);
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/vehicles/:id', () => {
  it('deletes a vehicle', async () => {
    const created = await request(app).post('/api/vehicles').send(validVehicle);
    const res = await request(app).delete(`/api/vehicles/${created.body._id}`);
    expect(res.status).toBe(204);
    const after = await request(app).get(`/api/vehicles/${created.body._id}`);
    expect(after.status).toBe(404);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).delete(`/api/vehicles/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });
});