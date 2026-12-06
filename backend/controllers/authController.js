import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { loginSchema, createManagerSchema } from '../validation/authSchema.js';

const BCRYPT_ROUNDS = 12;
const TOKEN_LIFETIME = '1h';

// One message for both "no such user" and "wrong password"
const invalidLogin = { error: 'Invalid username or password' };

// Compared against when the username does not exist, so an unknown user
// takes about as long to answer as a wrong password
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function validationError(error) {
  return {
    error: 'Validation failed',
    details: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  };
}

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));

  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');

  const { username, password } = parsed.data;
  const user = await User.findOne({ username: username.toLowerCase() });
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !passwordOk) return res.status(401).json(invalidLogin);

  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, secret, {
    algorithm: 'HS256',
    expiresIn: TOKEN_LIFETIME,
  });

  // user.toJSON() strips passwordHash, so the hash is never sent
  res.json({ token, user });
}

export async function createManager(req, res) {
  const parsed = createManagerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));

  const { username, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const user = await User.create({ username, passwordHash, role: parsed.data.role ?? 'manager' });
    return res.status(201).json({ user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Username already exists' });
    throw error;
  }
}

