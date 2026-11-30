import { dateToDay, daysBetween } from './dateHelpers.js';

// Change the alert limits here only.
export const UPCOMING_DAYS = 30;
export const UPCOMING_KM = 500;

function vehicleInfo(vehicle) {
  return {
    vehicleId: String(vehicle._id),
    registrationNumber: vehicle.registrationNumber,
    vehicleStatus: vehicle.status,
  };
}

// Date rule: before today = overdue; today up to 30 days away = upcoming.
function dateSeverity(day, today) {
  const days = daysBetween(today, day);
  if (days < 0) return { severity: 'overdue', days };
  if (days <= UPCOMING_DAYS) return { severity: 'upcoming', days };
  return null;
}

function dateMessage(label, severity, days) {
  if (severity === 'overdue') {
    const late = Math.abs(days);
    return `${label} overdue by ${late} day${late === 1 ? '' : 's'}`;
  }
  if (days === 0) return `${label} due today`;
  return `${label} due in ${days} day${days === 1 ? '' : 's'}`;
}

function expiryAlert(vehicle, field, type, label, today) {
  const day = dateToDay(vehicle[field]);
  if (!day) return null;
  const result = dateSeverity(day, today);
  if (!result) return null;
  return {
    type,
    severity: result.severity,
    ...vehicleInfo(vehicle),
    date: day,
    daysRemaining: result.days,
    message: dateMessage(label, result.severity, result.days),
  };
}

function maintenanceAlerts(record, vehicle, today) {
  const alerts = [];
  const day = dateToDay(record.dueDate);
  if (day) {
    const result = dateSeverity(day, today);
    if (result) {
      alerts.push({
        type: 'maintenance-date',
        severity: result.severity,
        ...vehicleInfo(vehicle),
        maintenanceId: String(record._id),
        serviceType: record.serviceType,
        date: day,
        daysRemaining: result.days,
        message: dateMessage(record.serviceType, result.severity, result.days),
      });
    }
  }
  if (typeof record.dueOdometerKm === 'number') {
    const kmRemaining = record.dueOdometerKm - vehicle.odometerKm;
    let severity = null;
    if (kmRemaining <= 0) severity = 'overdue';
    else if (kmRemaining <= UPCOMING_KM) severity = 'upcoming';
    if (severity) {
      alerts.push({
        type: 'maintenance-odometer',
        severity,
        ...vehicleInfo(vehicle),
        maintenanceId: String(record._id),
        serviceType: record.serviceType,
        dueOdometerKm: record.dueOdometerKm,
        kmRemaining,
        message:
          severity === 'overdue'
            ? `${record.serviceType} overdue by ${Math.abs(kmRemaining)} km`
            : `${record.serviceType} due in ${kmRemaining} km`,
      });
    }
  }
  return alerts;
}

// Pure function: plain data in, list of alerts out. `today` is "YYYY-MM-DD".
export function buildAlerts({ vehicles, maintenance, today }) {
  const alerts = [];
  const vehiclesById = new Map(vehicles.map((v) => [String(v._id), v]));

  for (const vehicle of vehicles) {
    const insurance = expiryAlert(vehicle, 'insuranceExpiry', 'insurance', 'Insurance', today);
    const emissions = expiryAlert(vehicle, 'emissionsExpiry', 'emissions', 'Emissions certificate', today);
    if (insurance) alerts.push(insurance);
    if (emissions) alerts.push(emissions);
  }

  for (const record of maintenance) {
    if (record.completedAt) continue;
    const vehicle = vehiclesById.get(String(record.vehicle));
    if (!vehicle) continue;
    alerts.push(...maintenanceAlerts(record, vehicle, today));
  }

  return alerts;
}
