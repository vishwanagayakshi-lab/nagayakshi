// Shared model for the temple calendar page and its printable (PDF) version:
// per-day panchang, Kollam year, Pournami/Amavasya, events, and all interface
// text in English and Malayalam. Formatting helpers here run both at build
// time and in the browser, so they must stay free of Node-only imports.

import type { CalLocale, EventCategory, TempleEvent, Text } from './templeCalendar';

export type MoonKind = 'pournami' | 'amavasya';

export interface CalDay {
  d: string;              // YYYY-MM-DD
  m: number;              // Malayalam month (0 = Medam … 4 = Chingam … 11 = Meenam)
  md: number;             // Malayalam day of month
  k: number;              // Kollam (Malayalam era) year
  n: number;              // nakshatra at sunrise, 0–26
  t: number;              // tithi at sunrise, 1–30
  sr: string;             // sunrise HH:MM IST
  mo: MoonKind | null;    // Pournami / Amavasya day
  mt: string | null;      // exact full/new moon time HH:MM IST, if on this date
}

export const MONTHS: Record<CalLocale, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ml: ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ'],
};

export const WEEKDAYS: Record<CalLocale, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ml: ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'],
};

export const WEEKDAYS_SHORT: Record<CalLocale, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ml: ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'],
};

export const ML_MONTHS: Record<CalLocale, string[]> = {
  en: ['Medam', 'Edavam', 'Mithunam', 'Karkidakam', 'Chingam', 'Kanni', 'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam'],
  ml: ['മേടം', 'ഇടവം', 'മിഥുനം', 'കർക്കിടകം', 'ചിങ്ങം', 'കന്നി', 'തുലാം', 'വൃശ്ചികം', 'ധനു', 'മകരം', 'കുംഭം', 'മീനം'],
};

const TITHIS: Record<CalLocale, string[]> = {
  en: ['Prathama', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashti', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'],
  ml: ['പ്രഥമ', 'ദ്വിതീയ', 'തൃതീയ', 'ചതുർത്ഥി', 'പഞ്ചമി', 'ഷഷ്ഠി', 'സപ്തമി', 'അഷ്ടമി', 'നവമി', 'ദശമി', 'ഏകാദശി', 'ദ്വാദശി', 'ത്രയോദശി', 'ചതുർദ്ദശി'],
};

export const NAKSHATRA_NAMES: Record<CalLocale, string[]> = {
  en: ['Ashwathi', 'Bharani', 'Karthika', 'Rohini', 'Makayiram', 'Thiruvathira', 'Punartham', 'Pooyam', 'Ayilyam', 'Makam', 'Pooram', 'Uthram', 'Atham', 'Chithira', 'Chothi', 'Vishakham', 'Anizham', 'Thrikketta', 'Moolam', 'Pooradam', 'Uthradam', 'Thiruvonam', 'Avittam', 'Chathayam', 'Pooruruttathi', 'Uthrattathi', 'Revathi'],
  ml: ['അശ്വതി', 'ഭരണി', 'കാർത്തിക', 'രോഹിണി', 'മകയിരം', 'തിരുവാതിര', 'പുണർതം', 'പൂയം', 'ആയില്യം', 'മകം', 'പൂരം', 'ഉത്രം', 'അത്തം', 'ചിത്തിര', 'ചോതി', 'വിശാഖം', 'അനിഴം', 'തൃക്കേട്ട', 'മൂലം', 'പൂരാടം', 'ഉത്രാടം', 'തിരുവോണം', 'അവിട്ടം', 'ചതയം', 'പൂരുരുട്ടാതി', 'ഉത്രട്ടാതി', 'രേവതി'],
};

export const MOON_LABEL: Record<MoonKind, Text> = {
  pournami: { en: 'Pournami (Full Moon)', ml: 'പൗർണ്ണമി' },
  amavasya: { en: 'Amavasya (New Moon)', ml: 'അമാവാസി' },
};

