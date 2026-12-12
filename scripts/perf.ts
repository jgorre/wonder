/**
 * Smoothness check: plays the start of every shot in a real browser and measures the time
 * between frames. Lists any shot that cannot hold 60 frames a second.
 *
 *   npx tsx scripts/perf.ts [slug] [--seconds 3]
 *
 * Headless and unthrottled, so treat the numbers as relative: a shot that is slow here will be
 * slower on a phone.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const at = args.indexOf('--seconds');
const seconds = at >= 0 ? Number(args[at + 1]) : 3;
const only = args.find((a, i) => !a.startsWith('--') && i !== at + 1);

const server = await createServer({ root, logLevel: 'error', server: { port: 5200, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${base}#/`);
await page.waitForFunction(() => !!window.__explainer);
const topics = await page.evaluate(() => window.__explainer.topics());
const rows: { name: string; p95: number; worst: number; slow: number }[] = [];
for (const topic of topics) {
  if (only && topic.slug !== only) continue;
  for (const shot of topic.shots) {
    await page.goto(`${base}#/${topic.slug}/${shot.id}`);
    await page.waitForFunction((id) => window.__explainer.state()?.id === id, shot.id);
    // Passed as text: the build tool would otherwise rewrite the function in a way the page cannot run.
    const gaps = (await page.evaluate(`new Promise((done) => {
      const out = [];
      let last = performance.now();
      const end = last + ${seconds * 1000};
      const tick = (now) => {
        out.push(now - last);
        last = now;
        if (now < end) requestAnimationFrame(tick);
        else done(out);
      };
      requestAnimationFrame(tick);
    })`)) as number[];
    const sorted = gaps.slice(5).sort((a, b) => a - b); // the first frames include page start-up
    rows.push({
      name: `${topic.slug} ${shot.id}`,
      p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
      worst: sorted[sorted.length - 1] ?? 0,
      slow: sorted.filter((g) => g > 20).length,
    });
  }
}
await browser.close();
await server.close();
const bad = rows.filter((r) => r.p95 > 20);
for (const r of rows.sort((a, b) => b.p95 - a.p95).slice(0, 8))
  console.log(`${r.name.padEnd(14)} 95% of frames within ${r.p95.toFixed(1)} ms, worst ${r.worst.toFixed(0)} ms, ${r.slow} slow frame(s)`);
console.log(bad.length ? `\n${bad.length} shot(s) cannot hold 60 frames a second.` : `\n✓ ${rows.length} shots: all hold 60 frames a second for their first ${seconds} s.`);
