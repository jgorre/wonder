/**
 * Flash check: measures the rendered frames and fails if any shot flashes too fast.
 *
 *   npm run check:flash                  (every shot of every topic, normal motion)
 *   npm run check:flash ai-chip 4.5      (one shot)
 *   npm run check:flash -- --reduced     (the same, with reduced motion switched on)
 *
 * The rule (WCAG 2.3.1): no more than three flashes in any one second. A flash is a pair
 * of opposing changes in relative luminance of 10% or more of full white, where the darker
 * state is below 0.80. The standard exempts small areas; we only use a much smaller
 * allowance (a few cells), because the stage can fill a large screen.
 *
 * How: every shot is frozen at 30 moments per second and photographed small. The frame is
 * divided into 50x50 px cells of the 1600x900 stage. Each cell's luminance is followed
 * through time and its flashes are counted. A shot fails if, inside any one second, the
 * cells holding more than three flashes add up to more than `AREA_CELLS` cells.
 *
 * It takes about as long as watching the topic, so it is not part of `npm run check`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type CDPSession } from '@playwright/test';
import { PNG } from 'pngjs';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const reduced = args.includes('--reduced');
const spike = args.includes('--spike');
const [onlySlug, onlyShot] = args.filter((a) => !a.startsWith('--'));

const FPS = 30;
// The style spike paints a full-size canvas every frame, which is slow to read back. Its painters
// are resolution-independent, so it is checked at half size: the same picture, the same cells.
const VIEW = spike ? { width: 800, height: 450 } : { width: 1600, height: 900 };
// One cell is 50 px of the stage. The spike is sampled twice as finely (10 px a cell), because
// halftone dots alias badly when a cell is averaged from only 25 samples.
const CELL = spike ? 10 : 5;
const SWING = 0.1;
const MAX_FLASHES = 3;
/**
 * Small things may twinkle (a blinking dot, a few die cells). 2 cells = 5,000 px² of the
 * stage, about a tenth of the area the standard itself allows at a normal viewing distance.
 */
const AREA_CELLS = 2;

const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const LIN = Array.from({ length: 256 }, (_, v) => lin(v));

/** Mean relative luminance of every cell of one small frame. */
function cellLuminance(png: PNG): Float32Array {
  const cols = Math.floor(png.width / CELL);
  const rows = Math.floor(png.height / CELL);
  const out = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let y = r * CELL; y < (r + 1) * CELL; y++)
        for (let x = c * CELL; x < (c + 1) * CELL; x++) {
          const i = (y * png.width + x) * 4;
          sum += 0.2126 * LIN[png.data[i]] + 0.7152 * LIN[png.data[i + 1]] + 0.0722 * LIN[png.data[i + 2]];
        }
      out[r * cols + c] = sum / (CELL * CELL);
    }
  return out;
}

/**
 * Times of one cell's significant luminance changes: each is a rise or fall of SWING or
 * more from the last turning point, in the opposite direction to the one before it. Two
 * of them make one flash ("a pair of opposing changes").
 */
function changeTimes(series: number[], dt: number): number[] {
  const out: number[] = [];
  let dir = 0;
  let ext = series[0]; // the extreme reached since the last change
  for (let i = 1; i < series.length; i++) {
    const v = series[i];
    if (dir === 0) {
      if (Math.abs(v - ext) >= SWING && Math.min(v, ext) < 0.8) {
        dir = v > ext ? 1 : -1;
        out.push(i * dt);
        ext = v;
      }
    } else if (dir === 1) {
      if (v > ext) ext = v;
      else if (ext - v >= SWING && v < 0.8) {
        out.push(i * dt);
        dir = -1;
        ext = v;
      }
    } else {
      if (v < ext) ext = v;
      else if (v - ext >= SWING && ext < 0.8) {
        out.push(i * dt);
        dir = 1;
        ext = v;
      }
    }
  }
  return out;
}

const server = await createServer({ root, logLevel: 'error', server: { port: 5197, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: VIEW,
  deviceScaleFactor: 1,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
});
const page = await context.newPage();
const cdp: CDPSession = await context.newCDPSession(page);

const grab = async () => {
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, ...VIEW, scale: (32 * CELL) / VIEW.width },
  });
  return cellLuminance(PNG.sync.read(Buffer.from(data, 'base64')));
};

interface Target {
  name: string;
  open(): Promise<number>; // returns the duration in seconds
  seek(t: number): Promise<void>;
}

