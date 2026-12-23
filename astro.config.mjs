import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

// SITE_URL: the real address of the site, e.g. https://example.bg
// BASE_PATH: only if the site is in a subfolder (GitHub Pages without a domain), e.g. /nextcut-site
// Without SITE_URL the build is a preview: works anywhere, but is hidden from search engines.
// PREVIEW_URL (GitHub Pages) and CF_PAGES_URL (Cloudflare) are preview addresses: only used for the sharing picture.
const { SITE_URL, PREVIEW_URL, CF_PAGES_URL, BASE_PATH } = process.env;

/** robots.txt and sitemap.xml, only when the real address is known. */
const seoFiles = {
  name: 'seo-files',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      if (!SITE_URL) {
        logger.warn('No SITE_URL: preview build, hidden from Google. For the real site: SITE_URL=https://your-domain npm run build');
        return;
      }
      const home = new URL(`${(BASE_PATH || '').replace(/\/$/, '')}/`, SITE_URL).href;
      await writeFile(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${home}sitemap.xml\n`);
      await writeFile(
        new URL('sitemap.xml', dir),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${home}</loc></url>\n</urlset>\n`,
      );
    },
  },
};

export default defineConfig({
  site: SITE_URL || PREVIEW_URL || CF_PAGES_URL || undefined,
  base: BASE_PATH || '/',
  output: 'static',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  integrations: [seoFiles],
  vite: { define: { 'import.meta.env.LIVE': JSON.stringify(Boolean(SITE_URL)) } },
});
