/**
 * Screenshot loop for the v1 stills (#/spike, "v1 stills").
 *
 *   npm run v1:shots                 round 3's three stills, into shots/v1/ (not committed)
 *   npm run v1:shots -- bank         one of them
 *   npm run v1:shots -- bank --clip 400,150,800,450   part of a frame, at twice the size
 *   npm run v1:shots -- --tab        the comparison tab, into shots/v1/
 *   npm run v1:shots -- --export     the PNGs and the tab, into docs/style-spike/v1/round-3/
 *
 * Earlier rounds' PNGs and the benchmark are already in docs/style-spike/v1/ and are left alone.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const exporting = args.includes('--export');
const clipAt = args.indexOf('--clip');
const clip = clipAt >= 0 ? args[clipAt + 1].split(',').map(Number) : null;
const which = args.find((a, i) => !a.startsWith('--') && (clipAt < 0 || i !== clipAt + 1)) ?? 'all';

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: clip ? 2 : 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}#/spike`);
await page.waitForFunction(() => window.__spike?.ready());
const list = (await page.evaluate(() => window.__spike.list())).filter((l) => l.shot === 'v1' && l.direction.startsWith('v1:r3-'));
const out = exporting ? join(root, 'docs', 'style-spike', 'v1', 'round-3') : join(root, 'shots', 'v1');
mkdirSync(out, { recursive: true });

for (const item of args.includes('--tab') ? [] : list) {
  const name = item.direction.replace('v1:r3-', '');
  if (!exporting && which !== 'all' && which !== name) continue;
  await page.evaluate((d) => window.__spike.solo(d, 'v1'), item.direction);
  const file = join(out, `${name}.png`);
  await page.screenshot(clip ? { path: file, clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } } : { path: file });
  console.log(file);
}
if (exporting || args.includes('--tab')) {
  const p2 = await browser.newPage({ viewport: { width: 1720, height: 1100 }, deviceScaleFactor: 1 });
  await p2.goto(`${base}#/spike`);
  await p2.waitForFunction(() => window.__spike?.ready());
  await p2.evaluate(() => window.__spike.page('v1', 0));
  // (a JPEG: the page as a PNG is over the repository's size limit)
  await p2.screenshot({ path: join(out, 'tab.jpg'), type: 'jpeg', quality: 86, fullPage: true });
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
