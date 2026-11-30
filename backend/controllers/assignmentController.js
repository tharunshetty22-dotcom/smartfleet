import mongoose from 'mongoose';
import { z } from 'zod';
import Vehicle from '../models/Vehicle.js';
import Driver from '../models/Driver.js';

const bodySchema = z.object({ driverId: z.string().nullable() }).strict();

export async function assignDriver(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid vehicle id' });
  }
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'driverId must be a driver id or null' });
  }
  const { driverId } = parsed.data;

  if (driverId !== null) {
    if (!mongoose.isValidObjectId(driverId)) {
      return res.status(400).json({ error: 'Invalid driver id' });
    }
    if (!(await Driver.exists({ _id: driverId }))) {
      return res.status(404).json({ error: 'Driver not found' });
    }
  }

  // null removes the field, so the unique index ignores this vehicle
  const update = driverId === null ? { $unset: { driver: 1 } } : { driver: driverId };

  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, update, {
      returnDocument: 'after',
    });
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Driver is already assigned to another vehicle' });
    }
    throw err;
  }
}

// Runs before deleteDriver
export async function blockIfAssigned(req, res, next) {
  const { id } = req.params;
  if (mongoose.isValidObjectId(id) && (await Vehicle.exists({ driver: id }))) {
    return res.status(409).json({ error: 'Driver is assigned to a vehicle. Unassign first.' });
  }
  next();
}