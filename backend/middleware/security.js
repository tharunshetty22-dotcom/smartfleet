import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

// Only these browser origins may call the API. Extended in the AWS phase.
export const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173'];

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Adds security headers and removes the X-Powered-By header
export function securityHeaders() {
  return helmet();
}

// Origins not on the list get no CORS headers, so browsers block them
export function corsAllowList(origins = DEFAULT_ALLOWED_ORIGINS) {
  return cors({ origin: origins });
}

function makeLimiter({ windowMs, limit, message, skip }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
    skip,
  });
}

// General limit for the whole API
export function apiLimiter(options = {}) {
  return makeLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 300,
    message: 'Too many requests, please try again later',
    ...options,
  });
}

// Much stricter limit for login, so password guessing is slow
export function loginLimiter(options = {}) {
  return makeLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 10,
    message: 'Too many login attempts, please try again later',
    ...options,
  });
}