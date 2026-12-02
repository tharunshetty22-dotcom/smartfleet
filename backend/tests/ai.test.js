import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';
import authedRequest from './helpers/authedRequest.js';
import { MOCK_LABEL } from '../services/mockAssistant.js';

let mongo;

beforeAll(async () => {
  delete process.env.AI_PROVIDER; // tests always use the mock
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

const ask = (body) => authedRequest(app).post('/api/ai/ask').send(body);

describe('POST /api/ai/ask', () => {
  it('rejects a request with no token', async () => {
    const res = await request(app).post('/api/ai/ask').send({ question: 'Hello' });
    expect(res.status).toBe(401);
  });

  it('rejects an empty question', async () => {
    const res = await ask({ question: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('rejects a missing question', async () => {
    const res = await ask({});
    expect(res.status).toBe(400);
  });

  it('rejects a question that is too long', async () => {
    const res = await ask({ question: 'x'.repeat(501) });
    expect(res.status).toBe(400);
  });

  it('returns the labelled mock summary built from the real data', async () => {
    await Vehicle.create({ registrationNumber: 'A1', type: 'truck' });
    await Vehicle.create({
      registrationNumber: 'I1',
      type: 'van',
      status: 'inactive',
      insuranceExpiry: '2020-01-01',
    });
    const res = await ask({ question: 'What needs attention?' });
    expect(res.status).toBe(200);
    expect(res.body.source).toBe('mock');
    expect(res.body.answer.startsWith(MOCK_LABEL)).toBe(true);
    expect(res.body.answer).toContain('2 vehicles: 1 active, 1 inactive, 0 in maintenance.');
    expect(res.body.answer).toContain('- I1: Insurance overdue by');
  });
});