const targets: Target[] = [];
if (spike) {
  // The style spike: every direction's version of every shot.
  await page.goto(`${base}#/spike`);
  await page.waitForFunction(() => window.__spike?.ready());
  for (const item of await page.evaluate(() => window.__spike.list())) {
    if (onlySlug && item.direction !== onlySlug) continue;
    if (onlyShot && item.shot !== onlyShot) continue;
    targets.push({
      name: `spike ${item.name} ${item.shot}`,
      open: () => page.evaluate(([d, sh]) => window.__spike.solo(d, sh), [item.direction, item.shot]),
      seek: (t) => page.evaluate((at) => window.__spike.seek(at), t),
    });
  }
} else {
  await page.goto(`${base}#/`);
  await page.waitForFunction(() => !!window.__explainer);
  const topics = await page.evaluate(() => window.__explainer.topics());
  for (const topic of topics) {
    if (onlySlug && topic.slug !== onlySlug) continue;
    for (const shot of topic.shots) {
      if (onlyShot && shot.id !== onlyShot) continue;
      targets.push({
        name: `${topic.slug} ${shot.id}`,
        open: async () => {
          await page.goto(`${base}#/${topic.slug}/${shot.id}?t=0`);
          await page.waitForFunction((id) => window.__explainer.state()?.id === id, shot.id);
          return (await page.evaluate(() => window.__explainer.state()!)).duration;
        },
        seek: async (t) => {
          await page.evaluate(([id, at]) => window.__explainer.freeze(id as string, at as number), [shot.id, t]);
        },
      });
    }
  }
}

let failures = 0;
let worstOverall = 0;
const started = Date.now();
for (const target of targets) {
  const duration = await target.open();
  const frames = Math.max(2, Math.ceil(duration * FPS) + 1);
  const series: number[][] = [];
  for (let f = 0; f < frames; f++) {
    await target.seek(Math.min(duration, f / FPS));
    const cells = await grab();
    if (f === 0) for (let c = 0; c < cells.length; c++) series.push([]);
    for (let c = 0; c < cells.length; c++) series[c].push(cells[c]);
  }
  // For every one-second window, how many cells hold more than MAX_FLASHES flashes.
  const perCell = series.map((s) => changeTimes(s, 1 / FPS));
  let worstCells = 0;
  let worstAt = 0;
  let mostInOneCell = 0;
  let busiest = 0;
  let busiestAt = 0;
  for (let t = 0; t <= duration; t += 1 / FPS) {
    let cells = 0;
    perCell.forEach((times, c) => {
      const n = Math.floor(times.filter((x) => x >= t && x < t + 1).length / 2);
      if (n > mostInOneCell) {
        mostInOneCell = n;
        busiest = c;
        busiestAt = t;
      }
      if (n > MAX_FLASHES) cells++;
    });
    if (cells > worstCells) {
      worstCells = cells;
      worstAt = t;
    }
  }
  if (args.includes('--trace')) {
    // The busiest cell's luminance, frame by frame, around the worst moment: what is actually flashing.
    const from = Math.max(0, Math.round((busiestAt - 0.2) * FPS));
    const to = Math.min(frames, from + Math.round(1.5 * FPS));
    console.log(`  cell ${busiest} from ${(from / FPS).toFixed(2)}s: ` + series[busiest].slice(from, to).map((v) => v.toFixed(2)).join(' '));
  }
  worstOverall = Math.max(worstOverall, mostInOneCell);
  const bad = worstCells > AREA_CELLS;
  if (bad) failures++;
  if (bad || onlyShot || spike || mostInOneCell > MAX_FLASHES)
    console.log(
      `${bad ? '✗' : '✓'} ${target.name}: at most ${mostInOneCell} flash(es) a second in any one cell` +
        (worstCells ? `; ${worstCells} cell(s) over the limit around ${worstAt.toFixed(1)}s` : '') +
        (mostInOneCell > MAX_FLASHES ? `; busiest cell at x ${(busiest % 32) * 50}, y ${Math.floor(busiest / 32) * 50}` : ''),
    );
}

const secs = ((Date.now() - started) / 1000).toFixed(0);
console.log(
  failures
    ? `\n${failures} shot(s) flash faster than three times a second over more than ${AREA_CELLS} cells.`
    : `\n✓ flash check${reduced ? ' (reduced motion)' : ''}: ${targets.length} shot(s), none over three flashes a second ` +
        `(busiest cell: ${worstOverall} a second). ${secs}s.`,
);
await browser.close();
await server.close();
process.exit(failures ? 1 : 0);
