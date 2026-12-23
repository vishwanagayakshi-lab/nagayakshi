// Panchang calculations for the temple calendar, computed for the temple's
// location (Kavilpad, Palakkad). Follows the Kerala convention: the nakshatra
// and tithi of a civil day are the ones prevailing at local sunrise, and a
// Malayalam month begins on the day of the solar transit (sankranti) if it
// happens before the end of the first 3/5 of daylight, otherwise the next day.
//
// Sidereal positions use the Lahiri (Chitrapaksha) ayanamsa.

import * as A from 'astronomy-engine';

export const TEMPLE_LAT = 10.7867;
export const TEMPLE_LON = 76.6548;
const IST_OFFSET_MS = 5.5 * 3600 * 1000;

const observer = new A.Observer(TEMPLE_LAT, TEMPLE_LON, 80);

export const NAKSHATRA_KEYS = [
  'ashwini', 'bharani', 'krittika', 'rohini', 'mrigashira', 'ardra', 'punarvasu',
  'pushya', 'ashlesha', 'magha', 'purva_phalguni', 'uttara_phalguni', 'hasta',
  'chitra', 'swati', 'vishakha', 'anuradha', 'jyeshtha', 'mula', 'purva_ashadha',
  'uttara_ashadha', 'shravana', 'dhanishtha', 'shatabhisha', 'purva_bhadrapada',
  'uttara_bhadrapada', 'revati',
] as const;

// Malayalam months, indexed by the sidereal sign the Sun is in (0 = Mesha).
export const MALAYALAM_MONTHS = [
  'Medam', 'Edavam', 'Mithunam', 'Karkidakam', 'Chingam', 'Kanni',
  'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam',
];
export const MALAYALAM_MONTHS_ML = [
  'മേടം', 'ഇടവം', 'മിഥുനം', 'കർക്കിടകം', 'ചിങ്ങം', 'കന്നി',
  'തുലാം', 'വൃശ്ചികം', 'ധനു', 'മകരം', 'കുംഭം', 'മീനം',
];

/** Lahiri ayanamsa in degrees (good to well under an arc-minute for 1900–2100). */
function ayanamsa(date: Date): number {
  const years = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.2425 * 86400000);
  return 23.85306 + (50.2788 / 3600) * years;
}

const norm = (x: number) => ((x % 360) + 360) % 360;

export function moonSidereal(date: Date): number {
  return norm(A.EclipticGeoMoon(date).lon - ayanamsa(date));
}

export function sunSidereal(date: Date): number {
  return norm(A.SunPosition(date).elon - ayanamsa(date));
}

/** Tithi 1–30 (15 = Pournami, 30 = Amavasya). */
export function tithiAt(date: Date): number {
  return Math.floor(A.MoonPhase(date) / 12) + 1;
}

/** Nakshatra index 0–26. */
export function nakshatraAt(date: Date): number {
  return Math.floor(moonSidereal(date) / (360 / 27));
}

/** Local sunrise (as a UTC Date) for the IST civil date y-m-d. */
export function sunrise(y: number, m: number, d: number): Date {
  // Start searching from local midnight IST.
  const start = new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
  return A.SearchRiseSet(A.Body.Sun, observer, +1, start, 1)!.date;
}

export function sunset(y: number, m: number, d: number): Date {
  const start = new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
  return A.SearchRiseSet(A.Body.Sun, observer, -1, start, 1)!.date;
}

export interface DayPanchang {
  date: string;            // YYYY-MM-DD (IST civil date)
  sunrise: string;         // HH:MM IST
  nakshatra: number;       // at sunrise, 0–26
  tithi: number;           // at sunrise, 1–30
  mlMonth: number;         // 0–11 (index into MALAYALAM_MONTHS)
  mlDay: number;           // 1–32
}

const pad = (n: number) => String(n).padStart(2, '0');

