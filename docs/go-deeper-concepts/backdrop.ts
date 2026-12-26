/**
 * Go deeper concepts: the backdrop. The film's last shot (bank 5.5, the web of promises), frozen
 * late, with its words and controls hidden, taken larger than the frame so that the web fills it.
 *
 *   npx tsx docs/go-deeper-concepts/backdrop.ts [seconds]
 *
 * Writes backdrop.jpg (3200 x 1800: the film's frame at twice its size).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const t = Number(process.argv[2] ?? 44);
const server = await createServer({ root, logLevel: 'error', server: { port: 5193, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 3200, height: 1800 }, deviceScaleFactor: 1 });
await page.goto(`${server.resolvedUrls!.local[0]}?sound=off#/bank/5.5?t=0`);
await page.waitForFunction(() => window.__explainer?.state()?.id === '5.5');
await page.evaluate(() => document.fonts.ready);
await page.evaluate((s) => window.__explainer.freeze('5.5', s), t);
await page.evaluate((s) => window.__explainer.hold(s, s), t);
await page.addStyleTag({ content: '.words, .chrome, .onward, .way-out, .hud, .touch-hint, .chapter-card { display: none !important; }' });
await page.screenshot({ path: join(here, 'backdrop.jpg'), type: 'jpeg', quality: 90 });
await browser.close();
await server.close();
console.log('backdrop.jpg');
