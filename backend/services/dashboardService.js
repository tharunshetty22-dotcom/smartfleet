import Vehicle from '../models/Vehicle.js';
import { getAlerts } from './alertService.js';

const STATUSES = ['active', 'inactive', 'maintenance'];

// Counts vehicles by status and adds the alerts. `now` can be passed in tests.
export async function getDashboard(now = new Date()) {
  const [grouped, alerts] = await Promise.all([
    Vehicle.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    getAlerts(now),
  ]);

  const vehicles = { total: 0, active: 0, inactive: 0, maintenance: 0 };
  for (const row of grouped) {
    vehicles.total += row.count;
    if (STATUSES.includes(row._id)) vehicles[row._id] = row.count;
  }

  const alertCounts = {
    overdue: alerts.filter((a) => a.severity === 'overdue').length,
    upcoming: alerts.filter((a) => a.severity === 'upcoming').length,
  };

  return { vehicles, alertCounts, alerts };
}