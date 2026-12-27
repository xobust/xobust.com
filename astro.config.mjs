import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://xobust.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    // Both themes are written as CSS variables; global.css picks one
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
  },
});
