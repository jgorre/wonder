/**
 * Export the style spike for review without running anything: stills and short recordings
 * of every direction's version of every shot, into docs/style-spike/.
 *
 *   npm run spike:export              everything
 *   npm run spike:export -- --stills  pictures only
 *   npm run spike:export -- --video   recordings only
 *
 * Recordings are made frame by frame (each frame is a pure function of time), so they are
 * exact and repeatable, and encoded with the ffmpeg that ships with Playwright.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const wantStills = !args.includes('--video');
const wantVideo = !args.includes('--stills');
const out = join(root, 'docs', 'style-spike');
const tmp = join(root, 'shots', 'spike', '_export');
mkdirSync(join(out, 'stills'), { recursive: true });
mkdirSync(join(out, 'video'), { recursive: true });
mkdirSync(tmp, { recursive: true });

/** The moments that show each shot's beats. The last one is the hero still. */
const MOMENTS: Record<string, number[]> = {
  '1.3': [0.4, 3.0, 6.0, 10.8],
  '4.5': [3.6, 6.5, 9.4, 20.4],
  '5.3': [4.4, 8.0, 12.0, 17.0],
};
const FPS = 30;
const VIDEO = { width: 1280, height: 720 };

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const errors: string[] = [];

async function open(width: number, height: number, hash = '#/spike') {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}${hash}`);
  await page.waitForFunction(() => window.__spike?.ready());
  return { context, page };
}

if (wantStills) {
  const { context, page } = await open(1600, 900);
  const list = await page.evaluate(() => window.__spike.list());
  const dirs = [...new Set(list.map((l) => l.direction))];
  for (const shot of Object.keys(MOMENTS)) {
    const cells: string[] = [];
    for (const t of MOMENTS[shot]) {
      for (const d of dirs) {
        await page.evaluate(([dir, s]) => window.__spike.solo(dir, s), [d, shot]);
        await page.evaluate((x) => window.__spike.seek(x), t);
        const hero = t === MOMENTS[shot][MOMENTS[shot].length - 1];
        const file = hero ? join(out, 'stills', `${d}-${shot}.jpg`) : join(tmp, `${d}-${shot}-${t}.jpg`);
        await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
        cells.push(file);
      }
    }
    const sheet = join(out, `compare-${shot}.jpg`);
    execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), sheet, String(dirs.length), '2400', '--plain', ...cells], { stdio: 'inherit' });
    console.log(`stills: ${shot}`);
  }
  // What each direction costs to paint, per frame, across the whole of each shot.
  console.log('\n| Paint cost (ms per frame, typical / worst) | 1.3 | 4.5 | 5.3 |\n| --- | --- | --- | --- |');
  for (const d of dirs) {
    const row: string[] = [];
    for (const shot of Object.keys(MOMENTS)) {
      const duration = await page.evaluate(([dir, s]) => window.__spike.solo(dir, s), [d, shot]);
      const ms: number[] = [];
      for (let i = 0; i <= 40; i++) {
        await page.evaluate((x) => window.__spike.seek(x), (duration * i) / 40);
        ms.push(await page.evaluate((dir) => window.__spike.cost().find((c) => c.direction === dir)?.last ?? 0, d));
      }
      ms.sort((a, b) => a - b);
      row.push(`${ms[20].toFixed(1)} / ${ms[40].toFixed(1)}`);
    }
    console.log(`| ${list.find((l) => l.direction === d)!.letter} · ${list.find((l) => l.direction === d)!.name} | ${row.join(' | ')} |`);
  }
  console.log('');
  await context.close();
  // the page itself
  const p2 = await open(1600, 1000);
  await p2.page.evaluate(() => window.__spike.page('4.5', 9.4));
  await p2.page.screenshot({ path: join(out, 'comparison-page.jpg'), type: 'jpeg', quality: 84 });
  await p2.context.close();
}

if (wantVideo) {
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const alt = join(homedir(), '.cache', 'ms-playwright');
  const home = existsSync(cache) ? cache : alt;
  const dir = readdirSync(home).filter((n) => n.startsWith('ffmpeg')).sort().pop();
  if (!dir) throw new Error('No ffmpeg found: run `npx playwright install ffmpeg`.');
  const ffmpeg = join(home, dir, readdirSync(join(home, dir)).find((n) => n.startsWith('ffmpeg'))!);

  const { context, page } = await open(VIDEO.width, VIDEO.height);
  const cdp = await context.newCDPSession(page);
  const list = await page.evaluate(() => window.__spike.list());
  for (const item of list) {
    const duration = await page.evaluate(([d, s]) => window.__spike.solo(d, s), [item.direction, item.shot]);
    const file = join(out, 'video', `${item.direction}-${item.shot}.webm`);
    const enc = spawn(
      ffmpeg,
      ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
        '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '36', '-b:v', '1500k', '-deadline', 'good', '-cpu-used', '3', '-row-mt', '1', '-g', '90', file],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const finished = new Promise<void>((res, rej) => enc.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)))));
    // hold the last frame for a second so the ending can be read
    const frames = Math.ceil(duration * FPS) + FPS;
    for (let f = 0; f < frames; f++) {
      await page.evaluate((x) => window.__spike.seek(x), Math.min(duration, f / FPS));
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      if (!enc.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => enc.stdin.once('drain', r));
    }
    enc.stdin.end();
    await finished;
    console.log(`video: ${item.direction} ${item.shot}  ${(statSync(file).size / 1e6).toFixed(2)} MB`);
  }
  await context.close();
}

await browser.close();
await server.close();
rmSync(tmp, { recursive: true, force: true });
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
