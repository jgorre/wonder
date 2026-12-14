/**
 * Draw one thing and look at it: calls a function a module exports with a 1600×900 canvas
 * and saves the picture. For model sheets and stills that are not a shot (the screenshot
 * loop, before there is a shot to photograph).
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/sheet.ts figures            -> shots/draw/figures.png
 *   npx tsx scripts/draw.ts topics/cattle-drive/sheet.ts herd out.png 2.5   at 2.5 seconds
 *
 * The function is `(c: CanvasRenderingContext2D, t: number) => void`, in stage coordinates.
 * It runs inside the app's page, so the fonts and styles are the real ones.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [mod, name, outArg, tArg] = process.argv.slice(2);
if (!mod || !name) {
  console.error('Usage: npx tsx scripts/draw.ts <module.ts> <export> [out.png] [seconds]');
  process.exit(1);
}
const out = outArg ? resolve(outArg) : join(root, 'shots', 'draw', `${name}.png`);
mkdirSync(dirname(out), { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5197, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.goto(`${server.resolvedUrls!.local[0]}#/`);
await page.waitForFunction(() => !!window.__explainer);
await page.evaluate(
  async ([path, fn, t]) => {
    const m = await import(/* @vite-ignore */ `/${path}`);
    await document.fonts.ready;
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
    const cv = document.createElement('canvas');
    cv.width = 1600;
    cv.height = 900;
    cv.style.cssText = 'display:block;width:1600px;height:900px';
    document.body.appendChild(cv);
    const c = cv.getContext('2d')!;
    // twice: the first pass warms caches and asks for fonts, the second is the picture
    for (let pass = 0; pass < 2; pass++) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, 1600, 900);
      m[fn as string](c, Number(t));
      await document.fonts.ready;
    }
  },
  [mod, name, tArg ?? '0'],
);
await page.screenshot({ path: out });
await browser.close();
await server.close();
console.log(out);
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
process.exit(0);
