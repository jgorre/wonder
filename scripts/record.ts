/**
 * Record a run of shots as they really play: in real time, entered one from the next, with
 * the real cuts and dissolves between them. For looking at motion and at the joins.
 *
 *   npx tsx scripts/record.ts ai-chip 1.1 1.7            shots 1.1 to 1.7, played through
 *   npx tsx scripts/record.ts ai-chip 1.1 1.7 --guess    use the touch moments on the way (drag, lock in)
 *   npx tsx scripts/record.ts ai-chip 1.4 1.5 --reduced  as someone who asked for reduced motion
 *
 * Writes to shots/rec/ (not committed): a .webm of the whole run, and one contact sheet of
 * the joins: for each cut, the last frame before it and the frames just after.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const [slug, first, last] = args.filter((a) => !a.startsWith('--'));
if (!slug || !first) {
  console.error('Usage: npx tsx scripts/record.ts <slug> <first shot> [last shot] [--guess] [--reduced]');
  process.exit(1);
}
const guess = args.includes('--guess');
const out = join(root, 'shots', 'rec');
const tmp = join(out, '_tmp');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5194, hmr: false, watch: null } });
await server.listen();
// (drawn with the graphics card, as a viewer's browser does: software rendering would stutter)
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: args.includes('--reduced') ? 'reduce' : 'no-preference',
  recordVideo: { dir: tmp, size: { width: 1600, height: 900 } },
});
const page = await context.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${server.resolvedUrls!.local[0]}#/${slug}/${first}`);
await page.waitForFunction(() => !!window.__explainer?.state());

const state = () => page.evaluate(() => window.__explainer.state()!);
const joins: string[] = [];
const snap = async (name: string) => {
  const file = join(tmp, `${name}.png`);
  await page.screenshot({ path: file });
  joins.push(file);
};
for (;;) {
  const s = await state();
  if (guess && (await page.locator('.kit-slider-handle').count())) {
    // use the touch moment the way a viewer would: drag the bead, then lock in
    await page.waitForTimeout(1800);
    const box = (await page.locator('.kit-slider-handle').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 140, box.y + box.height / 2, { steps: 30 });
    await page.mouse.move(box.x - 60, box.y + box.height / 2, { steps: 40 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await page.locator('.kit-button').click();
    await page.waitForTimeout(3200);
  } else {
    await page.waitForFunction((id) => {
      const now = window.__explainer.state();
      return !!now && now.id === id && now.ready;
    }, s.id, { timeout: 60000 });
    await page.waitForTimeout(600);
  }
  if (s.id === (last ?? first)) break;
  await snap(`${s.id}-a-before`);
  await page.keyboard.press('ArrowRight');
  for (const [i, wait] of [60, 140, 300, 600].entries()) {
    await page.waitForTimeout(i === 0 ? wait : wait - [60, 140, 300, 600][i - 1]);
    await snap(`${s.id}-b-after-${wait}ms`);
  }
}
await context.close();
await browser.close();
await server.close();

const name = `${slug}-${first}${last ? `-${last}` : ''}${guess ? '-guess' : ''}${args.includes('--reduced') ? '-reduced' : ''}`;
const video = readdirSync(tmp).find((f) => f.endsWith('.webm'));
if (video) renameSync(join(tmp, video), join(out, `${name}.webm`));
if (joins.length) execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), join(out, `${name}-joins.jpg`), '5', '2400', ...joins], { stdio: 'inherit' });
rmSync(tmp, { recursive: true, force: true });
console.log(`recording: ${join(out, `${name}.webm`)}`);
if (joins.length) console.log(`joins:     ${join(out, `${name}-joins.jpg`)}`);
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
