import { z } from 'zod';

const statusValues = ['active', 'inactive', 'maintenance'];

const baseFields = {
  registrationNumber: z.string().trim().min(1, 'Registration number is required'),
  type: z.string().trim().min(1, 'Type is required'),
  status: z.enum(statusValues).optional(),
  odometerKm: z.number().min(0, 'Odometer cannot be negative').optional(),
  insuranceExpiry: z.coerce.date().optional(),
  emissionsExpiry: z.coerce.date().optional(),
};

// POST: registrationNumber and type are required
export const createVehicleSchema = z.object(baseFields).strict();

// PUT: same fields, but I am keeping it simple and requiring the same two
export const updateVehicleSchema = z.object(baseFields).strict();