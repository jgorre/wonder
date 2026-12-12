/**
 * Read, then watch: proves that in beats no sentence is ever on screen while the picture
 * makes a move, and that there is never more than one sentence up.
 *
 *   npm run check:beats                 every shot that plays in beats
 *   npm run check:beats ai-chip 1.2     one shot
 *   npm run check:beats -- --sheet      also write a timeline picture of each shot to shots/beats/
 *
 * How: each shot is stepped through its whole timeline a tenth of a second at a time, with
 * the film's clock held still. Idle motion (the air drifting, the camera breathing, switches
 * flickering) runs on the film's clock, so with that clock stopped the only thing that can
 * change between two steps is the shot's own motion. At every step it photographs the picture
 * (everything above the words) and asks which sentences are up. The rule: whenever a sentence
 * is up, in either of two neighbouring steps, the two photographs must be the same picture.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const [onlySlug, onlyShot] = argv.filter((a) => !a.startsWith('--'));
const sheet = argv.includes('--sheet');

const STEP = 0.1;
/** The film clock is held here: any moment will do, as long as it is the same one throughout. */
const FILM = 40;
/** Two photographs are the same picture if no more than this share of their pixels differ at all visibly. */
const SAME = 0.0005;
const VIEW = { width: 960, height: 540 };
/** The picture: everything above the words (SAFE_H = 640 of 900). */
const CLIP = { x: 0, y: 0, width: VIEW.width, height: Math.round((VIEW.height * 600) / 900) };

const server = await createServer({ root, logLevel: 'error', server: { port: 5193, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${server.resolvedUrls!.local[0]}?captions=new#/`);
await page.waitForFunction(() => !!window.__explainer);
const topics = await page.evaluate(() => window.__explainer.topics());

/** The share of pixels that differ visibly between two photographs. */
function moved(a: PNG, b: PNG): number {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 18) n++;
  }
  return n / (a.data.length / 4);
}

let failures = 0;
let checked = 0;
for (const topic of topics) {
  if (onlySlug && topic.slug !== onlySlug) continue;
  for (const shot of topic.shots) {
    if (onlyShot && shot.id !== onlyShot) continue;
    await page.goto(`${server.resolvedUrls!.local[0]}?captions=new#/${topic.slug}/${shot.id}?t=0`);
    await page.waitForFunction((id) => window.__explainer?.state()?.id === id, shot.id);
    await page.evaluate(() => document.fonts.ready);
    const first = await page.evaluate(() => window.__explainer.state()!);
    if (first.captions !== 'beats' || !first.beats) continue;
    checked++;

    const samples: { t: number; showing: number[]; png: PNG }[] = [];
    for (let t = 0; t <= first.duration + 1e-6; t += STEP) {
      const showing = await page.evaluate(
        ([time, film]) => {
          window.__explainer.hold(time, film);
          return window.__explainer.state()!.showing;
        },
        [t, FILM],
      );
      samples.push({ t, showing, png: PNG.sync.read(await page.screenshot({ clip: CLIP })) });
    }

    const problems: string[] = [];
    const motion: number[] = [0];
    let together = 0;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      const d = moved(a.png, b.png);
      motion.push(d);
      if (b.showing.length > 1) problems.push(`${b.t.toFixed(1)} s: ${b.showing.length} sentences on screen at once`);
      if ((a.showing.length || b.showing.length) && d > SAME) {
        together++;
        if (together <= 6) problems.push(`${a.t.toFixed(1)}–${b.t.toFixed(1)} s: the picture moves (${(d * 100).toFixed(2)}% of it) while sentence ${[...new Set([...a.showing, ...b.showing])].map((k) => k + 1).join(', ')} is up`);
      }
    }
    // every sentence must have had its time, alone
    first.beats.forEach((beat, k) => {
      const seen = samples.filter((s) => s.showing.includes(k)).length * STEP;
      if (seen < beat.until - beat.at - 0.3) problems.push(`sentence ${k + 1} is up for only ${seen.toFixed(1)} s of its ${(beat.until - beat.at).toFixed(1)} s`);
    });

    const reading = samples.filter((s) => s.showing.length).length * STEP;
    const moving = motion.filter((d) => d > SAME).length * STEP;
    if (problems.length) {
      failures++;
      console.error(`✗ ${topic.slug} ${shot.id}: ${together} step(s) where a sentence and a move overlap`);
      for (const p of problems) console.error(`    ${p}`);
    } else {
      console.log(`✓ ${topic.slug} ${shot.id}: ${first.duration.toFixed(1)} s, ${first.beats.length} sentence(s); reading ${reading.toFixed(1)} s, moving ${moving.toFixed(1)} s, never both`);
    }

    if (sheet) {
      // a timeline: one column a step; the top band is white where a sentence is up, the
      // bottom band is as bright as the picture is moving
      const W = samples.length * 6;
      const img = new PNG({ width: W, height: 60 });
      for (let i = 0; i < samples.length; i++) {
        const m = Math.min(255, Math.round(40 + 215 * Math.min(1, Math.sqrt(motion[i] * 40))));
        for (let x = i * 6; x < i * 6 + 5; x++) {
          for (let y = 0; y < 60; y++) {
            const o = (y * W + x) * 4;
            const top = y < 28;
            const on = top ? samples[i].showing.length > 0 : motion[i] > SAME;
            const v = top ? (on ? 255 : 30) : on ? m : 30;
            img.data[o] = top ? v : on ? 150 : 30;
            img.data[o + 1] = top ? v : on ? 130 : 30;
            img.data[o + 2] = v;
            img.data[o + 3] = 255;
          }
        }
      }
      const out = join(root, 'shots', 'beats');
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, `${topic.slug}-${shot.id}.png`), PNG.sync.write(img));
    }
  }
}

await browser.close();
await server.close();
if (errors.length) {
  failures++;
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
}
if (!checked) console.log('No shot plays in beats.');
console.log(failures ? `\n${failures} shot(s) break "read, then watch".` : `\nAll good: in ${checked} shot(s), no sentence is ever up while the picture makes its move.`);
process.exit(failures ? 1 : 0);
