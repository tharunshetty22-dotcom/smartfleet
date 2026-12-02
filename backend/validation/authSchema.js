import { z } from 'zod';

// Login checks only that both fields are present. Password rules belong at account creation.
// The password is deliberately not trimmed: spaces may be part of it.
export const loginSchema = z
  .object({
    username: z.string().trim().min(1, 'Username is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();