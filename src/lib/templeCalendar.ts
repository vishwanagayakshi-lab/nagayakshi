// Temple calendar events. Dates come from the temple's published
// "Special Pooja Days" calendar for each year — the temple's list is the source
// of truth (some months are deliberately skipped for festivals). Pournami and
// Amavasya markers are computed separately in panchang.ts.
//
// Every event carries English and Malayalam text.

export type EventCategory =
  | 'festival'      // major festivals
  | 'special'       // other special poojas
  | 'ayilyam'       // monthly Ayilyam pooja
  | 'pooyam'        // monthly Pooyam pooja (day before Ayilyam)
  | 'sarvaishwarya' // Sarvaishwarya Karyasiddhi Pooja (Amavasya)
  | 'sankrama';     // Malayalam month 1 — Sankrama Pooja

export type CalLocale = 'en' | 'ml';
export type Text = Record<CalLocale, string>;

export interface TempleEvent {
  date: string;          // YYYY-MM-DD
  title: Text;
  details?: Text;
  category: EventCategory;
  /** Pooja pages (slug under /poojas/) that list this date as an upcoming date. */
  pages?: string[];
}

export const CATEGORY_ORDER: EventCategory[] = ['festival', 'special', 'ayilyam', 'pooyam', 'sarvaishwarya', 'sankrama'];

export const CATEGORY_INFO: Record<EventCategory, { label: Text; description: Text }> = {
  festival: {
    label: { en: 'Festivals', ml: 'ഉത്സവങ്ങൾ' },
    description: { en: 'Major temple festivals', ml: 'പ്രധാന ക്ഷേത്രോത്സവങ്ങൾ' },
  },
  special: {
    label: { en: 'Special Poojas', ml: 'വിശേഷ പൂജകൾ' },
    description: { en: 'Annual special poojas and observances', ml: 'വാർഷിക വിശേഷ പൂജകളും ആചരണങ്ങളും' },
  },
  ayilyam: {
    label: { en: 'Ayilyam Pooja', ml: 'ആയില്യം പൂജ' },
    description: {
      en: 'Ayilyam Pooja, Payasabali, Saparivara Noorum Paalum, Sarppa Saayoojya Pooja',
      ml: 'ആയില്യം പൂജ, പായസബലി, സപരിവാര നൂറും പാലും, സർപ്പസായൂജ്യ പൂജ',
    },
  },
  pooyam: {
    label: { en: 'Pooyam Pooja', ml: 'പൂയം പൂജ' },
    description: { en: 'Monthly Pooyam Pooja, on the eve of Ayilyam', ml: 'ആയില്യത്തിന്റെ തലേന്നാൾ നടക്കുന്ന മാസ പൂയം പൂജ' },
  },
  sarvaishwarya: {
    label: { en: 'Sarvaishwarya Karyasiddhi', ml: 'സർവൈശ്വര്യ കാര്യസിദ്ധി' },
    description: {
      en: 'Sarvaishwarya Karyasiddhi Pooja and Coconut Breaking for Vettekkaran (Amavasya)',
      ml: 'സർവൈശ്വര്യ കാര്യസിദ്ധി പൂജയും വേട്ടേക്കരന് നാളികേരം ഉടയ്ക്കലും (അമാവാസി)',
    },
  },
  sankrama: {
    label: { en: 'Sankrama Pooja', ml: 'സംക്രമ പൂജ' },
    description: {
      en: 'Monthly Sankrama Pooja and Darshan of Ambotti Thampuran (Malayalam month 1)',
      ml: 'മാസ സംക്രമ പൂജയും അമ്പോറ്റി തമ്പുരാന്റെ ദർശനവും (മലയാള മാസം 1)',
    },
  },
};

const monthly = (category: EventCategory, dates: string[], pages?: string[]): TempleEvent[] =>
  dates.map((date) => ({ date, category, title: CATEGORY_INFO[category].label, details: CATEGORY_INFO[category].description, ...(pages ? { pages } : {}) }));

const t = (en: string, ml: string): Text => ({ en, ml });

const ev = (date: string, category: EventCategory, title: Text, details?: Text, pages?: string[]): TempleEvent => ({
  date, category, title, ...(details ? { details } : {}), ...(pages ? { pages } : {}),
});