export const UI = {
  en: {
    templeName: 'Sree Pulikkal Vishwanagayakshi Temple',
    templeAddress: 'Shankarodath Kovilakam, Thekkumpuram, Kavilpad, Palakkad – 678012',
    phone: 'Phone: +91 99463 73522, 0491 2552910',
    eyebrow: 'Special Pooja Days',
    title: (y: number) => `Temple Calendar ${y}`,
    subtitle: 'Monthly poojas, festivals, Pournami and Amavasya at Sree Pulikkal Vishwanagayakshi Temple, with Malayalam dates and the day’s nakshatra.',
    today: 'Today',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    viewLabel: 'Calendar view',
    month: 'Month',
    agenda: 'Agenda',
    showOnCalendar: 'Show on calendar',
    nakshatra: 'Nakshatra',
    tithi: 'Tithi',
    sunrise: 'Sunrise',
    noEvents: 'No special poojas on this day. Daily poojas and vazhipadu as usual.',
    noEventsMonth: 'No events this month for the selected filters.',
    more: (n: number) => `+${n} more`,
    events: (n: number) => `${n} event${n > 1 ? 's' : ''}`,
    downloadPdf: 'Download PDF',
    downloadEn: 'English',
    downloadMl: 'മലയാളം',
    note: 'Dates may change for unforeseen reasons — do check with the temple before planning your visit.',
    monthEvents: 'Poojas & festivals this month',
    legend: 'Legend',
    fullMoonAt: (t: string) => `Full moon day. Exact full moon at ${t} IST.`,
    newMoonAt: (t: string) => `New moon day. Exact new moon at ${t} IST.`,
    fullMoon: 'Full moon day.',
    newMoon: 'New moon day.',
    kollam: (k: number) => `Kollavarsham ${k}`,
    langSwitch: 'മലയാളത്തിൽ കാണുക',
    poojaLink: 'Pooja details & booking',
  },
  ml: {
    templeName: 'ശ്രീ പുലിക്കൽ വിശ്വനാഗയക്ഷി ക്ഷേത്രം',
    templeAddress: 'ശങ്കരോടത്ത് കോവിലകം, തെക്കുംപുറം, കാവിൽപ്പാട്, പാലക്കാട് – 678012',
    phone: 'ഫോൺ: +91 99463 73522, 0491 2552910',
    eyebrow: 'വിശേഷ പൂജാ ദിവസങ്ങൾ',
    title: (y: number) => `ക്ഷേത്ര കലണ്ടർ ${y}`,
    subtitle: 'ശ്രീ പുലിക്കൽ വിശ്വനാഗയക്ഷി ക്ഷേത്രത്തിലെ മാസപൂജകൾ, ഉത്സവങ്ങൾ, പൗർണ്ണമി, അമാവാസി — മലയാള തീയതിയും നക്ഷത്രവും സഹിതം.',
    today: 'ഇന്ന്',
    prevMonth: 'മുൻ മാസം',
    nextMonth: 'അടുത്ത മാസം',
    viewLabel: 'കലണ്ടർ കാഴ്ച',
    month: 'മാസം',
    agenda: 'പട്ടിക',
    showOnCalendar: 'കലണ്ടറിൽ കാണിക്കുക',
    nakshatra: 'നക്ഷത്രം',
    tithi: 'തിഥി',
    sunrise: 'സൂര്യോദയം',
    noEvents: 'ഈ ദിവസം വിശേഷ പൂജകളില്ല. നിത്യപൂജകളും വഴിപാടുകളും പതിവുപോലെ.',
    noEventsMonth: 'തിരഞ്ഞെടുത്ത വിഭാഗങ്ങളിൽ ഈ മാസം പരിപാടികളില്ല.',
    more: (n: number) => `+${n} കൂടി`,
    events: (n: number) => `${n} പരിപാടി`,
    downloadPdf: 'PDF ഡൗൺലോഡ്',
    downloadEn: 'English',
    downloadMl: 'മലയാളം',
    note: 'ചില സാഹചര്യങ്ങളിൽ തീയതികളിൽ മാറ്റം വരാം — സന്ദർശനത്തിന് മുൻപ് ക്ഷേത്രവുമായി ബന്ധപ്പെടാവുന്നതാണ്.',
    monthEvents: 'ഈ മാസത്തെ പൂജകളും ഉത്സവങ്ങളും',
    legend: 'സൂചിക',
    fullMoonAt: (t: string) => `പൗർണ്ണമി ദിവസം. പൂർണ്ണചന്ദ്രൻ ${t}-ന് (IST).`,
    newMoonAt: (t: string) => `അമാവാസി ദിവസം. കറുത്തവാവ് ${t}-ന് (IST).`,
    fullMoon: 'പൗർണ്ണമി ദിവസം.',
    newMoon: 'അമാവാസി ദിവസം.',
    kollam: (k: number) => `കൊല്ലവർഷം ${k}`,
    langSwitch: 'View in English',
    poojaLink: 'പൂജാ വിവരങ്ങളും ബുക്കിംഗും',
  },
};

