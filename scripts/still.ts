/**
 * Stills: freeze shots at chosen moments and save each as a picture.
 *
 *   npx tsx scripts/still.ts <slug> 4.5@2 4.5@8.5 4.6@1.52 [--out dir] [--size 1600] [--png]
 *
 * Each `<shot>@<seconds>` is the real player frozen at that moment of that shot (as
 * scripts/motion.ts freezes it), with its words up. One server and one browser for the whole
 * list, so a dozen stills take a few seconds: this is the screenshot loop for a shot in the
 * making. Writes <shot>@<seconds>.jpg into shots/still/ (not committed) unless told otherwise.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flags = ['--out', '--size'];
const [slug, ...wants] = args.filter((a, i) => !a.startsWith('--') && !flags.includes(args[i - 1]));
if (!slug || !wants.length) {
  console.error('Usage: npx tsx scripts/still.ts <slug> <shot>@<seconds> ... [--out dir] [--size 1600] [--png]');
  process.exit(1);
}
const out = resolve(opt('out') ?? join(root, 'shots', 'still'));
const width = Number(opt('size') ?? 1600);
const png = args.includes('--png');
mkdirSync(out, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5196, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
const first = wants[0].split('@')[0];
await page.goto(`${server.resolvedUrls!.local[0]}?sound=off#/${slug}/${first}?t=0`);
await page.waitForFunction((id) => window.__explainer?.state()?.id === id, first);
await page.evaluate(() => document.fonts.ready);
for (const want of wants) {
  const [shot, at] = want.split('@');
  const t = Number(at ?? 0);
  await page.evaluate(([id, s]) => window.__explainer.freeze(id as string, s as number), [shot, t]);
  await page.evaluate((s) => window.__explainer.hold(s, s), t);
  const file = join(out, `${shot}@${at ?? 0}.${png ? 'png' : 'jpg'}`);
  await page.screenshot(png ? { path: file } : { path: file, type: 'jpeg', quality: 92 });
  console.log(file);
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
