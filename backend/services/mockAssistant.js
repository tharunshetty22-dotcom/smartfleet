// A stand-in for the AI model. It cannot read the question: it always
// returns a plain summary of the facts, and says so in the label.

export const MOCK_LABEL = '[MOCK - not from an AI model]';

const MAX_LISTED = 5;

export function mockAnswer(facts) {
  const { vehicles, alertCounts, alerts } = facts;
  const lines = [
    `${MOCK_LABEL} Fleet summary:`,
    `${vehicles.total} vehicles: ${vehicles.active} active, ${vehicles.inactive} inactive, ${vehicles.maintenance} in maintenance.`,
  ];

  if (alertCounts.overdue + alertCounts.upcoming === 0) {
    lines.push('No alerts.');
  } else {
    lines.push(`Alerts: ${alertCounts.overdue} overdue, ${alertCounts.upcoming} upcoming.`);
    for (const alert of alerts.slice(0, MAX_LISTED)) {
      lines.push(`- ${alert.registrationNumber}: ${alert.message} (${alert.severity})`);
    }
  }

  return lines.join('\n');
}