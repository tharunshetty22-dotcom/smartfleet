import { z } from 'zod';

const baseFields = {
  name: z.string().trim().min(1, 'Name is required'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10 to 15 digits'),
  licenceNumber: z.string().trim().min(1, 'Licence number is required'),
  available: z.boolean().optional(),
};

// .strict() rejects any field that is not listed above
export const createDriverSchema = z.object(baseFields).strict();

// PUT requires the same fields, like the vehicle API
export const updateDriverSchema = z.object(baseFields).strict();