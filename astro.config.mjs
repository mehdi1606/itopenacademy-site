// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './site.config.mjs';

/** Espaces insécables du français : devant « ? ! : ; », dans les guillemets, entre un nombre et son unité. */
const insecables = (/** @type {string} */ t) =>
  t
    .replace(/ ([?!:;»])/g, '\u00a0$1')
    .replace(/(\d)e étage/g, '$1e\u00a0étage')
    .replace(/« /g, '«\u00a0')
    .replace(/(\d) (h|DH|jours?)\b/g, '$1\u00a0$2');

/** @type {import('astro').AstroIntegration} */
const typographie = {
  name: 'io-typographie',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const racine = fileURLToPath(dir);
      for (const f of fs.readdirSync(racine, { recursive: true }).map(String)) {
        if (!f.endsWith('.html')) continue;
        const p = path.join(racine, f);
        const html = fs.readFileSync(p, 'utf8');
        const neuf = html
          .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<[^>]+>)/)
          .map((m) => (m.startsWith('<') ? m : insecables(m)))
          .join('');
        if (neuf !== html) fs.writeFileSync(p, neuf);
      }
    },
  },
};

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap(), typographie],
  server: { port: 4321 },
  vite: {
    // Configuration PostCSS vide et explicite : sans elle, Vite charge celle d'un autre projet placé au-dessus.
    css: { postcss: { plugins: [] } },
    plugins: [
      {
        // Sous Windows, le dossier public/ arrive avec une barre finale et le serveur ne trouve plus ses fichiers.
        name: 'io-public-sans-barre-finale',
        config(c) {
          if (typeof c.publicDir === 'string' && /[\\/]$/.test(c.publicDir)) {
            return { publicDir: c.publicDir.replace(/[\\/]+$/, '') };
          }
        },
      },
    ],
  },
});
