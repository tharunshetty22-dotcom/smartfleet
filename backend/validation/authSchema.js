import { z } from 'zod';

// Login checks only that both fields are present. Password rules belong at account creation.
// The password is deliberately not trimmed: spaces may be part of it.
export const loginSchema = z
  .object({
    username: z.string().trim().min(1, 'Username is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();
export const createManagerSchema = z
  .object({
    username: z.string().trim().min(3, 'Username must be at least 3 characters').max(50, 'Username is too long'),
    password: z.string().min(12, 'Password must be at least 12 characters').max(72, 'Password must be at most 72 characters'),
    role: z.enum(['admin', 'manager']).optional(),
  })
  .strict();

