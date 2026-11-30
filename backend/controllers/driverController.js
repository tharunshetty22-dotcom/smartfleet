import mongoose from 'mongoose';
import Driver from '../models/Driver.js';
import { createDriverSchema, updateDriverSchema } from '../validation/driverSchema.js';

const invalidId = { error: 'Invalid driver id' };
const notFound = { error: 'Driver not found' };
const duplicate = { error: 'Licence number already exists' };

function validationError(error) {
  return {
    error: 'Validation failed',
    details: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  };
}

export async function listDrivers(req, res) {
  const drivers = await Driver.find().sort({ createdAt: -1 });
  res.json(drivers);
}

export async function getDriver(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json(invalidId);
  const driver = await Driver.findById(req.params.id);
  if (!driver) return res.status(404).json(notFound);
  res.json(driver);
}

export async function createDriver(req, res) {
  const parsed = createDriverSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));
  try {
    const driver = await Driver.create(parsed.data);
    res.status(201).json(driver);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json(duplicate);
    throw err;
  }
}

export async function updateDriver(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json(invalidId);
  const parsed = updateDriverSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));
  try {
    const driver = await Driver.findByIdAndUpdate(req.params.id, parsed.data, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!driver) return res.status(404).json(notFound);
    res.json(driver);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json(duplicate);
    throw err;
  }
}

export async function deleteDriver(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json(invalidId);
  const driver = await Driver.findByIdAndDelete(req.params.id);
  if (!driver) return res.status(404).json(notFound);
  res.status(204).send();
}