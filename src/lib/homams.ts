export const HOMAM_TYPES = [
  'Ayilyam Pooja',
  'Noorum Paalum',
  'Kala Sarpa Bali',
  'Maha Guruthi Pooja',
  'Navagraha Homam',
  'Maha Pratyangira Homam',
  'Ganapathi Homam',
  'Sudarshana Homam',
  'Jwalamukhi Homam',
  'Bagalamukhi Homam',
  'Mrityunjaya Homam',
  'Sukrutha Homam',
  'Avahana Dahana Homam',
  'Kala Sarpa Shanti Homam',
  'Sarpa Bali Pooja',
  'Ashta Naga Pooja',
  'Shaiva Vaishnava Shaktheya Homam',
  'Sarvaishwarya Karyasiddhi Puja',
  'Panjastra Homam',
  'Griha Pravesham & Naga Avahanam',
  'Griha Pravesham',
  'On-Site Sarpa Pooja',
  'Pooja for Family & Homam at Your Home',
  'Aavahanam Homam',
  'Bhadrakali Homam',
  'Maha Chamundi Homam',
  'Pitru Shanti Homam',
  'Pancha Kosha Pindam',
  'Kula Deivam / Dharma Deiva Pooja',
  'Thamboola Prasnam',
  'Other / Not Sure',
] as const;


export interface PoojaChoice {
  name: string;
  desc: string;
  /** Heading the card is listed under on the form. */
  group?: string;
  /** Performed by the priests at the devotee's home. */
  atHome?: boolean;
}

// Pooja Request form, split in two at the start:
//  • REQUEST_CHOICES  — can be done on a date the devotee prefers.
//  • INTEREST_CHOICES — special/annual events held once or twice a year; devotees only
//    register interest (no date) and the temple emails them once it is scheduled.
// A devotee may pick several in one go. Monthly poojas (Ayilyam, Noorum Paalum,
// Sarvaishwarya Karyasiddhi) follow the temple calendar and are not on the form.
// HOMAM_TYPES stays complete for the admin panel.
export const REQUEST_GROUPS = ['Prasnam & Guidance', 'Protection & Removal of Obstacles', 'Blessings & Wellbeing', 'Ancestors & Family Deities', 'At Your Home'] as const;

export const REQUEST_CHOICES: PoojaChoice[] = [
  { group: 'Prasnam & Guidance', name: 'Thamboola Prasnam', desc: 'Prasnam with betel leaves to find the cause of problems and the right remedies' },
  { group: 'Protection & Removal of Obstacles', name: 'Ganapathi Homam', desc: 'Removes obstacles; for auspicious beginnings' },
  { group: 'Protection & Removal of Obstacles', name: 'Sudarshana Homam', desc: 'Protection and removal of negative influences' },
  { group: 'Protection & Removal of Obstacles', name: 'Jwalamukhi Homam', desc: 'To Goddess Jwalamukhi, for protection and strength' },
  { group: 'Protection & Removal of Obstacles', name: 'Bagalamukhi Homam', desc: 'For victory over enemies, disputes and legal troubles' },
  { group: 'Protection & Removal of Obstacles', name: 'Bhadrakali Homam', desc: 'To Goddess Bhadrakali, for protection and courage' },
  { group: 'Protection & Removal of Obstacles', name: 'Maha Chamundi Homam', desc: 'To Goddess Chamundi, for protection from evil forces' },
  { group: 'Protection & Removal of Obstacles', name: 'Panjastra Homam', desc: "Protection through Lord Vishnu's five divine weapons" },
  { group: 'Protection & Removal of Obstacles', name: 'Avahana Dahana Homam', desc: 'As advised by the temple' },
  { group: 'Protection & Removal of Obstacles', name: 'Aavahanam Homam', desc: 'Invocation of the deity for special prayers' },
  { group: 'Blessings & Wellbeing', name: 'Mrityunjaya Homam', desc: 'For health, long life and protection' },
  { group: 'Blessings & Wellbeing', name: 'Shaiva Vaishnava Shaktheya Homam', desc: 'Combined blessings of Shiva, Vishnu and Shakti' },
  { group: 'Blessings & Wellbeing', name: 'Sukrutha Homam', desc: 'For atonement and the gaining of merit (punya)' },
  { group: 'Ancestors & Family Deities', name: 'Pitru Shanti Homam', desc: 'For the peace of departed ancestors' },
  { group: 'Ancestors & Family Deities', name: 'Pancha Kosha Pindam', desc: 'Pinda offering for ancestors, done with Pitru Shanti Homam' },
  { group: 'Ancestors & Family Deities', name: 'Kula Deivam / Dharma Deiva Pooja', desc: 'Poojas to your family deity' },
  { group: 'At Your Home', name: 'Pooja for Family & Homam at Your Home', desc: 'Priests perform poojas and homams at your home', atHome: true },
  { group: 'At Your Home', name: 'Griha Pravesham', desc: 'House warming pooja and homam at your new home', atHome: true },
];

export const INTEREST_CHOICES: PoojaChoice[] = [
  { name: 'Navagraha Homam', desc: 'For the nine planetary deities' },
  { name: 'Maha Pratyangira Homam', desc: 'Protection from evil eye and negative energies' },
  { name: 'Kala Sarpa Shanti Homam', desc: 'Relief from Kala Sarpa Dosha' },
  { name: 'Maha Guruthi Pooja', desc: 'Offering to Goddess Bhadrakali' },
  { name: 'Kala Sarpa Bali', desc: 'The annual Kala Sarpa remedy, during the Utsav' },
];

/** Picked when the devotee's pooja is not listed; they then describe it in full. */
export const OTHER_CHOICE = 'Other (described below)';

export const REQUESTABLE_HOMAMS = REQUEST_CHOICES.map((c) => c.name);
export const INTEREST_EVENTS = INTEREST_CHOICES.map((c) => c.name);

/** How an interest registration is stored in homam_requests.homam_type. */
export const INTEREST_SUFFIX = ' — Interest';
export const interestLabel = (name: string) => `${name}${INTEREST_SUFFIX}`;
export const isInterest = (homamType: string) => homamType.endsWith(INTEREST_SUFFIX);

/** Every single value the admin panel offers when editing a request. */
export const ADMIN_HOMAM_TYPES: string[] = [...HOMAM_TYPES, OTHER_CHOICE, ...INTEREST_EVENTS.map(interestLabel)];
