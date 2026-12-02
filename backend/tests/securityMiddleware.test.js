import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import {
  securityHeaders,
  corsAllowList,
  apiLimiter,
  loginLimiter,
} from '../middleware/security.js';

const ALLOWED = 'http://allowed.example';

function makeApp() {
  const app = express();
  app.use(securityHeaders());
  app.use(corsAllowList([ALLOWED]));
  app.get('/ping', (req, res) => res.json({ ok: true }));
  return app;
}

describe('securityHeaders (helmet)', () => {
  it('removes the X-Powered-By header', async () => {
    const res = await request(makeApp()).get('/ping');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('adds security headers such as nosniff', async () => {
    const res = await request(makeApp()).get('/ping');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('corsAllowList', () => {
  it('allows a listed origin', async () => {
    const res = await request(makeApp()).get('/ping').set('Origin', ALLOWED);
    expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
  });

  it('gives an unlisted origin no CORS permission', async () => {
    const res = await request(makeApp()).get('/ping').set('Origin', 'http://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('still serves requests that send no Origin header', async () => {
    const res = await request(makeApp()).get('/ping');
    expect(res.status).toBe(200);
  });
});

describe('loginLimiter', () => {
  it('allows requests up to the limit, then answers 429', async () => {
    const app = express();
    app.post('/login', loginLimiter({ limit: 3 }), (req, res) => res.json({ ok: true }));

    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/login');
      expect(res.status).toBe(200);
    }
    const blocked = await request(app).post('/login');
    expect(blocked.status).toBe(429);
  });

  it('returns the login message as JSON when blocked', async () => {
    const app = express();
    app.post('/login', loginLimiter({ limit: 1 }), (req, res) => res.json({ ok: true }));

    await request(app).post('/login');
    const blocked = await request(app).post('/login');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toBe('Too many login attempts, please try again later');
  });
});

describe('apiLimiter', () => {
  it('answers 429 once the limit is passed', async () => {
    const app = express();
    app.get('/data', apiLimiter({ limit: 2 }), (req, res) => res.json({ ok: true }));

    expect((await request(app).get('/data')).status).toBe(200);
    expect((await request(app).get('/data')).status).toBe(200);
    expect((await request(app).get('/data')).status).toBe(429);
  });
});