export function istTime(date: Date): string {
  const t = new Date(date.getTime() + IST_OFFSET_MS);
  return `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
}

/** If a Malayalam month begins on this IST civil day, its sign index; else null. */
function monthStartsOn(y: number, m: number, d: number): number | null {
  const rise = sunrise(y, m, d);
  const set = sunset(y, m, d);
  const cutoff = new Date(rise.getTime() + 0.6 * (set.getTime() - rise.getTime()));

  const signRise = Math.floor(sunSidereal(rise) / 30);
  const signCut = Math.floor(sunSidereal(cutoff) / 30);
  // Transit between sunrise and the 3/5-daylight cutoff → month starts today.
  if (signCut !== signRise) return signCut;
  // Transit between yesterday's cutoff and today's sunrise → also starts today.
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  const py = prev.getUTCFullYear(), pm = prev.getUTCMonth() + 1, pd = prev.getUTCDate();
  const pRise = sunrise(py, pm, pd);
  const pSet = sunset(py, pm, pd);
  const pCut = new Date(pRise.getTime() + 0.6 * (pSet.getTime() - pRise.getTime()));
  if (Math.floor(sunSidereal(pCut) / 30) !== signRise) return signRise;
  return null;
}

/** Panchang for every IST civil day from start to end inclusive (YYYY-MM-DD). */
export function panchangRange(start: string, end: string): DayPanchang[] {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const endMs = Date.UTC(ey, em - 1, ed);

  // Find the current Malayalam month and its first day by walking back.
  let cur = Date.UTC(sy, sm - 1, sd);
  let back = cur;
  let mlMonth = -1;
  let mlDay = 0;
  for (let i = 0; i < 35; i++) {
    const b = new Date(back);
    const s = monthStartsOn(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate());
    if (s !== null) { mlMonth = s; mlDay = Math.round((cur - back) / 86400000) + 1; break; }
    back -= 86400000;
  }

  const out: DayPanchang[] = [];
  for (; cur <= endMs; cur += 86400000) {
    const c = new Date(cur);
    const y = c.getUTCFullYear(), m = c.getUTCMonth() + 1, d = c.getUTCDate();
    if (out.length > 0) {
      const s = monthStartsOn(y, m, d);
      if (s !== null) { mlMonth = s; mlDay = 1; } else mlDay++;
    }
    const rise = sunrise(y, m, d);
    out.push({
      date: `${y}-${pad(m)}-${pad(d)}`,
      sunrise: istTime(rise),
      nakshatra: nakshatraAt(rise),
      tithi: tithiAt(rise),
      mlMonth,
      mlDay,
    });
  }
  return out;
}

/** Exact full and new moon moments (IST date + time) within a range. */
export function moonPhases(start: string, end: string): { date: string; time: string; kind: 'pournami' | 'amavasya' }[] {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  let t = new Date(Date.UTC(sy, sm - 1, sd) - IST_OFFSET_MS);
  const stop = new Date(Date.UTC(ey, em - 1, ed + 1) - IST_OFFSET_MS);
  const out: { date: string; time: string; kind: 'pournami' | 'amavasya' }[] = [];
  let mq = A.SearchMoonQuarter(t);
  while (mq.time.date < stop) {
    if (mq.quarter === 0 || mq.quarter === 2) {
      const ist = new Date(mq.time.date.getTime() + IST_OFFSET_MS);
      out.push({
        date: `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`,
        time: istTime(mq.time.date),
        kind: mq.quarter === 2 ? 'pournami' : 'amavasya',
      });
    }
    mq = A.NextMoonQuarter(mq);
  }
  return out;
}

/**
 * Pournami / Amavasya days: the day whose sunrise falls in tithi 15 / 30. If a
 * tithi touches no sunrise (kshaya), the day on which it begins is used. If
 * it spans two sunrises, the day of the exact full / new moon is kept.
 */
export function moonDays(days: DayPanchang[]): Record<string, 'pournami' | 'amavasya'> {
  const out: Record<string, 'pournami' | 'amavasya'> = {};
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const next = days[i + 1];
    for (const [t, kind] of [[15, 'pournami'], [30, 'amavasya']] as const) {
      if (d.tithi === t) out[d.date] = kind;
      // Skipped tithi: sunrise before it is t-1, sunrise after it is t+1.
      else if (next && d.tithi === t - 1 && next.tithi === (t % 30) + 1) out[d.date] = kind;
    }
  }
  if (days.length === 0) return out;
  const exact = new Set(moonPhases(days[0].date, days[days.length - 1].date).map((p) => p.date));
  const dates = Object.keys(out).sort();
  for (let i = 1; i < dates.length; i++) {
    const a = dates[i - 1], b = dates[i];
    const consecutive = Date.parse(b) - Date.parse(a) === 86400000;
    if (consecutive && out[a] === out[b]) delete out[exact.has(b) ? a : b];
  }
  return out;
}
