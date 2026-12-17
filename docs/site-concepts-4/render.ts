/**
 * Photographs the two layouts, at 1920×1080.
 *
 *   npx tsx docs/site-concepts-4/render.ts                      all four stills
 *   npx tsx docs/site-concepts-4/render.ts b-star [2-hover]     one layout, or one still
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const [dir, only] = process.argv.slice(2);
const jobs: [string, string, string][] = [];
for (const d of dir ? [dir] : ['a-among-equals', 'b-star'])
  for (const [file, fn] of [['1-wall', 'wall'], ['2-hover', 'hover']]) if (!only || only === file) jobs.push([`docs/site-concepts-4/${d}/still.ts`, fn, join(here, d, `${file}.png`)]);

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const errors: string[] = [];
for (const [mod, fn, out] of jobs) {
  mkdirSync(dirname(out), { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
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
  await page.screenshot({ path: out });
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
