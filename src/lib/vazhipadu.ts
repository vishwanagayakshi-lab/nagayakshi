// Canonical Vazhipadu price list, as supplied by the temple (pooja list.xlsx).
// Prices are in rupees. This is the single source of truth used by both the
// booking UI and the server-side order-creation API — never trust a price
// submitted by the client.

export interface VazhipaduItem {
  id: string;
  name: string;
  amount: number; // rupees
  note?: string;  // e.g. "Monthly once", "Yearly once"
}

export interface VazhipaduCategory {
  key: string;
  title: string;
  subtitle?: string;
  items: VazhipaduItem[];
}

function item(id: string, name: string, amount: number, note?: string): VazhipaduItem {
  return note ? { id, name, amount, note } : { id, name, amount };
}

export const VAZHIPADU_CATEGORIES: VazhipaduCategory[] = [
  {
    key: 'nagayakshi',
    title: 'Vishwanagayakshi Kavu',
    items: [
      item('ny-archana', 'Archana', 10),
      item('ny-ghee-lamp', 'Ghee Lamp', 20),
      item('ny-moolamandram', 'Moolamandram', 50),
      item('ny-ashtotharam', 'Ashtotharam', 50),
      item('ny-one-day-pooja', 'One Day Pooja', 1000),
      item('ny-pirannal-alangarapooja', 'Pirannal / Alangarapooja', 2000),
      item('ny-rahusanthi-pooja', 'Rahusanthi Pooja', 501),
      item('ny-pooyam-pooja', 'Pooyam Pooja', 5000, 'Monthly once, Pooyam day'),
      item('ny-noorum-paalum', 'Noorum Paalum', 200),
      item('ny-spl-noorum-paalum', 'Spl. Noorum Paalum', 350, 'Yearly once'),
      item('ny-sarppa-sooktham', 'Sarppa Sooktham', 50),
      item('ny-ashtanagarchana', 'Ashtanagarchana', 50),
      item('ny-maha-sarppabali', 'Maha Sarppabali', 10000, 'Yearly once'),
      item('ny-kaala-sarppabali', 'Kaala Sarppabali', 10000, 'Yearly once'),
      item('ny-aayilyam-pooja', 'Aayilyam Pooja', 1000, 'Monthly once'),
      item('ny-saparivara-noorum-paalum', 'Saparivara Noorum Paalum', 3000, 'Monthly once'),
      item('ny-rahu-pooja', 'Rahu Pooja', 3500, 'Monthly once'),
      item('ny-payasabali', 'Payasabali', 4000, 'Monthly once'),
      item('ny-niramaala-chuttuvilakku', 'Niramaala Chuttuvilakku', 7000),
      item('ny-palpayasam', 'Palpayasam', 160),
      item('ny-thulabaram', 'Thulabaram', 100),
      item('ny-panchadravya-abhishekam', 'Panchadravya Abhishekam', 500),
      item('ny-palabhishekam', 'Palabhishekam', 10),
      item('ny-elaneer-abhishekam', 'Elaneer Abhishekam', 50),
      item('ny-maala-vazhipadu', 'Maala Vazhipadu', 50),
      item('ny-choroonu', 'Choroonu', 100),
      item('ny-kathalipazha-nivedyam', 'Kathalipazha Nivedyam', 20),
      item('ny-appam', 'Appam', 100),
      item('ny-santhana-gopalarchana', 'Santhana Gopalarchana', 50),
      item('ny-thirumudi-maala', 'Thirumudi Maala', 50),
      item('ny-trikaivenna', 'Trikaivenna', 50),
      item('ny-thulasimaala', 'Thulasimaala', 50),
      item('ny-annadanam', 'Annadanam', 5000),
      item('ny-nakshatrapooja', 'Nakshatrapooja', 100),
      item('ny-kalabattam', 'Kalabattam', 2500, 'Yearly once'),
      item('ny-sarkkara-payasam', 'Sarkkara Payasam', 80),
      item('ny-kalabarchana', 'Kalabarchana', 250, 'Yearly once'),
    ],
  },
  {
    key: 'shankarodath',
    title: 'Shankarodath Kavu',
    subtitle: 'Badrakali',
    items: [
      item('sk-archana', 'Archana', 10),
      item('sk-ghee-lamp', 'Ghee Lamp', 20),
      item('sk-rektha-pushpaznjali', 'Rektha Pushpaznjali', 50),
      item('sk-thustip', 'Thustip', 50),
      item('sk-moolamandram', 'Moolamandram', 50),
      item('sk-ashtotharam', 'Ashtotharam', 50),
      item('sk-saraswatham', 'Saraswatham', 50),
      item('sk-aiswarya-pushpanjali', 'Aiswarya Pushpanjali', 50),
      item('sk-ikyasiddhi-pushpanjali', 'Ikyasiddhi Pushpanjali', 50),
      item('sk-sathrusamharam', 'Sathrusamharam', 50),
      item('sk-guruthi-pushpanjali', 'Guruthi Pushpanjali', 50),
      item('sk-rogashanthi', 'Rogashanthi', 50),
      item('sk-mrithyunjali-pushpanjali', 'Mrithyunjali Pushpanjali', 50),
      item('sk-swayamvararchana', 'Swayamvararchana', 50),
      item('sk-kumkumarchana', 'Kumkumarchana', 50),
      item('sk-sarvyswarya-kariyasiddhi-pooja', 'Sarvyswarya Kariyasiddhi Pooja', 1000, 'Monthly once'),
      item('sk-pattum-chilampum', 'Pattum Chilampum', 50),
      item('sk-chanthu-charthal', 'Chanthu Charthal', 200),
      item('sk-bhagavath-seva', 'Bhagavath Seva', 1000),
      item('sk-one-day-pooja', 'One Day Pooja', 1000),
      item('sk-spl-alamgara-pooja', 'Spl. Alamgara Pooja', 5000),
      item('sk-sahasranamarchana', 'Sahasranamarchana', 300),
      item('sk-raksha', 'Raksha', 500),
      item('sk-visheshal-raksha', 'Visheshal Raksha', 750),
      item('sk-chakaram-yendram', 'Chakaram (Yendram)', 1000),
      item('sk-vilakku-maala', 'Vilakku Maala', 50),
      item('sk-guruthi-pooja', 'Guruthi Pooja', 2500, 'Yearly once'),
      item('sk-bhuvaneswari-pooja', 'Bhuvaneswari Pooja', 1500),
      item('sk-uthkeelana-pushpanjali', 'Uthkeelana Pushpanjali', 50),
      item('sk-sapodharana-pushpanjali', 'Sapodharana Pushpanjali', 50),
      item('sk-maala-vazhipadu', 'Maala Vazhipadu', 50),
      item('sk-erattipayasam', 'Erattipayasam', 110),
    ],
  },
];

