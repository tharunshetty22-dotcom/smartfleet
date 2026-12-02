import { describe, it, expect } from 'vitest';
import { mockAnswer, MOCK_LABEL } from '../services/mockAssistant.js';

const vehicles = { total: 3, active: 2, inactive: 1, maintenance: 0 };

function makeAlert(overrides = {}) {
  return {
    type: 'insurance',
    severity: 'overdue',
    registrationNumber: 'KA01AB1234',
    message: 'Insurance overdue by 1 day',
    ...overrides,
  };
}

describe('mockAnswer', () => {
  it('starts with the mock label', () => {
    const answer = mockAnswer({ vehicles, alertCounts: { overdue: 0, upcoming: 0 }, alerts: [] });
    expect(answer.startsWith(MOCK_LABEL)).toBe(true);
  });

  it('reports the vehicle counts', () => {
    const answer = mockAnswer({ vehicles, alertCounts: { overdue: 0, upcoming: 0 }, alerts: [] });
    expect(answer).toContain('3 vehicles: 2 active, 1 inactive, 0 in maintenance.');
  });

  it('says there are no alerts when there are none', () => {
    const answer = mockAnswer({ vehicles, alertCounts: { overdue: 0, upcoming: 0 }, alerts: [] });
    expect(answer).toContain('No alerts.');
  });

  it('reports the alert counts and lists each alert', () => {
    const answer = mockAnswer({
      vehicles,
      alertCounts: { overdue: 1, upcoming: 1 },
      alerts: [
        makeAlert(),
        makeAlert({
          severity: 'upcoming',
          registrationNumber: 'KA02CD5678',
          message: 'Oil change due in 5 days',
        }),
      ],
    });
    expect(answer).toContain('Alerts: 1 overdue, 1 upcoming.');
    expect(answer).toContain('- KA01AB1234: Insurance overdue by 1 day (overdue)');
    expect(answer).toContain('- KA02CD5678: Oil change due in 5 days (upcoming)');
  });

  it('lists at most five alerts', () => {
    const alerts = Array.from({ length: 7 }, (_, i) => makeAlert({ registrationNumber: `V${i}` }));
    const answer = mockAnswer({ vehicles, alertCounts: { overdue: 7, upcoming: 0 }, alerts });
    const listed = answer.split('\n').filter((line) => line.startsWith('- '));
    expect(listed).toHaveLength(5);
  });
});