// Build-time computation of calendar days (runs during the Astro build only).

import { panchangRange, moonDays, moonPhases } from './panchang';
import type { CalDay } from './calendarModel';

const cache = new Map<string, CalDay[]>();

export function buildCalendarDays(firstYear: number, lastYear: number): CalDay[] {
  const key = `${firstYear}-${lastYear}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const start = `${firstYear}-01-01`;
  const end = `${lastYear}-12-31`;
  const days = panchangRange(start, end);
  const moon = moonDays(days);
  const exact = Object.fromEntries(moonPhases(start, end).map((p) => [p.date, p.time]));

  // Kollam year increments on Chingam 1; on 1 January of year Y it is Y - 825.
  let kollam = firstYear - 825;
  const out = days.map((d): CalDay => {
    if (d.mlMonth === 4 && d.mlDay === 1) kollam++;
    return {
      d: d.date, m: d.mlMonth, md: d.mlDay, k: kollam, n: d.nakshatra, t: d.tithi, sr: d.sunrise,
      mo: moon[d.date] ?? null, mt: exact[d.date] ?? null,
    };
  });
  cache.set(key, out);
  return out;
}
