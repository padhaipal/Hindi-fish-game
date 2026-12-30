// Copies site/ to dist/, adds the PostHog library, and writes the key and host from env vars.
import { cpSync, rmSync, writeFileSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
copyFileSync('node_modules/posthog-js/dist/array.js', 'dist/posthog.js');
const { POSTHOG_KEY: key = '', POSTHOG_HOST: host = '' } = process.env;
if (!key || !host) console.warn('POSTHOG_KEY / POSTHOG_HOST not set: analytics will be off');
// APP_HOME is set only for the offline Android app (android/build-apk.sh): its main menu, or the English menu for /english/
const { APP_HOME: home = '', APP_ENGLISH_HOME: englishHome = '' } = process.env;
writeFileSync('dist/config.js', `window.PP_ANALYTICS=${JSON.stringify(key && host ? { key, host } : {})};\n` + (home ? `window.PP_HOME=location.pathname.startsWith('/english')?${JSON.stringify(englishHome || home)}:${JSON.stringify(home)};\n` : ''));
// The Hindi and English races, sports and battles are made from the maths game (see lang/make.mjs)
const { makeLang } = await import('./lang/make.mjs');
for (const lang of ['hindi', 'english']) { cpSync(`lang/audio/${lang}`, `dist/${lang}/audio`, { recursive: true }); writeFileSync(`dist/${lang}/index.html`, makeLang(readFileSync('site/ganit/index.html', 'utf8'), lang)); }
// The maths games in English: /maths/ and /mango-market/, with a page at /en/ that links to both (see lang/english-maths.mjs)
const { englishMaths } = await import('./lang/english-maths.mjs');
for (const [from, to, game] of [['ganit', 'maths', 'maths'], ['mango', 'mango-market', 'mango']]) { mkdirSync(`dist/${to}`); writeFileSync(`dist/${to}/index.html`, englishMaths(readFileSync(`site/${from}/index.html`, 'utf8'), game)); }
if (home) { // no network in the app: bundle the font instead of asking Google for it
  const { readdirSync } = await import('node:fs'), dir = 'node_modules/@fontsource/baloo-2/files/';
  let css = '';
  cpSync(dir, 'dist/fonts', { recursive: true, filter: f => !/\.woff2?$/.test(f) || /baloo-2-(devanagari|latin)-(500|700|800)-normal\.woff2$/.test(f) });
  for (const f of readdirSync('dist/fonts')) { const [, set, w] = f.match(/baloo-2-(\w+)-(\d+)/); css += `@font-face{font-family:'Baloo 2';font-weight:${w};font-display:swap;src:url(../fonts/${f}) format('woff2');unicode-range:${set === 'latin' ? 'U+0000-00FF,U+2000-206F,U+20B9' : 'U+0900-097F,U+200C-200D,U+20B9,U+25CC'}}\n`; }
  for (const g of ['ganit', 'mango', 'hindi', 'english', 'maths', 'mango-market']) { const f = `dist/${g}/index.html`; writeFileSync(f, readFileSync(f, 'utf8').replace(/<link[^>]*fonts\.googleapis[^>]*>\n?/g, '').replace('</title>', () => `</title>\n<style>${css}</style>`)); }
}
