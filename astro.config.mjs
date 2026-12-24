import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { LOCALES, DEFAULT_LOCALE } from './src/i18n/locales.ts';

export default defineConfig({
  site: 'https://nagayakshi.org',
  output: 'static',
  adapter: vercel(),
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    react(),
  ],
  // The Pooja Request form moved from /support/pooja-request to /pooja-request.
  // Keep the old link working (printed QR posters, shared WhatsApp links).
  redirects: {
    '/support/pooja-request': '/pooja-request',
  },
  i18n: {
    locales: LOCALES,
    defaultLocale: DEFAULT_LOCALE,
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