const EVENTS_2027: TempleEvent[] = [
  ...monthly('pooyam', [
    '2027-01-22', '2027-02-19', '2027-03-18', '2027-06-08', '2027-07-05',
    '2027-08-29', '2027-09-26', '2027-11-19', '2027-12-16',
  ]),
  ...monthly('ayilyam', [
    '2027-01-23', '2027-02-20', '2027-03-19', '2027-04-16', '2027-06-09',
    '2027-07-06', '2027-08-03', '2027-08-30', '2027-11-20', '2027-12-17',
  ], ['ayilyam', 'noorum-paalum']),
  ...monthly('sarvaishwarya', [
    '2027-01-07', '2027-02-06', '2027-03-08', '2027-05-06', '2027-06-04',
    '2027-07-04', '2027-09-30', '2027-11-28', '2027-12-27',
  ], ['sarva-karya-siddhi-puja']),
  // Malayalam month 1. Medam 1 (April 15) is Vishu and is listed under special poojas.
  ...([
    ['2027-01-15', 'Makaram 1', 'മകരം 1'], ['2027-02-13', 'Kumbham 1', 'കുംഭം 1'],
    ['2027-03-15', 'Meenam 1', 'മീനം 1'], ['2027-05-15', 'Edavam 1', 'ഇടവം 1'],
    ['2027-06-16', 'Mithunam 1', 'മിഥുനം 1'], ['2027-07-17', 'Karkidakam 1', 'കർക്കിടകം 1'],
    ['2027-08-18', 'Chingam 1', 'ചിങ്ങം 1'], ['2027-09-18', 'Kanni 1', 'കന്നി 1'],
    ['2027-10-18', 'Thulam 1', 'തുലാം 1'], ['2027-11-17', 'Vrischikam 1', 'വൃശ്ചികം 1'],
    ['2027-12-17', 'Dhanu 1', 'ധനു 1'],
  ] as const).map(([date, en, ml]) =>
    ev(date, 'sankrama', t(`Sankrama Pooja · ${en}`, `സംക്രമ പൂജ · ${ml}`), CATEGORY_INFO.sankrama.description)),

  // Special homams
  ev('2027-01-17', 'special', t('Kala Sarpa Shanti Homam & Sarpa Samskaram', 'കാലസർപ്പ ശാന്തി ഹോമവും സർപ്പ സംസ്കാരവും'), undefined, ['kala-sarpa-shanti-homam']),
  ev('2027-04-06', 'special', t('Maha Pratyangira Homam', 'മഹാ പ്രത്യംഗിരാ ഹോമം'), undefined, ['pratyangira-homam']),
  ev('2027-06-03', 'special', t('Navagraha Homam', 'നവഗ്രഹ ഹോമം'), undefined, ['navagraha-homam']),

  // Other special poojas
  ev('2027-03-12', 'special', t('Chanthattam, Bhadrakali Kalampattu', 'ചാന്താട്ടം, ഭദ്രകാളി കളംപാട്ട്'), t('Koottukalam Pattu', 'കൂട്ടുകളം പാട്ട്'), ['guruthi-pooja']),
  ev('2027-04-15', 'special', t('Vishu', 'വിഷു'), t('Kaineettam', 'കൈനീട്ടം')),
  ev('2027-05-11', 'special', t('Prathishta Day Poojas', 'പ്രതിഷ്ഠാദിന പൂജകൾ'), t('For Vishwanagayakshi Amma', 'വിശ്വനാഗയക്ഷി അമ്മയ്ക്ക്')),
  ev('2027-05-12', 'special', t('Prathishta Day Poojas', 'പ്രതിഷ്ഠാദിന പൂജകൾ'), t('For Vishwanagayakshi Amma', 'വിശ്വനാഗയക്ഷി അമ്മയ്ക്ക്')),
  ev('2027-05-13', 'special', t('Kalabhattam and Kalamezhuthupattu (Sarppakkalam)', 'കളഭാട്ടവും കളമെഴുത്തുപാട്ടും (സർപ്പക്കളം)'), t('For Vishwanagayakshi Amma', 'വിശ്വനാഗയക്ഷി അമ്മയ്ക്ക്'), ['ashta-naga-pooja']),
  ev('2027-05-18', 'special', t('Pooja to the Paradevathas of Kovilakam', 'കോവിലകത്തെ പരദേവതകൾക്ക് പൂജ')),
  ev('2027-07-17', 'special', t('Sreerama Pooja', 'ശ്രീരാമ പൂജ')),
  ev('2027-07-31', 'special', t('Vettekkaran Pooja and Vettekkaran Pattu', 'വേട്ടേക്കരൻ പൂജയും വേട്ടേക്കരൻ പാട്ടും')),
  ev('2027-08-01', 'special', t('Karkkidaka Vavu', 'കർക്കിടക വാവ്')),
  ev('2027-09-04', 'special', t('Vinayaka Chathurthi', 'വിനായക ചതുർത്ഥി'), t('Ashtadravya Mahaganapathy Homam', 'അഷ്ടദ്രവ്യ മഹാഗണപതി ഹോമം')),
  ev('2027-09-27', 'special', t('Kanni Ayilyam Ezhunnellathu', 'കന്നി ആയില്യം എഴുന്നള്ളത്ത്')),
  ev('2027-10-07', 'special', t('Durgashtami', 'ദുർഗ്ഗാഷ്ടമി'), t('Pooja Veppu', 'പൂജവെപ്പ്')),
  ev('2027-10-08', 'special', t('Mahanavami', 'മഹാനവമി')),
  ev('2027-10-09', 'special', t('Vahana Pooja', 'വാഹനപൂജ')),
  ev('2027-10-10', 'special', t('Vijayadasami', 'വിജയദശമി'), t('Vidyarambham', 'വിദ്യാരംഭം')),
  ev('2027-10-17', 'special', t('Utsava Kodiyettam', 'ഉത്സവ കൊടിയേറ്റം')),
  ev('2027-10-18', 'special', t('Pooja for Brahmana Sarppakkavu', 'ബ്രാഹ്മണ സർപ്പക്കാവിൽ പൂജ')),
  ev('2027-10-19', 'special', t('Pooja for Agama Sarppakkavu', 'ആഗമ സർപ്പക്കാവിൽ പൂജ')),
  ev('2027-10-20', 'special', t('Poojas, Nagarootu, Thekithali', 'പൂജകൾ, നാഗരൂട്ട്, തേക്കിത്താലി'), t('At Krishna Sarppakkavu, Kaala Sarppakkavu and Mukalathu Kavu', 'കൃഷ്ണസർപ്പക്കാവ്, കാലസർപ്പക്കാവ്, മുകളത്തുകാവ് എന്നിവിടങ്ങളിൽ')),
  ev('2027-10-21', 'special', t('Pooja at Ayilyamkavu', 'ആയില്യംകാവിൽ പൂജ'), t('Also Gandharvankavu, Shivakkavu, Yakshikkavu and Brahma Rakshassu', 'ഗന്ധർവൻകാവ്, ശിവക്കാവ്, യക്ഷിക്കാവ്, ബ്രഹ്മരക്ഷസ്സ് എന്നിവിടങ്ങളിലും')),
  ev('2027-10-22', 'special', t('Pooja for Moolasthanam in Thekkethalam', 'തെക്കേത്തളത്തിലെ മൂലസ്ഥാനത്ത് പൂജ'), t('Also Nadumuttathu Nagarajavu, Thevaaramoorthis and Vettekkarappan', 'നടുമുറ്റത്ത് നാഗരാജാവ്, തേവാരമൂർത്തികൾ, വേട്ടേക്കരപ്പൻ എന്നിവർക്കും')),
  ev('2027-10-23', 'special', t('Pooyam Thozhal', 'പൂയം തൊഴൽ')),
  ev('2027-12-12', 'special', t('Thrikarthika', 'തൃക്കാർത്തിക')),
  ev('2027-12-26', 'special', t('Mandala Pooja', 'മണ്ഡലപൂജ'), t('Ghee Abhishekam', 'നെയ്യഭിഷേകം')),

  // Festivals
  ev('2027-03-13', 'festival', t('Kumbha Bharani Mahotsavam', 'കുംഭഭരണി മഹോത്സവം'), t('Maha Guruthi Pooja (Shaktheyam 12 Uruli)', 'മഹാഗുരുതി പൂജ (ശാക്തേയം 12 ഉരുളി)'), ['guruthi-pooja']),
  ev('2027-03-14', 'festival', t('Shankarodath Bharanivela', 'ശങ്കരോടത്ത് ഭരണിവേല')),
  ev('2027-10-24', 'festival', t('Shankarodath Ayilyam Valiya Aarattu Mahotsavam', 'ശങ്കരോടത്ത് ആയില്യം വലിയ ആറാട്ട് മഹോത്സവം'), t('Mahasaparivarapooja Sarppavahanam (Maha Kaalasarpabali)', 'മഹാ സപരിവാര പൂജ സർപ്പവാഹനം (മഹാ കാലസർപ്പബലി)'), ['kala-sarpa-bali', 'sarpa-bali']),
];

export const CALENDAR_YEARS = [2027];

export const TEMPLE_EVENTS: TempleEvent[] = [...EVENTS_2027].sort(
  (a, b) => a.date.localeCompare(b.date) || CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
);
