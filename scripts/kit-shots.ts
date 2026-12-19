/**
 * Stills of the house kit's demo page (#/kit), one per block.
 *
 *   npm run kit:shots                      every block at its own moment, into docs/house-kit/ (committed),
 *                                          with the whole page, and three blocks again in the page's second palette
 *   npm run kit:shots -- --look            the same, into shots/kit/ (not committed): the screenshot loop
 *   npm run kit:shots -- --look --at 3.2 zoom pour     some blocks, at a time in their loop
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const look = args.includes('--look');
const atAt = args.indexOf('--at');
const at = atAt >= 0 ? Number(args[atAt + 1]) : undefined;
const palette = args.includes('--warm') ? 'warm' : 'chip';
const only = args.filter((a, i) => !a.startsWith('--') && (atAt < 0 || i !== atAt + 1));

const server = await createServer({ root, logLevel: 'error', server: { port: 5197, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const errors: string[] = [];
const out = look ? join(root, 'shots', 'kit') : join(root, 'docs', 'house-kit');
mkdirSync(out, { recursive: true });

// one block to a row, so each still is the full width of a laptop's stage
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1.6 });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}#/kit`);
await page.waitForFunction(() => window.__kit?.ready());
const list = (await page.evaluate(() => window.__kit!.list())).filter((id) => !only.length || only.includes(id));
const shoot = async (id: string, name: string) => {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.locator(`#kit-${id} canvas`).screenshot({ path: join(out, `${name}.png`) });
  console.log(`  ${name}.png`);
};
await page.evaluate(([p, t]) => (window.__kit!.palette(p as string), window.__kit!.freeze(true, t as number | undefined)), [palette, at]);
for (const id of list) await shoot(id, at === undefined ? (palette === 'chip' ? id : `${id}-${palette}`) : `${id}-${at}${palette === 'chip' ? '' : '-' + palette}`);
if (at === undefined && !only.length && palette === 'chip') {
  await page.evaluate(() => window.__kit!.palette('warm'));
  for (const id of ['spark', 'lead', 'pour']) await shoot(id, `${id}-warm`);
  // the page as it is met on a laptop
  const wide = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await wide.goto(`${base}#/kit`);
  await wide.waitForFunction(() => window.__kit?.ready());
  await wide.evaluate(() => window.__kit!.freeze(true));
  await wide.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await wide.screenshot({ path: join(out, 'page.jpg'), fullPage: true, quality: 84 });
  console.log('  page.jpg');
}

await browser.close();
await server.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
