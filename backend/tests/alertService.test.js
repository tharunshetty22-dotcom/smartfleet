import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';
import { getAlerts } from '../services/alertService.js';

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

describe('getAlerts', () => {
  it('returns no alerts when there is no data', async () => {
    expect(await getAlerts(NOW)).toEqual([]);
  });

  it('returns an insurance alert from a saved vehicle', async () => {
    const truck = await Vehicle.create({
      registrationNumber: 'TEST1',
      type: 'truck',
      insuranceExpiry: '2026-11-29',
    });
    const alerts = await getAlerts(NOW);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].type).toBe('insurance');
    expect(alerts[0].severity).toBe('overdue');
    expect(alerts[0].vehicleId).toBe(String(truck._id));
  });

  it('returns maintenance alerts for unfinished work only', async () => {
    const truck = await Vehicle.create({
      registrationNumber: 'TEST1',
      type: 'truck',
      odometerKm: 10000,
    });
    await Maintenance.create({
      vehicle: truck._id,
      serviceType: 'Oil change',
      dueDate: '2026-12-05',
      dueOdometerKm: 10200,
    });
    await Maintenance.create({
      vehicle: truck._id,
      serviceType: 'Brake check',
      dueDate: '2026-11-01',
      completedAt: '2026-11-02',
    });
    const alerts = await getAlerts(NOW);
    expect(alerts.map((a) => a.type).sort()).toEqual([
      'maintenance-date',
      'maintenance-odometer',
    ]);
    expect(alerts.every((a) => a.serviceType === 'Oil change')).toBe(true);
  });

  it('uses India time to decide today', async () => {
    await Vehicle.create({
      registrationNumber: 'TEST1',
      type: 'truck',
      insuranceExpiry: '2026-11-30',
    });
    // 7:00 pm UTC on 30 Nov is already 1 Dec in India
    const alerts = await getAlerts(new Date('2026-11-30T19:00:00Z'));
    expect(alerts[0].severity).toBe('overdue');
  });
});