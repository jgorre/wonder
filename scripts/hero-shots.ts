/**
 * Screenshot loop for the hero frame (#/spike, "Hero: bank"): freeze any variant at any moment.
 *
 *   npm run hero:shots -- golden 2 6 9.5     one variant at those seconds
 *   npm run hero:shots -- all 6              every variant at one moment, on one sheet
 *   npm run hero:shots -- night --size 800   at another width (default 1600)
 *   npm run hero:shots -- day 6 --clip 400,250,800,450   a close look at part of the frame, at twice the size
 *   npm run hero:shots -- --export           the stills and sheets in docs/style-spike/hero-bank/
 *
 * Pictures land in shots/hero/ (not committed) unless exporting.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const exporting = args.includes('--export');
const sizeAt = args.indexOf('--size');
const width = sizeAt >= 0 ? Number(args[sizeAt + 1]) : 1600;
const clipAt = args.indexOf('--clip');
/** --clip x,y,w,h: photograph only that part of the stage, at twice the size (for looking closely). */
const clip = clipAt >= 0 ? args[clipAt + 1].split(',').map(Number) : null;
const pos = args.filter((a, i) => !a.startsWith('--') && (sizeAt < 0 || i !== sizeAt + 1) && (clipAt < 0 || i !== clipAt + 1));
const [which = 'all', ...times] = pos;
/** The moment kept as each variant's still. */
const STILL = 6.4;

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) }, deviceScaleFactor: clip ? 2 : 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}#/spike`);
await page.waitForFunction(() => window.__spike?.ready());
const list = (await page.evaluate(() => window.__spike.list())).filter((l) => l.shot === 'hero');
const montage = (out: string, cols: number, w: number, files: string[], plain = false) =>
  execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), out, String(cols), String(w), ...(plain ? ['--plain'] : []), ...files], { stdio: 'inherit' });

if (exporting) {
  const out = join(root, 'docs', 'style-spike', 'hero-bank');
  mkdirSync(out, { recursive: true });
  const files: string[] = [];
  for (const item of list) {
    await page.evaluate(([d, s]) => window.__spike.solo(d, s), [item.direction, 'hero']);
    await page.evaluate((x) => window.__spike.seek(x), STILL);
    const file = join(out, `${item.direction.replace('hero:', '')}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
    files.push(file);
    // three more moments of each, for the motion sheet
    const moments: string[] = [];
    for (const t of [1.2, 4, 9.4]) {
      await page.evaluate((x) => window.__spike.seek(x), t);
      const f = join(root, 'shots', 'hero', `_m-${item.direction.replace('hero:', '')}-${t}.jpg`);
      mkdirSync(dirname(f), { recursive: true });
      await page.screenshot({ path: f, type: 'jpeg', quality: 86 });
      moments.push(f);
    }
    montage(join(out, `moments-${item.direction.replace('hero:', '')}.jpg`), 3, 2400, moments, true);
    console.log(`still: ${item.direction}`);
  }
  // the benchmark, as it appears on the tab
  await page.evaluate(() => window.__spike.solo('hero:bench', 'hero'));
  await page.evaluate((x) => window.__spike.seek(x), STILL);
  await page.screenshot({ path: join(out, 'benchmark-lumen-4.5.jpg'), type: 'jpeg', quality: 90 });
  montage(join(out, 'all-variants.jpg'), 3, 2400, [join(out, 'benchmark-lumen-4.5.jpg'), ...files], true);
  // the tab as a visitor sees it
  const p2 = await browser.newPage({ viewport: { width: 1720, height: 1100 }, deviceScaleFactor: 1 });
  await p2.goto(`${base}#/spike`);
  await p2.waitForFunction(() => window.__spike?.ready());
  await p2.evaluate((x) => window.__spike.page('hero', x), STILL);
  await p2.screenshot({ path: join(out, 'tab.jpg'), type: 'jpeg', quality: 84, fullPage: true });
} else {
  const out = join(root, 'shots', 'hero');
  mkdirSync(out, { recursive: true });
  const picked = list.filter((l) => which === 'all' || l.direction === `hero:${which}`);
  if (!picked.length) {
    console.error(`No hero variant "${which}". There are: ${list.map((l) => l.direction.replace('hero:', '')).join(', ')}`);
    process.exit(1);
  }
  const files: string[] = [];
  for (const item of picked) {
    await page.evaluate(([d, s]) => window.__spike.solo(d, s), [item.direction, 'hero']);
    for (const t of times.length ? times.map(Number) : [STILL]) {
      const started = Date.now();
      await page.evaluate((x) => window.__spike.seek(x), t);
      const cost = await page.evaluate(() => window.__spike.cost()[0]?.last ?? 0);
      const file = join(out, `${item.direction.replace('hero:', '')}-${t.toFixed(1).padStart(4, '0')}.png`);
      const u = width / 1600;
      await page.screenshot(clip ? { path: file, clip: { x: clip[0] * u, y: clip[1] * u, width: clip[2] * u, height: clip[3] * u } } : { path: file });
      files.push(file);
      console.log(`${item.direction} ${t}s  paint ${cost.toFixed(1)} ms  (${Date.now() - started} ms)`);
    }
  }
  if (files.length > 1) {
    const sheet = join(out, `_sheet-${which}.png`);
    montage(sheet, files.length <= 4 ? 2 : 3, 2000, files);
    console.log(`sheet: ${sheet}`);
  }
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
