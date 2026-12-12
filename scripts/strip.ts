/**
 * Look at motion: a strip of frames from one shot, evenly spaced between two moments, on one sheet.
 *
 *   npx tsx scripts/strip.ts ai-chip 1.2 --from 2 --to 4.5 --n 12      twelve frames, 2 s to 4.5 s
 *   npx tsx scripts/strip.ts ai-chip 1.2                               twelve frames across the whole shot
 *   npx tsx scripts/strip.ts ai-chip 1.2 --at 3.1                      one frame, full size
 *   npx tsx scripts/strip.ts ai-chip 1.5 --demo 1                      with its touch moment in use
 *   ... --cols 4   --mobile   --landscape   --reduced   --nohud
 *
 * Every frame is the real player frozen at that moment (so it is exact and repeatable).
 * Pictures land in shots/strip/ (not committed).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const VALUED = ['--from', '--to', '--n', '--at', '--cols', '--demo'];
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const [slug, shot] = args.filter((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
if (!slug || !shot) {
  console.error('Usage: npx tsx scripts/strip.ts <slug> <shot> [--from s] [--to s] [--n frames] [--at s] [--demo p] [--mobile] [--landscape] [--reduced] [--nohud]');
  process.exit(1);
}
const mobile = args.includes('--mobile');
const landscape = args.includes('--landscape');
const server = await createServer({ root, logLevel: 'error', server: { port: 5195, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : landscape ? { width: 844, height: 390 } : { width: 1600, height: 900 },
  deviceScaleFactor: mobile || landscape ? 2 : 1,
  hasTouch: mobile || landscape,
  isMobile: mobile || landscape,
  reducedMotion: args.includes('--reduced') ? 'reduce' : 'no-preference',
});
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${server.resolvedUrls!.local[0]}#/${slug}/${shot}?t=0${args.includes('--nohud') ? '&hud=0' : ''}`);
await page.waitForFunction(() => !!window.__explainer?.state());
await page.evaluate(() => document.fonts.ready);
const duration = (await page.evaluate((id) => window.__explainer.freeze(id, 0), shot))!.duration;
const at = opt('at');
const n = at ? 1 : Number(opt('n') ?? 12);
const from = Number(opt('from') ?? 0);
const to = Math.min(duration, Number(opt('to') ?? duration));
const out = join(root, 'shots', 'strip');
mkdirSync(out, { recursive: true });
const files: string[] = [];
for (let i = 0; i < n; i++) {
  const t = at ? Number(at) : n === 1 ? from : from + ((to - from) * i) / (n - 1);
  await page.evaluate(([id, time]) => window.__explainer.freeze(id as string, time as number), [shot, t]);
  const demo = opt('demo');
  if (demo !== undefined) {
    await page.evaluate((p) => window.__explainer.demo(p), Number(demo));
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const file = join(out, `${shot}-${t.toFixed(2)}s.png`);
  await page.screenshot({ path: file });
  files.push(file);
}
await browser.close();
await server.close();
if (n > 1) {
  const cols = Number(opt('cols') ?? (mobile ? 6 : 4));
  const sheet = join(out, `_${slug}-${shot}${mobile ? '-mobile' : ''}${landscape ? '-landscape' : ''}.jpg`);
  execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), sheet, String(cols), mobile ? '1500' : '2000', ...files], { stdio: 'inherit' });
  console.log(`sheet: ${sheet}  (${duration.toFixed(1)} s shot)`);
} else console.log(`${files[0]}  (${duration.toFixed(1)} s shot)`);
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
