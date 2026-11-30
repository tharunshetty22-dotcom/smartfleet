import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';
import { getDashboard } from '../services/dashboardService.js';

// 11:30 am on 30 Nov 2026 in India
const NOW = new Date('2026-11-30T06:00:00Z');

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

describe('getDashboard', () => {
  it('returns zeros and no alerts when there is no data', async () => {
    expect(await getDashboard(NOW)).toEqual({
      vehicles: { total: 0, active: 0, inactive: 0, maintenance: 0 },
      alertCounts: { overdue: 0, upcoming: 0 },
      alerts: [],
    });
  });

  it('counts vehicles by status', async () => {
    await Vehicle.create({ registrationNumber: 'A1', type: 'truck' });
    await Vehicle.create({ registrationNumber: 'A2', type: 'van' });
    await Vehicle.create({ registrationNumber: 'I1', type: 'van', status: 'inactive' });
    await Vehicle.create({ registrationNumber: 'M1', type: 'truck', status: 'maintenance' });
    const { vehicles } = await getDashboard(NOW);
    expect(vehicles).toEqual({ total: 4, active: 2, inactive: 1, maintenance: 1 });
  });

  it('counts overdue and upcoming alerts', async () => {
    await Vehicle.create({
      registrationNumber: 'A1',
      type: 'truck',
      insuranceExpiry: '2026-11-29',
    });
    await Vehicle.create({
      registrationNumber: 'A2',
      type: 'van',
      insuranceExpiry: '2026-12-10',
    });
    const { alertCounts, alerts } = await getDashboard(NOW);
    expect(alerts).toHaveLength(2);
    expect(alertCounts).toEqual({ overdue: 1, upcoming: 1 });
  });
});