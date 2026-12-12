/**
 * Screenshot loop for the style spike: freeze any direction's shot at any moment.
 *
 *   npm run spike:shots -- lumen 4.5 0.5 3 5 8.4 13      frames at those seconds
 *   npm run spike:shots -- all 1.3 2 6 10                the same moments in every direction
 *   npm run spike:shots -- lumen 5.3 --every 2           a frame every two seconds
 *
 * Pictures land in shots/spike/ (not committed) with a contact sheet per run.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const everyAt = args.indexOf('--every');
const every = everyAt >= 0 ? Number(args[everyAt + 1]) : 0;
const pos = args.filter((a, i) => !a.startsWith('--') && (everyAt < 0 || i !== everyAt + 1));
const [which, shot, ...times] = pos;
if (!which || !shot) {
  console.error('Usage: npm run spike:shots -- <direction|all> <shot> [seconds...] [--every N]');
  process.exit(1);
}

const server = await createServer({ root, logLevel: 'error', server: { port: 5196, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}#/spike`);
await page.waitForFunction(() => window.__spike?.ready());

const out = join(root, 'shots', 'spike');
mkdirSync(out, { recursive: true });
// (the hero frame has its own script: npm run hero:shots)
const list = (await page.evaluate(() => window.__spike.list())).filter((l) => l.shot !== 'hero');
const dirs = [...new Set(list.map((l) => l.direction))].filter((d) => which === 'all' || d === which);
const files: string[] = [];
const costs: string[] = [];
for (const d of dirs) {
  const duration = await page.evaluate(([dir, s]) => window.__spike.solo(dir, s), [d, shot]);
  const at = every ? Array.from({ length: Math.floor(duration / every) + 1 }, (_, i) => i * every) : times.map(Number);
  if (!at.length) at.push(duration);
  for (const t of at) {
    const started = Date.now();
    await page.evaluate((x) => window.__spike.seek(x), t);
    const ms = Date.now() - started;
    const file = join(out, `${d}-${shot}-${t.toFixed(1).padStart(4, '0')}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    costs.push(`${d} ${t}s ${ms}ms`);
  }
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
const cols = dirs.length > 1 ? dirs.length : files.length <= 4 ? 2 : 3;
// For "all", lay the directions out as columns so each row is one moment.
const ordered = dirs.length > 1 ? files.map((_, i) => files[(i % dirs.length) * (files.length / dirs.length) + Math.floor(i / dirs.length)]) : files;
const sheet = join(out, `_sheet-${which}-${shot}.png`);
execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), sheet, String(cols), '1800', ...ordered], { stdio: 'inherit' });
console.log(`${files.length} frames, sheet: ${sheet}`);
