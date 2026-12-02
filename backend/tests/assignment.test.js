import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from './helpers/authedRequest.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Vehicle from '../models/Vehicle.js';
import Driver from '../models/Driver.js';

let mongo;
let truck;
let van;
let driver;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Vehicle.init(), Driver.init()]); // build unique indexes
}, 60000);

beforeEach(async () => {
  await Promise.all([Vehicle.deleteMany({}), Driver.deleteMany({})]);
  truck = await Vehicle.create({ registrationNumber: 'TEST1', type: 'truck' });
  van = await Vehicle.create({ registrationNumber: 'TEST2', type: 'van' });
  driver = await Driver.create({
    name: 'Test Driver',
    phone: '9000000000',
    licenceNumber: 'LIC1',
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const assign = (vehicleId, driverId) =>
  request(app).put(`/api/vehicles/${vehicleId}/driver`).send({ driverId });

describe('Driver assignment', () => {
  it('assigns a driver to a vehicle', async () => {
    const res = await assign(truck.id, driver.id);
    expect(res.status).toBe(200);
    expect(res.body.driver).toBe(driver.id);
  });

  it('rejects assigning the same driver to a second vehicle', async () => {
    await assign(truck.id, driver.id);
    const res = await assign(van.id, driver.id);
    expect(res.status).toBe(409);
  });

  it('unassigns, then allows the driver on another vehicle', async () => {
    await assign(truck.id, driver.id);
    const removed = await assign(truck.id, null);
    expect(removed.body.driver).toBeUndefined();
    const res = await assign(van.id, driver.id);
    expect(res.status).toBe(200);
  });

  it('returns 404 for an unknown driver', async () => {
    const res = await assign(truck.id, new mongoose.Types.ObjectId().toString());
    expect(res.status).toBe(404);
  });

  it('returns 404 for an unknown vehicle', async () => {
    const res = await assign(new mongoose.Types.ObjectId().toString(), driver.id);
    expect(res.status).toBe(404);
  });

  it('rejects a missing driverId', async () => {
    const res = await request(app).put(`/api/vehicles/${truck.id}/driver`).send({});
    expect(res.status).toBe(400);
  });

  it('keeps the driver when vehicle details are edited', async () => {
    await assign(truck.id, driver.id);
    const res = await request(app)
      .put(`/api/vehicles/${truck.id}`)
      .send({ registrationNumber: 'TEST1', type: 'truck', odometerKm: 50 });
    expect(res.status).toBe(200);
    expect(res.body.driver).toBe(driver.id);
  });

  it('blocks deleting an assigned driver until unassigned', async () => {
    await assign(truck.id, driver.id);
    const blocked = await request(app).delete(`/api/drivers/${driver.id}`);
    expect(blocked.status).toBe(409);
    await assign(truck.id, null);
    const deleted = await request(app).delete(`/api/drivers/${driver.id}`);
    expect(deleted.status).toBe(204);
  });

  it('frees the driver when the vehicle is deleted', async () => {
    await assign(truck.id, driver.id);
    await request(app).delete(`/api/vehicles/${truck.id}`);
    const res = await assign(van.id, driver.id);
    expect(res.status).toBe(200);
  });
});