// src/i18n/seo.ts
import type { Locale } from './locales';

// The temple's full name in each language, reused from home.*.json's hero.eyebrow
// (already translated and vetted) so link-preview titles stay consistent with
// on-page content instead of re-deriving a separate translation.
export const SITE_NAME: Record<Locale, string> = {
  en: "Sree Pulikkal Vishwanagayakshi Temple",
  ml: "ശ്രീ പുലിക്കൽ വിശ്വനാഗയക്ഷി ക്ഷേത്രം",
  ta: "ஸ்ரீ புலிக்கல் விஸ்வநாகயக்ஷி கோவில்",
  te: "శ్రీ పులిక్కల్ విశ్వనాగయక్షి ఆలయం",
  kn: "ಶ್ರೀ ಪುಲಿಕ್ಕಲ್ ವಿಶ್ವನಾಗಯಕ್ಷಿ ದೇವಾಲಯ",
  hi: "श्री पुलिक्कल विश्वनागयक्षी मंदिर",
};

// BCP 47 / og:locale tags for the <html lang> and Open Graph locale meta.
export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  ml: "ml_IN",
  ta: "ta_IN",
  te: "te_IN",
  kn: "kn_IN",
  hi: "hi_IN",
};

/**
 * Derives a localized <title> and meta/OG description for a page from its
 * already-translated `hero` content, so social link previews (WhatsApp,
 * Facebook, etc.) show the visited locale's text instead of always falling
 * back to a hardcoded English default.
 */
export function pageMeta(locale: Locale, t: any): { title: string; description: string } {
  const rawTitle: string = t?.hero?.title ?? '';
  const title = rawTitle.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const description: string = t?.hero?.subtitle ?? t?.hero?.tagline ?? '';
  return {
    title: title ? `${title} | ${SITE_NAME[locale]}` : SITE_NAME[locale],
    description,
  };
}
