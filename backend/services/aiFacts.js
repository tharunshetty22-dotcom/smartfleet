// Decides which fleet facts the AI assistant may see. Only these fields
// are sent: no driver names, phone numbers or licence numbers.

export const MAX_ALERTS = 50;

const SEVERITY_ORDER = { overdue: 0, upcoming: 1 };

export function buildFleetFacts(dashboard) {
  const sorted = [...dashboard.alerts].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 2) - (SEVERITY_ORDER[b.severity] ?? 2),
  );
  const alerts = sorted.slice(0, MAX_ALERTS).map((alert) => ({
    type: alert.type,
    severity: alert.severity,
    registrationNumber: alert.registrationNumber,
    message: alert.message,
  }));

  return {
    vehicles: { ...dashboard.vehicles },
    alertCounts: { ...dashboard.alertCounts },
    alerts,
    alertsOmitted: sorted.length - alerts.length,
  };
}