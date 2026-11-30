import { z } from 'zod';

const baseFields = {
  vehicle: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid vehicle id'),
  serviceType: z.string().trim().min(1, 'Service type is required'),
  dueDate: z.iso.date('Use the format YYYY-MM-DD').optional(),
  dueOdometerKm: z.number().min(0, 'Due odometer cannot be negative').optional(),
  completedAt: z.iso.date('Use the format YYYY-MM-DD').optional(),
  cost: z.number().min(0, 'Cost cannot be negative').optional(),
  notes: z.string().trim().max(500, 'Notes are limited to 500 characters').optional(),
};

// Unfinished work needs a due date or a due odometer reading
const hasDueInfo = (data) =>
  data.completedAt !== undefined ||
  data.dueDate !== undefined ||
  data.dueOdometerKm !== undefined;

const dueMessage = {
  message: 'Provide dueDate or dueOdometerKm for unfinished work',
  path: ['dueDate'],
};

export const createMaintenanceSchema = z
  .object(baseFields)
  .strict()
  .refine(hasDueInfo, dueMessage);

// PUT uses the same rules as create
export const updateMaintenanceSchema = createMaintenanceSchema;