/**
 * Put several pictures on one sheet, to look at many frames at once.
 *
 *   npx tsx scripts/montage.ts <out.png> <cols> <width> <image...>
 *
 * Each image is captioned with its file name. `width` is the sheet's width in pixels.
 */
import { rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const [out, colsArg, widthArg, ...images] = process.argv.slice(2);
if (!out || !images.length) {
  console.error('Usage: npx tsx scripts/montage.ts <out.png> <cols> <width> <image...>');
  process.exit(1);
}
const cols = Number(colsArg);
const width = Number(widthArg);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 600 } });
const cells = images
  .map((f) => `<figure><img src="file://${resolve(f)}"><figcaption>${basename(f).replace(/\.png$/, '')}</figcaption></figure>`)
  .join('');
// Written to disk and opened as a file: a blank page is not allowed to load local images.
const sheet = resolve(out) + '.html';
writeFileSync(
  sheet,
  `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000;font:13px ui-monospace,monospace}
.grid{display:grid;grid-template-columns:repeat(${cols},1fr);gap:3px;padding:3px}
figure{margin:0;position:relative}img{width:100%;display:block}
figcaption{position:absolute;left:0;top:0;background:rgba(0,0,0,.8);color:#9fe6b0;padding:1px 6px}</style><div class="grid">${cells}</div>`,
);
await page.goto(`file://${sheet}`);
await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
await page.screenshot({ path: out, fullPage: true });
rmSync(sheet);
await browser.close();
