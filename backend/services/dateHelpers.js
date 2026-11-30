// Dates in SmartFleet are whole days (YYYY-MM-DD), so we compare day
// strings instead of times. "Today" is decided in India time.

const INDIA_TIME_ZONE = 'Asia/Kolkata';

const indiaDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: INDIA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// The current day in India, e.g. "2026-11-30".
export function todayInIndia(now = new Date()) {
  return indiaDayFormat.format(now);
}

// Stored dates are saved as midnight UTC, so read the UTC part.
// Returns "YYYY-MM-DD", or null when there is no date.
export function dateToDay(date) {
  if (!date) return null;
  return new Date(date).toISOString().slice(0, 10);
}

// Whole days from one day string to another. Negative if `toDay` is earlier.
export function daysBetween(fromDay, toDay) {
  const [fy, fm, fd] = fromDay.split('-').map(Number);
  const [ty, tm, td] = toDay.split('-').map(Number);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / msPerDay);
}