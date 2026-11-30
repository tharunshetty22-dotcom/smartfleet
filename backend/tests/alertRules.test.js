import { describe, it, expect } from 'vitest';
import { buildAlerts, UPCOMING_DAYS, UPCOMING_KM } from '../services/alertRules.js';

const TODAY = '2026-11-30';

function makeVehicle(overrides = {}) {
  return {
    _id: 'v1',
    registrationNumber: 'KA01AB1234',
    status: 'active',
    odometerKm: 10000,
    ...overrides,
  };
}

function makeRecord(overrides = {}) {
  return { _id: 'm1', vehicle: 'v1', serviceType: 'Oil change', ...overrides };
}

function run(vehicle, maintenance = []) {
  return buildAlerts({ vehicles: [vehicle], maintenance, today: TODAY });
}

describe('limits', () => {
  it('uses 30 days and 500 km', () => {
    expect(UPCOMING_DAYS).toBe(30);
    expect(UPCOMING_KM).toBe(500);
  });
});

describe('insurance and emissions expiry', () => {
  it('gives no alert when there is no expiry date', () => {
    expect(run(makeVehicle())).toEqual([]);
  });

  it('is overdue the day after expiry', () => {
    const alerts = run(makeVehicle({ insuranceExpiry: new Date('2026-11-29') }));
    expect(alerts).toHaveLength(1);
    expect(alerts[0].type).toBe('insurance');
    expect(alerts[0].severity).toBe('overdue');
  });

  it('is upcoming, not overdue, when it expires today', () => {
    const alerts = run(makeVehicle({ insuranceExpiry: new Date('2026-11-30') }));
    expect(alerts[0].severity).toBe('upcoming');
    expect(alerts[0].daysRemaining).toBe(0);
  });

  it('is upcoming exactly 30 days away', () => {
    const alerts = run(makeVehicle({ emissionsExpiry: new Date('2026-12-30') }));
    expect(alerts).toHaveLength(1);
    expect(alerts[0].type).toBe('emissions');
    expect(alerts[0].severity).toBe('upcoming');
  });

  it('gives no alert 31 days away', () => {
    expect(run(makeVehicle({ emissionsExpiry: new Date('2026-12-31') }))).toEqual([]);
  });

  it('still alerts for an inactive vehicle', () => {
    const alerts = run(
      makeVehicle({ status: 'inactive', insuranceExpiry: new Date('2026-11-01') }),
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0].vehicleStatus).toBe('inactive');
  });
});

describe('maintenance by date', () => {
  it('is overdue the day after the due date', () => {
    const alerts = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-11-29') })]);
    expect(alerts[0].type).toBe('maintenance-date');
    expect(alerts[0].severity).toBe('overdue');
  });

  it('is upcoming when due today', () => {
    const alerts = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-11-30') })]);
    expect(alerts[0].severity).toBe('upcoming');
  });

  it('is upcoming 30 days away and silent at 31', () => {
    const at30 = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-12-30') })]);
    const at31 = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-12-31') })]);
    expect(at30).toHaveLength(1);
    expect(at31).toEqual([]);
  });
});

describe('maintenance by odometer', () => {
  it('is overdue when the odometer is exactly at the due reading', () => {
    const alerts = run(makeVehicle({ odometerKm: 10000 }), [
      makeRecord({ dueOdometerKm: 10000 }),
    ]);
    expect(alerts[0].type).toBe('maintenance-odometer');
    expect(alerts[0].severity).toBe('overdue');
  });

  it('is overdue when the odometer is past the due reading', () => {
    const alerts = run(makeVehicle({ odometerKm: 10100 }), [
      makeRecord({ dueOdometerKm: 10000 }),
    ]);
    expect(alerts[0].severity).toBe('overdue');
    expect(alerts[0].kmRemaining).toBe(-100);
  });

  it('is upcoming exactly 500 km away and silent at 501', () => {
    const at500 = run(makeVehicle({ odometerKm: 10000 }), [
      makeRecord({ dueOdometerKm: 10500 }),
    ]);
    const at501 = run(makeVehicle({ odometerKm: 10000 }), [
      makeRecord({ dueOdometerKm: 10501 }),
    ]);
    expect(at500[0].severity).toBe('upcoming');
    expect(at501).toEqual([]);
  });

  it('works when the due reading is 0', () => {
    const alerts = run(makeVehicle({ odometerKm: 0 }), [makeRecord({ dueOdometerKm: 0 })]);
    expect(alerts[0].severity).toBe('overdue');
  });
});

describe('maintenance rules', () => {
  it('ignores completed work', () => {
    const alerts = run(makeVehicle(), [
      makeRecord({ dueDate: new Date('2026-11-01'), completedAt: new Date('2026-11-02') }),
    ]);
    expect(alerts).toEqual([]);
  });

  it('gives two alerts when both date and odometer are due', () => {
    const alerts = run(makeVehicle({ odometerKm: 10000 }), [
      makeRecord({ dueDate: new Date('2026-11-29'), dueOdometerKm: 10000 }),
    ]);
    expect(alerts.map((a) => a.type).sort()).toEqual([
      'maintenance-date',
      'maintenance-odometer',
    ]);
  });

  it('skips a record whose vehicle is not in the list', () => {
    const alerts = run(makeVehicle(), [
      makeRecord({ vehicle: 'other', dueDate: new Date('2026-11-01') }),
    ]);
    expect(alerts).toEqual([]);
  });
});

describe('messages', () => {
  it('says "due today" and "overdue by 1 day"', () => {
    const today = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-11-30') })]);
    const late = run(makeVehicle(), [makeRecord({ dueDate: new Date('2026-11-29') })]);
    expect(today[0].message).toBe('Oil change due today');
    expect(late[0].message).toBe('Oil change overdue by 1 day');
  });
});