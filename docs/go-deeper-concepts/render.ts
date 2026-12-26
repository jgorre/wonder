/**
 * Go deeper concepts: the stills.
 *
 *   npx tsx docs/go-deeper-concepts/render.ts [a] [b] [c] [--out dir]
 *
 * Opens the test page (index.html) once per layout and saves a picture of each: a-one-page.jpg,
 * b-rung-1.jpg ... b-rung-5.jpg, c-path.jpg. Needs backdrop.jpg (backdrop.ts).
 */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const args = process.argv.slice(2);
const o = args.indexOf('--out');
const out = o >= 0 ? resolve(args[o + 1]) : here;
const want = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
const all: [string, string, string][] = [
  ['a', 'layout=a', 'a-one-page'],
  ...[1, 2, 3, 4, 5].map((n): [string, string, string] => ['b', `layout=b&rung=${n}`, `b-rung-${n}`]),
  ['c', 'layout=c', 'c-path'],
];

const server = await createServer({ root, logLevel: 'error', server: { port: 5192, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
for (const [key, query, name] of all) {
  if (want.length && !want.includes(key)) continue;
  await page.goto(`${server.resolvedUrls!.local[0]}docs/go-deeper-concepts/index.html?${query}`);
  await page.waitForSelector('#stage > *');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 93 });
  console.log(join(out, `${name}.jpg`));
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
