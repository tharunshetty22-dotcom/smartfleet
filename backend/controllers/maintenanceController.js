import mongoose from 'mongoose';
import Maintenance from '../models/Maintenance.js';
import Vehicle from '../models/Vehicle.js';
import {
  createMaintenanceSchema,
  updateMaintenanceSchema,
} from '../validation/maintenanceSchema.js';

const isValidId = (id) => mongoose.isValidObjectId(id);
const invalidId = { error: 'Invalid maintenance id' };
const notFound = { error: 'Maintenance record not found' };

function validationError(error) {
  return {
    error: 'Validation failed',
    details: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  };
}

export async function listMaintenance(req, res) {
  const { vehicle } = req.query;
  if (vehicle !== undefined && !isValidId(vehicle)) {
    return res.status(400).json({ error: 'Invalid vehicle id' });
  }
  const filter = vehicle ? { vehicle } : {};
  const records = await Maintenance.find(filter).sort({ createdAt: -1 });
  res.json(records);
}

export async function getMaintenance(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json(invalidId);
  const record = await Maintenance.findById(req.params.id);
  if (!record) return res.status(404).json(notFound);
  res.json(record);
}

export async function createMaintenance(req, res) {
  const parsed = createMaintenanceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));
  if (!(await Vehicle.exists({ _id: parsed.data.vehicle }))) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  const record = await Maintenance.create(parsed.data);
  res.status(201).json(record);
}

export async function updateMaintenance(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json(invalidId);
  const parsed = updateMaintenanceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(validationError(parsed.error));
  if (!(await Vehicle.exists({ _id: parsed.data.vehicle }))) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  const record = await Maintenance.findByIdAndUpdate(req.params.id, parsed.data, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!record) return res.status(404).json(notFound);
  res.json(record);
}

export async function deleteMaintenance(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json(invalidId);
  const record = await Maintenance.findByIdAndDelete(req.params.id);
  if (!record) return res.status(404).json(notFound);
  res.status(204).send();
}

// Runs before deleteVehicle
export async function blockIfHasHistory(req, res, next) {
  const { id } = req.params;
  if (isValidId(id) && (await Maintenance.exists({ vehicle: id }))) {
    return res.status(409).json({ error: 'Vehicle has maintenance records and cannot be deleted' });
  }
  next();
}