import jwt from 'jsonwebtoken';

const authRequired = { error: 'Authentication required' };
const invalidToken = { error: 'Invalid or expired token' };

export function requireAuth(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');

  // Expected header: Authorization: Bearer <token>
  const header = req.headers.authorization;
  if (!header) return res.status(401).json(authRequired);

  const [scheme, token, ...extra] = header.split(' ');
  if (scheme !== 'Bearer' || !token || extra.length > 0) {
    return res.status(401).json(authRequired);
  }

  try {
    // Only HS256 is accepted, so a token cannot pick its own algorithm
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    // Covers a wrong signature, a tampered token and an expired one
    res.status(401).json(invalidToken);
  }
}