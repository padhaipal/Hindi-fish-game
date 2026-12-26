// Copies site/ to dist/, adds the PostHog library, and writes the key and host from env vars.
import { cpSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
copyFileSync('node_modules/posthog-js/dist/array.js', 'dist/posthog.js');
const { POSTHOG_KEY: key = '', POSTHOG_HOST: host = '' } = process.env;
if (!key || !host) console.warn('POSTHOG_KEY / POSTHOG_HOST not set: analytics will be off');
writeFileSync('dist/config.js', `window.PP_ANALYTICS=${JSON.stringify(key && host ? { key, host } : {})};\n`);
