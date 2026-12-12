/**
 * The performance check: does every shot hold 60 frames a second?
 *
 *   npm run check:perf                      every shot of every topic, played in full
 *   npm run check:perf -- ai-chip           one topic
 *   npm run check:perf -- ai-chip 4.5       one shot
 *   npm run check:perf -- --seconds 4       only the first seconds of each shot (a quick look)
 *   npm run check:perf -- --throttle 4      as if the processor were four times slower
 *   npm run check:perf -- --software        with no graphics card at all (software rendering)
 *   npm run check:perf -- --selftest        prove that this check fails a slow shot
 *
 * Each shot is played the way a viewer gets it: entered from the shot before, in real time,
 * at laptop size (1600×900 with two device pixels per pixel, so a canvas scene fills its
 * largest allowed backing store). Two things are measured against the budget in
 * src/engine/budget.ts:
 *
 *   frames   the time between frames the browser actually produced. A frame later than
 *            25 ms was dropped; at most 1 in 50 may be.
 *   paint    for canvas scenes, how long the scene's own drawing took each frame: 95 in 100
 *            within 6 ms, none over 14 ms, and never slow enough to trip the governor.
 *
 * It runs headless on whatever machine you are on, so it is the reference laptop that
 * defines "a laptop", and it draws with the machine's graphics card, as a viewer's browser
 * does. (A headless browser draws in software unless told otherwise, which is several times
 * slower for large canvases and would measure the wrong thing.)
 *
 * `--throttle` and `--software` show how much room there is on a weaker machine. They report,
 * but only the plain run decides pass or fail.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { BUDGET } from '../src/engine/budget';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valueOf = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : undefined;
};
const seconds = valueOf('seconds');
const throttle = valueOf('throttle') ?? 1;
const selftest = args.includes('--selftest');
const software = args.includes('--software');
const informational = throttle !== 1 || software;
const [onlySlug, onlyShot] = args.filter((a, i) => !a.startsWith('--') && !['--seconds', '--throttle'].includes(args[i - 1]));

const server = await createServer({ root, logLevel: 'error', server: { port: 5200, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
// Ask for the real graphics card. If the machine has none, the browser falls back to software.
const browser = await chromium.launch({
  args: software ? [] : ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
});
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
if (throttle !== 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
await page.goto(`${base}#/`);
await page.waitForFunction(() => !!window.__explainer);
const topics = await page.evaluate(() => window.__explainer.topics());
const renderer = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl');
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  return String(ext ? gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown');
});
const inSoftware = /swiftshader|llvmpipe|software/i.test(renderer);
console.log(`Drawing with: ${renderer}${inSoftware ? '  (software rendering)' : ''}${throttle !== 1 ? `; processor slowed ${throttle}×` : ''}\n`);

interface Row {
  name: string;
  surface: string;
  frames: number;
  dropped: number;
  worstGap: number;
  paint95: number | null;
  paintWorst: number | null;
  quality: number;
  problems: string[];
}

const pct = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;

/** Play one shot from the shot before it and measure it for `forSeconds` (default: all of it). */
async function measure(p: Page, slug: string, id: string, forSeconds?: number): Promise<Row> {
  if (!(await p.evaluate(() => window.__explainer.state())) || !p.url().includes(`#/${slug}/`)) {
    await p.goto(`${base}#/${slug}/${id}?t=0`);
    await p.waitForFunction((want) => window.__explainer.state()?.id === want, id);
  }
  const state = (await p.evaluate((want) => window.__explainer.play(want), id))!;
  await p.evaluate(() => window.__explainer.paint(true));
  const span = Math.min(forSeconds ?? Infinity, state.duration + 0.4);
  // Passed as text: the build tool would otherwise rewrite the function in a way the page cannot run.
  const gaps = (await p.evaluate(`new Promise((done) => {
    const out = [];
    let last = performance.now();
    const end = last + ${span * 1000};
    const tick = (now) => {
      out.push(now - last);
      last = now;
      if (now < end) requestAnimationFrame(tick);
      else done(out);
    };
    requestAnimationFrame(tick);
  })`)) as number[];
  const after = (await p.evaluate(() => window.__explainer.state()))!;
  const paint = await p.evaluate(() => window.__explainer.paint());
  const g = gaps.slice(1); // the first gap includes the time it took to ask
  const dropped = g.filter((x) => x > BUDGET.droppedFrameMs).length;
  const row: Row = {
    name: `${slug} ${id}`,
    surface: after.surface,
    frames: g.length,
    dropped,
    worstGap: Math.max(0, ...g),
    paint95: null,
    paintWorst: null,
    quality: paint?.quality ?? 1,
    problems: [],
  };
  if (dropped / Math.max(1, g.length) > BUDGET.maxDroppedShare)
    row.problems.push(`${dropped} of ${g.length} frames dropped (${((100 * dropped) / g.length).toFixed(1)}%; the budget is ${BUDGET.maxDroppedShare * 100}%)`);
  if (paint && paint.samples.length) {
    const sorted = [...paint.samples].sort((a, b) => a - b);
    row.paint95 = pct(sorted, 0.95);
    row.paintWorst = sorted[sorted.length - 1];
    if (row.paint95 > BUDGET.paintMs) row.problems.push(`paints in ${row.paint95.toFixed(1)} ms (95th percentile; the budget is ${BUDGET.paintMs} ms)`);
    if (row.paintWorst > BUDGET.paintWorstMs) row.problems.push(`slowest frame took ${row.paintWorst.toFixed(1)} ms to paint (the limit is ${BUDGET.paintWorstMs} ms)`);
    if (paint.quality < 1) row.problems.push(`the governor cut its resolution to ${Math.round(paint.quality * 100)}%`);
  }
  return row;
}

