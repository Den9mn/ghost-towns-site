// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import unlinkMissingTowns from './src/lib/unlink-missing-towns.mjs';

// Production domain (bought 2026-11-28).
const SITE = process.env.SITE_URL || 'https://ghostpueblos.com';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  markdown: { rehypePlugins: [unlinkMissingTowns] },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', en: 'en-GB' } },
    }),
  ],
});
