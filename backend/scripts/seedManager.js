import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const BCRYPT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 12;

async function seedManager() {
  const username = process.env.SEED_MANAGER_USERNAME;
  const password = process.env.SEED_MANAGER_PASSWORD;

  if (!username || !password) {
    throw new Error('SEED_MANAGER_USERNAME and SEED_MANAGER_PASSWORD must be set in .env');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_MANAGER_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  await connectDB(process.env.MONGODB_URI);

  // Refuse to run twice: only the very first account may be seeded
  const existingCount = await User.countDocuments();
  if (existingCount > 0) {
    console.log('A user already exists. Nothing was created.');
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await User.create({ username, passwordHash, role: 'manager' });
  console.log('Manager account created.');
}

seedManager()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());