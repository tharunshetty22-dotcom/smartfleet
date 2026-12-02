import { describe, it, expect } from 'vitest';
import { buildFleetFacts, MAX_ALERTS } from '../services/aiFacts.js';

const vehicles = { total: 3, active: 2, inactive: 1, maintenance: 0 };
const alertCounts = { overdue: 1, upcoming: 1 };

function makeAlert(overrides = {}) {
  return {
    type: 'insurance',
    severity: 'overdue',
    registrationNumber: 'KA01AB1234',
    message: 'Insurance overdue by 1 day',
    ...overrides,
  };
}

describe('buildFleetFacts', () => {
  it('keeps the counts and the four allowed alert fields', () => {
    const facts = buildFleetFacts({ vehicles, alertCounts, alerts: [makeAlert()] });
    expect(facts.vehicles).toEqual(vehicles);
    expect(facts.alertCounts).toEqual(alertCounts);
    expect(facts.alerts).toEqual([makeAlert()]);
    expect(facts.alertsOmitted).toBe(0);
  });

  it('drops every other field, including ids and driver details', () => {
    const risky = makeAlert({
      vehicleId: 'abc123',
      maintenanceId: 'm1',
      driverPhone: '9876543210',
      licenceNumber: 'DL-TEST-1',
    });
    const facts = buildFleetFacts({ vehicles, alertCounts, alerts: [risky] });
    expect(Object.keys(facts.alerts[0]).sort()).toEqual([
      'message',
      'registrationNumber',
      'severity',
      'type',
    ]);
    expect(JSON.stringify(facts)).not.toContain('9876543210');
    expect(JSON.stringify(facts)).not.toContain('DL-TEST-1');
  });

  it('lists overdue alerts before upcoming ones', () => {
    const alerts = [
      makeAlert({ severity: 'upcoming', registrationNumber: 'UP1' }),
      makeAlert({ severity: 'overdue', registrationNumber: 'OD1' }),
    ];
    const facts = buildFleetFacts({ vehicles, alertCounts, alerts });
    expect(facts.alerts.map((a) => a.registrationNumber)).toEqual(['OD1', 'UP1']);
  });

  it('limits the list and reports how many were left out', () => {
    const alerts = Array.from({ length: MAX_ALERTS + 5 }, (_, i) =>
      makeAlert({ registrationNumber: `V${i}` }),
    );
    const facts = buildFleetFacts({ vehicles, alertCounts, alerts });
    expect(facts.alerts).toHaveLength(MAX_ALERTS);
    expect(facts.alertsOmitted).toBe(5);
  });
});