export function tithiName(t: number, locale: CalLocale): string {
  if (t === 15) return locale === 'ml' ? 'പൗർണ്ണമി' : 'Pournami';
  if (t === 30) return locale === 'ml' ? 'അമാവാസി' : 'Amavasya';
  const shukla = t < 15;
  const name = TITHIS[locale][shukla ? t - 1 : t - 16];
  if (locale === 'ml') return `${shukla ? 'ശുക്ലപക്ഷ' : 'കൃഷ്ണപക്ഷ'} ${name}`;
  return `${shukla ? 'Shukla' : 'Krishna'} ${name}`;
}

/** Short Malayalam date, e.g. "Dhanu 23" / "ധനു 23". */
export function mlDate(day: CalDay, locale: CalLocale): string {
  return `${ML_MONTHS[locale][day.m]} ${day.md}`;
}

/** English ordinal: 1st, 2nd, 3rd, 4th, 11th, 21st… */
export function ordinal(n: number): string {
  const v = n % 100;
  const suf = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suf}`;
}

/** Long Malayalam date with Kollam year, e.g. "Malayalam date: 17th Dhanu, Kollavarsham 1202". */
export function mlDateLong(day: CalDay, locale: CalLocale): string {
  return locale === 'ml'
    ? `${UI.ml.kollam(day.k)} ${ML_MONTHS.ml[day.m]} ${day.md}`
    : `Malayalam date: ${ordinal(day.md)} ${ML_MONTHS.en[day.m]}, ${UI.en.kollam(day.k)}`;
}

/** Event shown for a Pournami / Amavasya day, in the same shape as temple events. */
export function moonEvent(day: CalDay): TempleEvent | null {
  if (!day.mo) return null;
  const full = day.mo === 'pournami';
  const details: Text = day.mt
    ? { en: full ? UI.en.fullMoonAt(day.mt) : UI.en.newMoonAt(day.mt), ml: full ? UI.ml.fullMoonAt(day.mt) : UI.ml.newMoonAt(day.mt) }
    : { en: full ? UI.en.fullMoon : UI.en.newMoon, ml: full ? UI.ml.fullMoon : UI.ml.newMoon };
  return {
    date: day.d,
    title: full ? { en: 'Pournami', ml: 'പൗർണ്ണമി' } : { en: 'Amavasya', ml: 'അമാവാസി' },
    details,
    category: day.mo as unknown as EventCategory,
  };
}

/** Malayalam month span for a Gregorian month, e.g. "Dhanu – Makaram 1202". */
export function mlMonthSpan(first: CalDay, last: CalDay, locale: CalLocale): string {
  const names = ML_MONTHS[locale];
  const year = (k: number) => (locale === 'ml' ? `(കൊ.വ. ${k})` : `${k}`);
  if (first.m === last.m) return `${names[first.m]} ${year(first.k)}`;
  if (first.k === last.k) return `${names[first.m]} – ${names[last.m]} ${year(last.k)}`;
  return `${names[first.m]} ${year(first.k)} – ${names[last.m]} ${year(last.k)}`;
}

export const pdfPath = (year: number, locale: CalLocale) => `/downloads/nagayakshi-temple-calendar-${year}-${locale}.pdf`;
