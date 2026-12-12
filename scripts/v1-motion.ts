/**
 * Screenshot loop and export for the v1 motion test (#/v1-motion, and the "v1 motion" tab).
 *
 *   npm run v1:motion                 key moments of both shots, into shots/v1/motion/ (not committed)
 *   npm run v1:motion -- 2.4          one shot
 *   npm run v1:motion -- 2.4 --at 6.1,6.3,6.5     other moments
 *   npm run v1:motion -- --export     key moments, the tab, and a recording of each shot,
 *                                     into docs/style-spike/v1/motion/ (recordings are not committed)
 *
 * Every frame is the real player frozen at a moment, so stills and recordings are exact and
 * repeatable. Recordings are encoded with the ffmpeg that ships with Playwright.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const exporting = args.includes('--export');
const atAt = args.indexOf('--at');
const only = args.find((a, i) => !a.startsWith('--') && (atAt < 0 || i !== atAt + 1));
const SLUG = 'v1-motion';
/** The moments that show each shot's beats. */
const MOMENTS: Record<string, number[]> = { '2.4': [2.6, 6.3, 7.1, 9.25], '6.3': [2.6, 4.2, 6.4, 10.8] };
const FPS = 30;
const out = exporting ? join(root, 'docs', 'style-spike', 'v1', 'motion') : join(root, 'shots', 'v1', 'motion');
mkdirSync(out, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5196, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const errors: string[] = [];
const open = async (width: number, height: number, hash: string) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${base}${hash}`);
  return { context, page };
};

const ids = Object.keys(MOMENTS).filter((id) => !only || id === only);
{
  const { context, page } = await open(1600, 900, `#/${SLUG}/${ids[0]}?t=0`);
  await page.waitForFunction(() => !!window.__explainer?.state());
  await page.evaluate(() => document.fonts.ready);
  for (const id of ids) {
    const moments = atAt >= 0 ? args[atAt + 1].split(',').map(Number) : MOMENTS[id];
    for (const t of moments) {
      await page.evaluate(([shot, at]) => window.__explainer.freeze(shot as string, at as number), [id, t]);
      const file = join(out, `${id}-${t.toFixed(2).replace(/\.?0+$/, '')}s.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
      console.log(file);
    }
  }
  await context.close();
}

if (exporting) {
  // the tab, as a visitor sees it
  const tab = await open(1720, 1000, '#/spike?shot=motion&t=9.25');
  await tab.page.waitForFunction(() => window.__spike?.ready());
  await tab.page.waitForTimeout(1500);
  await tab.page.screenshot({ path: join(out, 'tab.jpg'), type: 'jpeg', quality: 86, fullPage: true });
  await tab.context.close();

  // a recording of each shot, frame by frame
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const home = existsSync(cache) ? cache : join(homedir(), '.cache', 'ms-playwright');
  const dir = readdirSync(home).filter((n) => n.startsWith('ffmpeg')).sort().pop();
  if (!dir) throw new Error('No ffmpeg found: run `npx playwright install ffmpeg`.');
  const ffmpeg = join(home, dir, readdirSync(join(home, dir)).find((n) => n.startsWith('ffmpeg'))!);
  const { context, page } = await open(1280, 720, `#/${SLUG}/${ids[0]}?t=0`);
  await page.waitForFunction(() => !!window.__explainer?.state());
  await page.evaluate(() => document.fonts.ready);
  const cdp = await context.newCDPSession(page);
  for (const id of ids) {
    const duration = (await page.evaluate((shot) => window.__explainer.freeze(shot, 0), id))!.duration;
    const file = join(out, `${id}.webm`);
    const enc = spawn(
      ffmpeg,
      ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
        '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '34', '-b:v', '2000k', '-deadline', 'good', '-cpu-used', '3', '-row-mt', '1', '-g', '90', file],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const finished = new Promise<void>((res, rej) => enc.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)))));
    // hold the last frame for a second so the ending can be read
    const frames = Math.ceil(duration * FPS) + FPS;
    for (let f = 0; f < frames; f++) {
      await page.evaluate(([shot, at]) => window.__explainer.freeze(shot as string, at as number), [id, Math.min(duration, f / FPS)]);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      if (!enc.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => enc.stdin.once('drain', r));
    }
    enc.stdin.end();
    await finished;
    console.log(`${file}  ${(statSync(file).size / 1e6).toFixed(2)} MB`);
  }
  await context.close();
}

await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
