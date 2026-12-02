import supertest from 'supertest';
import jwt from 'jsonwebtoken';

// Fake value that exists only while tests run. The auth middleware reads
// JWT_SECRET from the environment, and .env is not loaded in tests.
const TEST_SECRET = 'test-only-secret-not-used-anywhere-else';
process.env.JWT_SECRET = TEST_SECRET;

const token = jwt.sign({ sub: 'test-user-id', role: 'manager' }, TEST_SECRET, {
  algorithm: 'HS256',
  expiresIn: '1h',
});

// Same use as supertest: request(app).get('/api/...'), but logged in
export default function authedRequest(app) {
  const agent = supertest(app);
  const withToken = (req) => req.set('Authorization', `Bearer ${token}`);
  return {
    get: (url) => withToken(agent.get(url)),
    post: (url) => withToken(agent.post(url)),
    put: (url) => withToken(agent.put(url)),
    patch: (url) => withToken(agent.patch(url)),
    delete: (url) => withToken(agent.delete(url)),
  };
}