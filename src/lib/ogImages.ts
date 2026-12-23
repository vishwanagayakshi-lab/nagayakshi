// Link-preview image (WhatsApp, Facebook, X) for each page, chosen from the URL
// so pages don't need to pass one. Files live in public/images/og/ and are made
// by scripts/og-images.py (photos) and scripts/og-calendar.mjs (calendar cards).

const BY_PAGE: Record<string, string> = {
  '': 'home',
  about: 'about',
  visit: 'visit',
  'kashyapa-maharishi': 'temple',
  protocols: 'temple',
  support: 'temple',
  'ambotti-thampuran': 'thampuran',
  poojas: 'poojas',
  vazhipadu: 'vazhipadu',
  'vazhipadu/vishwanagayakshi-kavu': 'vazhipadu',
  'vazhipadu/shankarodath-kavu': 'vazhipadu',
  muttu: 'vazhipadu',
  utsav: 'utsav',
  calendar: 'calendar',
  'poojas/ayilyam': 'ayilyam',
  'poojas/noorum-paalum': 'noorum-paalum',
  'poojas/kala-sarpa-bali': 'kala-sarpa-bali',
  'poojas/kala-sarpa-shanti-homam': 'kala-sarpa-shanti-homam',
  'poojas/guruthi-pooja': 'guruthi-pooja',
  'poojas/navagraha-homam': 'navagraha-homam',
  'poojas/pratyangira-homam': 'pratyangira-homam',
  'poojas/panjastra-homam': 'panjastra-homam',
  'poojas/shiva-vaishnava-shaktheya-homam': 'shiva-vaishnava-shaktheya-homam',
  'poojas/sarpa-bali': 'sarpa-bali',
  'poojas/ashta-naga-pooja': 'ashta-naga-pooja',
  'poojas/sarva-karya-siddhi-puja': 'sarva-karya-siddhi-puja',
};

const LOCALE_PREFIX = /^(ml|hi|ta|te|kn)(\/|$)/;

/** Path (e.g. "/images/og/ayilyam.jpg") of the preview image for a page URL. */
export function ogImageFor(pathname: string, locale: string): string {
  const page = pathname.replace(/^\/+|\/+$/g, '').replace(LOCALE_PREFIX, '');
  let name = BY_PAGE[page] ?? 'home';
  if (name === 'calendar' && locale === 'ml') name = 'calendar-ml';
  return `/images/og/${name}.jpg`;
}
