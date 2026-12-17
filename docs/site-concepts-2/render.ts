/**
 * Photographs the Question Wall concepts.
 *
 *   npx tsx docs/site-concepts-2/render.ts                          all twelve stills
 *   npx tsx docs/site-concepts-2/render.ts clear-water              one direction
 *   npx tsx docs/site-concepts-2/render.ts clear-water 2-six        one still
 *   npx tsx docs/site-concepts-2/render.ts scenes                   the six scenes on one sheet, to shots/ (not committed)
 *
 * Each direction is a still.ts with four functions (`one`, `six`, `hover`, `expand`) that build the page in
 * a 1600×900 box. It runs inside the app's own page, at two pixels a unit.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const STILLS = { '1-one': 'one', '2-six': 'six', '3-hover': 'hover', '4-expand': 'expand' };
const [dir, only] = process.argv.slice(2);
const jobs: [string, string, string][] = [];
if (dir === 'scenes') jobs.push(['docs/site-concepts-2/kit/sheet.ts', 'sheet', join(root, 'shots/draw/site-scenes-2.jpg')]);
else
  for (const d of dir ? [dir] : ['clear-water', 'paper-ground', 'long-exposure'])
    for (const [file, fn] of Object.entries(STILLS)) if (!only || only === file) jobs.push([`docs/site-concepts-2/${d}/still.ts`, fn, join(here, d, `${file}.jpg`)]);

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const errors: string[] = [];
for (const [mod, fn, out] of jobs) {
  mkdirSync(dirname(out), { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${server.resolvedUrls!.local[0]}#/`);
  await page.waitForFunction(() => !!window.__explainer);
  await page.evaluate(
    async ([path, name, kit]) => {
      const { fonts } = await import(/* @vite-ignore */ kit);
      const m = await import(/* @vite-ignore */ `/${path}`);
      await fonts();
      document.body.innerHTML = '';
      document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
      const host = document.createElement('div');
      host.style.cssText = 'position:relative;width:1600px;height:900px;overflow:hidden;-webkit-font-smoothing:antialiased';
      document.body.appendChild(host);
      await m[name](host);
      await document.fonts.ready;
    },
    [mod, fn, '/docs/site-concepts-2/kit/page.ts'],
  );
  await page.screenshot({ path: out, type: 'jpeg', quality: 90 });
  console.log(out);
  await page.close();
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
process.exit(0);
