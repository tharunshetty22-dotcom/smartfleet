import mongoose from 'mongoose';
import Vehicle from '../models/Vehicle.js';
import { createVehicleSchema, updateVehicleSchema } from '../validation/vehicleSchema.js';

function formatZodErrors(error) {
  return error.issues.map((i) => ({
    field: i.path.join('.'),
    message: i.message,
  }));
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

export async function listVehicles(req, res) {
  const vehicles = await Vehicle.find().sort({ createdAt: -1 });
  res.json(vehicles);
}

export async function getVehicle(req, res) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid vehicle id' });
  }
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  res.json(vehicle);
}

export async function createVehicle(req, res) {
  const parsed = createVehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', details: formatZodErrors(parsed.error) });
  }
  try {
    const vehicle = await Vehicle.create(parsed.data);
    res.status(201).json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Registration number already exists' });
    }
    throw err;
  }
}

export async function updateVehicle(req, res) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid vehicle id' });
  }
  const parsed = updateVehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', details: formatZodErrors(parsed.error) });
  }
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, parsed.data, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Registration number already exists' });
    }
    throw err;
  }
}

export async function deleteVehicle(req, res) {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid vehicle id' });
  }
  const vehicle = await Vehicle.findByIdAndDelete(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  res.status(204).send();
}