/**
 * The screenshot loop: render shots and look at them.
 *
 *   npm run shots -- <slug>                  every shot at its end state, plus touch moments in use
 *   npm run shots -- <slug> 4.5              one shot
 *   npm run shots -- <slug> 4.5 --frames 6   six evenly spaced frames through the shot (to judge motion)
 *   npm run shots -- <slug> --frames 3       three frames of every shot
 *   npm run shots -- <slug> --chapter 4      only one chapter
 *   npm run shots -- <slug> 4.5 --live 8     play the shot in real time, entering from the shot
 *                                            before it, and take eight frames (transitions, loops)
 *   npm run shots -- <slug> --sheets         also write contact sheets (6 frames per image)
 *   npm run shots -- <slug> --mobile         capture at a phone-sized portrait viewport instead
 *
 * Output goes to shots/<slug>/ (git-ignored): PNGs, an index.html to browse them, and
 * timing.json with each shot's length and an estimate of a full click-through.
 *
 * It starts its own dev server, so nothing needs to be running.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const option = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--frames', '--chapter', '--live'].includes(args[i - 1])));
const [slug, onlyShot] = positional;
const frames = Number(option('frames') ?? 0);
const mobile = flag('mobile');
const live = Number(option('live') ?? 0);
const chapter = option('chapter');
const partial = !!onlyShot || !!chapter;

if (!slug) {
  console.error('Usage: npm run shots -- <slug> [shot] [--frames N] [--sheets] [--mobile]');
  process.exit(1);
}

/** Rough seconds a viewer spends on a touch moment, for the click-through estimate. */
const TOUCH_SECONDS: Record<string, number> = {
  'guess-reveal': 12,
  'hover-inspect': 25,
  scrubber: 18,
  zoom: 12,
  bespoke: 12,
};

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1600, height: 900 },
  deviceScaleFactor: mobile ? 2 : 1,
});
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

await page.goto(`${base}#/${slug}`);
await page.waitForFunction(() => !!window.__explainer?.state());
const topic = (await page.evaluate(() => window.__explainer.topics())).find((t) => t.slug === slug);
if (!topic) {
  console.error(`No topic "${slug}".`);
  process.exit(1);
}

const out = join(root, 'shots', slug + (mobile ? '-mobile' : ''));
if (!partial) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const shots = topic.shots.filter((s) => (!onlyShot || s.id === onlyShot) && (!chapter || s.id.startsWith(`${chapter}.`)));
if (!shots.length) {
  console.error(`No shot "${onlyShot}" in ${slug}.`);
  process.exit(1);
}

const files: { file: string; caption: string }[] = [];
const timing: { id: string; seconds: number; touch: string | null }[] = [];
const snap = async (file: string, caption: string) => {
  // (the title card takes a moment to fade away on the first one)
  if (!files.length) await page.waitForTimeout(900);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.screenshot({ path: join(out, file) });
  files.push({ file, caption });
};

for (const shot of shots) {
  const state = await page.evaluate((id) => window.__explainer.freeze(id, 'end'), shot.id);
  const duration = state!.duration;
  timing.push({ id: shot.id, seconds: Math.round(duration * 10) / 10, touch: shot.touch });

  for (let i = 0; i < frames; i++) {
    // Evenly spaced, never exactly 0 (nothing has appeared yet) and never the end (captured below).
    const t = (duration * (i + 0.5)) / frames;
    await page.evaluate(([id, at]) => window.__explainer.freeze(id as string, at as number), [shot.id, t]);
    await snap(`${shot.id}-f${i + 1}of${frames}.png`, `${shot.id} at ${t.toFixed(1)}s`);
  }

  if (live) {
    // Real time, unfrozen: what a viewer actually sees, including the cut or fade in.
    await page.evaluate((id) => window.__explainer.play(id), shot.id);
    const started = Date.now();
    for (let i = 0; i < live; i++) {
      const at = i === 0 ? 0.15 : (duration * i) / (live - 1);
      await page.waitForTimeout(Math.max(0, at * 1000 - (Date.now() - started)));
      await snap(`${shot.id}-live${i + 1}of${live}.png`, `${shot.id} live at ${at.toFixed(1)}s`);
    }
  }

  await page.evaluate((id) => window.__explainer.freeze(id, 'end'), shot.id);
  await snap(`${shot.id}-end.png`, `${shot.id} end (${duration.toFixed(1)}s)${shot.hasScene ? '' : ' · NO SCENE'}`);

  if (shot.touch) {
    for (const p of [0.5, 1]) {
      await page.evaluate((v) => window.__explainer.demo(v), p);
      await page.waitForTimeout(700); // let reveal tweens settle
      await snap(`${shot.id}-touch-${p * 100}.png`, `${shot.id} ${shot.touch} in use (${p * 100}%)`);
    }
  }
}

// A page to browse everything, and optional contact sheets.
const cells = files
  .map((f) => `<figure><img src="${f.file}" loading="lazy"><figcaption>${f.caption}</figcaption></figure>`)
  .join('\n');
const html = (body: string, cols: number) => `<!doctype html><meta charset="utf-8"><title>${slug} shots</title>
<style>body{margin:0;background:#000;color:#ccc;font:14px ui-monospace,monospace}
.grid{display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;padding:4px}
figure{margin:0;position:relative}img{width:100%;display:block}
figcaption{position:absolute;left:0;top:0;background:rgba(0,0,0,.8);color:#9fe6b0;padding:2px 8px}</style>
<div class="grid">${body}</div>`;
writeFileSync(join(out, 'index.html'), html(cells, 2));

if (flag('sheets')) {
  const per = mobile ? 8 : 6;
  const sheet = await browser.newPage({ viewport: { width: 1600, height: mobile ? 1750 : 1370 } });
  for (let i = 0; i < files.length; i += per) {
    const part = files
      .slice(i, i + per)
      .map((f) => `<figure><img src="${f.file}"><figcaption>${f.caption}</figcaption></figure>`)
      .join('\n');
    const file = join(out, `_sheet-${chapter ? `ch${chapter}-` : ''}${String(i / per + 1).padStart(2, '0')}.html`);
    writeFileSync(file, html(part, mobile ? 4 : 2));
    await sheet.goto(`file://${file}`);
    await sheet.screenshot({ path: file.replace('.html', '.png') });
    rmSync(file);
  }
}

if (!partial) {
  const watch = timing.reduce((n, t) => n + t.seconds, 0);
  const touch = timing.reduce((n, t) => n + (t.touch ? (TOUCH_SECONDS[t.touch] ?? 10) : 0), 0);
  const summary = {
    shots: timing.length,
    watchSeconds: Math.round(watch),
    touchSeconds: touch,
    totalMinutes: Math.round(((watch + touch) / 60) * 10) / 10,
    perShot: timing,
  };
  writeFileSync(join(out, 'timing.json'), JSON.stringify(summary, null, 2));
  console.log(
    `${slug}: ${timing.length} shots. Watching every shot to its end: ${(watch / 60).toFixed(1)} min` +
      ` (+ about ${(touch / 60).toFixed(1)} min if you play with every touch moment).`,
  );
  const missing = shots.filter((s) => !s.hasScene).map((s) => s.id);
  if (missing.length) console.log(`No scene yet: ${missing.join(' ')}`);
}
console.log(`${files.length} images in ${out}`);
if (errors.length) {
  console.error(`\n${errors.length} page error(s):`);
  for (const e of [...new Set(errors)]) console.error('  ' + e);
}

await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
