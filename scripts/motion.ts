/**
 * Look at motion: capture a stretch of one shot frame by frame, at the film's own rate, and
 * write it as a short film and as contact sheets.
 *
 *   npx tsx scripts/motion.ts <slug> <shot> <from seconds> <for seconds> [--fps 60] [--out dir] [--name file] [--size 1280]
 *
 * Every frame is the real player frozen at that moment (so the capture is exact and repeatable,
 * and shows what the shot draws at each sixtieth of a second, not how fast this machine drew it:
 * for that, see `npm run check:perf`). Writes, into shots/motion/ unless told otherwise:
 *   <name>.mp4            the stretch at full rate (macOS: encoded by the system's own encoder)
 *   <name>-sheet-N.jpg    every frame in order, 24 to a sheet, to read left to right
 *   <name>-frames/        the frames themselves
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
const flags = ['--fps', '--out', '--name', '--size', '--every'];
const [slug, shot, fromArg, forArg] = args.filter((a, i) => !a.startsWith('--') && !flags.includes(args[i - 1]));
if (!slug || !shot || !fromArg || !forArg) {
  console.error('Usage: npx tsx scripts/motion.ts <slug> <shot> <from seconds> <for seconds> [--fps 60] [--out dir] [--name file] [--size 1280]');
  process.exit(1);
}
const fps = Number(opt('fps') ?? 60);
const from = Number(fromArg);
const count = Math.round(Number(forArg) * fps);
const out = resolve(opt('out') ?? join(root, 'shots', 'motion'));
const name = opt('name') ?? `${slug}-${shot}-${fromArg}s`;
const width = Number(opt('size') ?? 1280);
const height = Math.round((width * 9) / 16);
/** Contact sheets show every nth frame. */
const every = Number(opt('every') ?? 1);
const frames = join(out, `${name}-frames`);
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${server.resolvedUrls!.local[0]}?sound=off#/${slug}/${shot}?t=0`);
await page.waitForFunction((id) => window.__explainer?.state()?.id === id, shot);
await page.evaluate(() => document.fonts.ready);
await page.evaluate(([id, t]) => window.__explainer.freeze(id as string, t as number), [shot, from]);
const files: string[] = [];
for (let i = 0; i < count; i++) {
  const t = from + i / fps;
  await page.evaluate((at) => window.__explainer.hold(at, at), t);
  const file = join(frames, `${String(i).padStart(4, '0')}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 93 });
  files.push(file);
}
await browser.close();
await server.close();

// contact sheets: every frame, in order
const sheet = `
import sys
from PIL import Image, ImageDraw
files = sys.argv[4:]
out, name, every = sys.argv[1], sys.argv[2], int(sys.argv[3])
files = files[::every]
cols, rows, w = 6, 4, 400
h = w * 9 // 16
for n in range(0, len(files), cols * rows):
    part = files[n:n + cols * rows]
    im = Image.new('RGB', (cols * w, ((len(part) + cols - 1) // cols) * h), (0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, f in enumerate(part):
        x, y = (i % cols) * w, (i // cols) * h
        im.paste(Image.open(f).resize((w, h), Image.LANCZOS), (x, y))
        d.text((x + 6, y + 4), str((n + i) * every), fill=(255, 255, 255))
    im.save(f"{out}/{name}-sheet-{n // (cols * rows) + 1}.jpg", quality=88)
`;
writeFileSync(join(frames, '_sheet.py'), sheet);
execFileSync('python3', [join(frames, '_sheet.py'), out, name, String(every), ...files], { stdio: 'inherit' });
rmSync(join(frames, '_sheet.py'));

if (process.platform === 'darwin') {
  execFileSync('swift', [join(root, 'scripts', 'lib', 'frames-to-mp4.swift'), frames, join(out, `${name}.mp4`), String(fps)], { stdio: 'inherit' });
  console.log(join(out, `${name}.mp4`));
} else console.log('No film written: the encoder is the one macOS ships. The frames are in ' + frames);
console.log(`${count} frames at ${fps} a second, from ${from} s, in ${frames}`);
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
