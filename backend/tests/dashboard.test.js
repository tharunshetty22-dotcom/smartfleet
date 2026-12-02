import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from './helpers/authedRequest.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Vehicle.init(), Maintenance.init()]);
}, 60000);

beforeEach(async () => {
  await Promise.all([Vehicle.deleteMany({}), Maintenance.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('GET /api/dashboard', () => {
  it('returns zeros when there is no data', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      vehicles: { total: 0, active: 0, inactive: 0, maintenance: 0 },
      alertCounts: { overdue: 0, upcoming: 0 },
      alerts: [],
    });
  });

  it('counts vehicles and reports an overdue alert', async () => {
    await Vehicle.create({ registrationNumber: 'A1', type: 'truck' });
    await Vehicle.create({
      registrationNumber: 'I1',
      type: 'van',
      status: 'inactive',
      insuranceExpiry: '2020-01-01',
    });
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.vehicles).toEqual({ total: 2, active: 1, inactive: 1, maintenance: 0 });
    expect(res.body.alertCounts).toEqual({ overdue: 1, upcoming: 0 });
    expect(res.body.alerts[0].registrationNumber).toBe('I1');
    expect(res.body.alerts[0].type).toBe('insurance');
  });
});