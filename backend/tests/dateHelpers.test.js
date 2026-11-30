import { describe, it, expect } from 'vitest';
import { todayInIndia, dateToDay, daysBetween } from '../services/dateHelpers.js';

describe('todayInIndia', () => {
  it('is still the same day one second before India midnight', () => {
    expect(todayInIndia(new Date('2026-11-30T18:29:59Z'))).toBe('2026-11-30');
  });

  it('moves to the next day at India midnight', () => {
    expect(todayInIndia(new Date('2026-11-30T18:30:00Z'))).toBe('2026-12-01');
  });
});

describe('dateToDay', () => {
  it('reads the stored day', () => {
    expect(dateToDay(new Date('2026-12-30'))).toBe('2026-12-30');
  });

  it('returns null when there is no date', () => {
    expect(dateToDay(undefined)).toBeNull();
  });
});

describe('daysBetween', () => {
  it('is 0 for the same day', () => {
    expect(daysBetween('2026-11-30', '2026-11-30')).toBe(0);
  });

  it('counts across a month end', () => {
    expect(daysBetween('2026-11-30', '2026-12-30')).toBe(30);
  });

  it('is negative when the second day is earlier', () => {
    expect(daysBetween('2026-11-30', '2026-11-29')).toBe(-1);
  });
});