const show = (r: Row) =>
  `${r.problems.length ? '✗' : '✓'} ${r.name.padEnd(22)} ${r.surface.padEnd(6)} ${String(r.frames).padStart(5)} frames, ${String(r.dropped).padStart(2)} dropped, worst gap ${r.worstGap.toFixed(0).padStart(3)} ms` +
  (r.paint95 === null ? '' : `, paint ${r.paint95.toFixed(1)} / ${r.paintWorst!.toFixed(1)} ms`);

let failed = 0;
if (selftest) {
  // A check that cannot fail checks nothing. Slow a canvas shot down on purpose and expect a failure.
  const slug = 'engine-selftest';
  const fine = await measure(page, slug, '1.4', 4);
  console.log(show(fine));
  await page.evaluate(() => window.__explainer.handicap(30));
  const slow = await measure(page, slug, '1.4', 4);
  await page.evaluate(() => window.__explainer.handicap(0));
  console.log(show(slow));
  for (const p of slow.problems) console.log(`    ${p}`);
  const caught = slow.problems.length >= 2 && slow.quality < 1 && fine.problems.length === 0;
  console.log(caught ? '\n✓ self-test: a shot made to paint in 30 ms a frame fails the check, and the governor steps in.' : '\n✗ self-test: the check did not catch a slow shot.');
  failed = caught ? 0 : 1;
} else {
  const rows: Row[] = [];
  for (const topic of topics) {
    if (onlySlug && topic.slug !== onlySlug) continue;
    for (const shot of topic.shots) {
      if (onlyShot && shot.id !== onlyShot) continue;
      const row = await measure(page, topic.slug, shot.id, seconds);
      rows.push(row);
      if (row.problems.length || row.surface === 'canvas' || onlyShot) {
        console.log(show(row));
        for (const p of row.problems) console.log(`    ${p}`);
      }
    }
  }
  const bad = rows.filter((r) => r.problems.length);
  const canvas = rows.filter((r) => r.surface === 'canvas');
  const frames = rows.reduce((n, r) => n + r.frames, 0);
  const dropped = rows.reduce((n, r) => n + r.dropped, 0);
  const slowest = [...rows].sort((a, b) => b.dropped / b.frames - a.dropped / a.frames)[0];
  console.log(
    `\n${rows.length} shot(s) (${canvas.length} on canvas), ${frames} frames, ${dropped} dropped` +
      (slowest && slowest.dropped ? `; most in ${slowest.name} (${slowest.dropped} of ${slowest.frames})` : '') +
      (informational ? '. A weaker machine than the reference: for information, not the budget' : '') +
      '.',
  );
  if (canvas.length) {
    const worst = [...canvas].sort((a, b) => b.paint95! - a.paint95!)[0];
    console.log(`Heaviest canvas shot: ${worst.name}, ${worst.paint95!.toFixed(1)} ms a frame (budget ${BUDGET.paintMs} ms).`);
  }
  console.log(bad.length ? `\n✗ ${bad.length} shot(s) cannot hold ${BUDGET.fps} frames a second.` : `\n✓ every shot holds ${BUDGET.fps} frames a second${seconds ? ` for its first ${seconds} s` : ''}.`);
  if (!software && inSoftware) console.log('Note: no graphics card was available, so this ran in software and is harsher than the budget intends.');
  failed = bad.length && !informational ? 1 : 0;
}

await browser.close();
await server.close();
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
process.exit(failed);
