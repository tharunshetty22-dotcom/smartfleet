import Vehicle from '../models/Vehicle.js';
import Maintenance from '../models/Maintenance.js';
import { buildAlerts } from './alertRules.js';
import { todayInIndia } from './dateHelpers.js';

// Loads the data, then lets the pure rules decide. `now` can be passed in tests.
export async function getAlerts(now = new Date()) {
  const [vehicles, maintenance] = await Promise.all([
    Vehicle.find().lean(),
    Maintenance.find({ completedAt: null }).lean(),
  ]);
  return buildAlerts({ vehicles, maintenance, today: todayInIndia(now) });
}