export const VAZHIPADU_ITEMS_BY_ID: Map<string, VazhipaduItem> = new Map(
  VAZHIPADU_CATEGORIES.flatMap((c) => c.items).map((i) => [i.id, i])
);

/** URL slug of each kavu's page under /vazhipadu/. */
export const VAZHIPADU_SLUGS: Record<string, string> = {
  nagayakshi: 'vishwanagayakshi-kavu',
  shankarodath: 'shankarodath-kavu',
};

export const VAZHIPADU_ITEM_COUNT = VAZHIPADU_ITEMS_BY_ID.size;

// Display names/notes are translated per-locale in the page's i18n dictionary
// (src/i18n/pages/vazhipadu.<locale>.json); ids, prices, and English fallback
// names always come from the canonical list above.
export interface VazhipaduLocaleOverrides {
  categories?: Record<string, { title?: string; subtitle?: string }>;
  items?: Record<string, { name?: string; note?: string }>;
}

export function localizeVazhipaduCategories(
  overrides: VazhipaduLocaleOverrides = {}
): VazhipaduCategory[] {
  return VAZHIPADU_CATEGORIES.map((cat) => {
    const catOverride = overrides.categories?.[cat.key];
    return {
      ...cat,
      title: catOverride?.title ?? cat.title,
      subtitle: catOverride?.subtitle ?? cat.subtitle,
      items: cat.items.map((it) => {
        const itemOverride = overrides.items?.[it.id];
        return {
          ...it,
          name: itemOverride?.name ?? it.name,
          note: itemOverride?.note ?? it.note,
        };
      }),
    };
  });
}
