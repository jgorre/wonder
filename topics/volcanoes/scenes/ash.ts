/**
 * volcanoes: ash. Not smoke: countless fine, sharp shards of rock and glass, each a small
 * flat sliver that leaves white-hot and cools to the night's own grey-blue. The burst that
 * makes them (4.3) and the column they climb in (4.4).
 */
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, haze, streak } from '../../../src/engine/house-kit';
import { COLD, V } from '../look';
import { bubble } from './bottle';

/** From white heat down to cold ash. */
const COOL = [V.hot, V.pale, V.halo, '#D8471A', '#7A2E2A', V.hi];

type Pt = [number, number];

/** Points scattered in a region, none closer than `apart` to another, with how far each is from its nearest neighbour. */
export function scatter(inside: (x: number, y: number) => boolean, box: [number, number, number, number], apart: number, seed: number, tries = 2400): { at: Pt; room: number }[] {
  const rand = prng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < tries; i++) {
    const x = lerp(box[0], box[2], rand());
    const y = lerp(box[1], box[3], rand());
    if (!inside(x, y)) continue;
    if (pts.some(([px, py]) => Math.hypot(px - x, py - y) < apart)) continue;
    pts.push([x, y]);
  }
  return pts.map((p, i) => ({
    at: p,
    room: Math.min(apart * 1.5, ...pts.filter((_, j) => j !== i).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) / 2,
  }));
}

// ---------------------------------------------------------------- the patch that bursts

const PATCH_R = 150;
const CELLS = scatter((x, y) => Math.hypot(x, y) < PATCH_R - 16, [-PATCH_R, -PATCH_R, PATCH_R, PATCH_R], 30, 17);

/** One patch of magma full of bubbles, about (x, y). `swell` 0..1: how far the bubbles have swollen (at 1 only thin walls are left). */
export function patch(c: Ctx, x: number, y: number, swell: number, a: number, clock: number) {
  if (a <= 0.003) return;
  const breath = 0.95 + 0.05 * Math.sin(clock * 1.2);
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x, y, PATCH_R * 2.7, V.halo, 0.42 * breath);
  const g = c.createRadialGradient(x, y, 0, x, y, PATCH_R);
  g.addColorStop(0, V.hot);
  g.addColorStop(0.45, V.pale);
  g.addColorStop(1, V.halo);
  c.fillStyle = g;
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const ang = (i / 60) * TAU;
    const r = PATCH_R * (1 + 0.03 * swell * Math.sin(ang * 7 + clock * 3) + 0.05 * swell);
    if (i) c.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    else c.moveTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
  }
  c.closePath();
  c.fill();
  for (const cell of CELLS) {
    const r = cell.room * lerp(0.3, 1.04, swell);
    const push = 1 + 0.05 * swell;
    bubble(c, x + cell.at[0] * push, y + cell.at[1] * push, r, 1, 1);
  }
  c.restore();
}

const SHARDS = (() => {
  const rand = prng(41);
  return Array.from({ length: 1300 }, () => {
    const a0 = rand() * TAU;
    const r0 = PATCH_R * Math.sqrt(rand());
    return {
      x0: Math.cos(a0) * r0,
      y0: Math.sin(a0) * r0,
      dir: a0 + (rand() - 0.5) * 0.9,
      reach: 60 + rand() ** 1.6 * 560,
      size: 2.4 + rand() ** 2.2 * 8,
      long: 1.3 + rand() * 2.2,
      turn: rand() * TAU,
      spin: (rand() - 0.5) * 3,
      cool: 1.5 + rand() * 3.8,
    };
  });
})();

/** The patch, torn apart: its shards fly out, slow, and hang, cooling. `since` is seconds since it burst. */
export function burst(c: Ctx, x: number, y: number, since: number, clock: number) {
  if (since <= 0) return;
  // one slow bloom of light, never a flash
  const bright = seg(since, 0, 0.7, ease.io) * lerp(1, 0, seg(since, 0.9, 5.5, ease.io));
  glow(c, x, y, 520, V.halo, 0.4 * bright);
  glow(c, x, y, 220, V.pale, 0.35 * bright);
  const k = 1 - Math.exp(-since / 1.25);
  const paths = COOL.map(() => new Path2D());
  SHARDS.forEach((s) => {
    const d = s.reach * k + 4 * since;
    const px = x + s.x0 + Math.cos(s.dir) * d;
    const py = y + s.y0 * lerp(1, 0.8, k) + Math.sin(s.dir) * d * 0.5 + 5 * since * k;
    const level = Math.min(COOL.length - 1, Math.floor((since / s.cool) * COOL.length));
    const a = s.turn + s.spin * k;
    const p = paths[level];
    p.moveTo(px + Math.cos(a) * s.size * s.long, py + Math.sin(a) * s.size * s.long);
    p.lineTo(px + Math.cos(a + 2.5) * s.size, py + Math.sin(a + 2.5) * s.size);
    p.lineTo(px + Math.cos(a - 2.6) * s.size * 0.7, py + Math.sin(a - 2.6) * s.size * 0.7);
    p.closePath();
  });
  const there = seg(since, 0, 0.25);
  paths.forEach((p, level) => {
    c.fillStyle = rgba(COOL[level], there * (level === COOL.length - 1 ? 0.8 : 0.96));
    c.fill(p);
  });
  // glass: now and then one catches the light
  const glints = seg(since, 1.6, 3.2);
  if (glints > 0.003) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SHARDS.length; i += 29) {
      const s = SHARDS[i];
      const d = s.reach * k + 4 * since;
      const lit = glints * Math.max(0, Math.sin(clock * 0.9 + i)) ** 6;
      if (lit <= 0.01) continue;
      const px = x + s.x0 + Math.cos(s.dir) * d;
      const py = y + s.y0 * lerp(1, 0.8, k) + Math.sin(s.dir) * d * 0.5 + 5 * since * k;
      streak(c, px, py, 26, 2.4, COLD.snow, 0.9 * lit);
      streak(c, px, py, 2.4, 18, COLD.snow, 0.8 * lit);
    }
    c.restore();
  }
}

// ---------------------------------------------------------------- the column

const ASH = (() => {
  const rand = prng(73);
  return Array.from({ length: 1700 }, () => ({
    phase: rand(),
    every: 5 + rand() * 4,
    fx: (rand() + rand() + rand()) / 1.5 - 1,
    size: 1.6 + rand() ** 2 * 3.4,
    turn: rand() * TAU,
    lag: rand(),
  }));
})();
/** Where the stem ends and the top begins to spread, as a share of its height. */
const SPREADS = 0.8;

/**
 * A column of ash climbing from (0, 0) to `H` above it. `since` is seconds since it began;
 * `grown` 0..1 how far up its top has got; `spread` 0..1 how far its top has spread.
 */
export function ashColumn(c: Ctx, H: number, since: number, grown: number, spread: number, clock: number) {
  if (since <= 0) return;
  const top = H * grown;
  const wide = (hf: number) => 10 + 40 * Math.min(hf, SPREADS) ** 0.8 + 250 * spread * seg(hf, SPREADS, 1) ** 0.55;
  // its body: faint and soft, so the shards read as one thing
  c.save();
  haze(c, 0, -top * 0.48, 30 + 26 * grown, top * 0.56, V.hi, 0.34);
  haze(c, 0, -H * 0.93, 90 + 230 * spread, 46, V.hi, 0.4 * spread);
  // the heat at its foot
  glow(c, 0, -6, 120, V.halo, 0.6 * seg(since, 0, 1.2));
  glow(c, 0, -4, 40, V.pale, 0.7 * seg(since, 0, 1.2));
  c.restore();
  const paths = COOL.map(() => new Path2D());
  for (const s of ASH) {
    const u = (((clock / s.every + s.phase) % 1) + 1) % 1;
    if (u * s.every > since) continue;
    // (fast out of the vent, slowing as it climbs)
    const hf = 1 - (1 - u) ** 2.1;
    const h = H * hf;
    if (h > top + 6) continue;
    const x = s.fx * wide(hf) + Math.sin(clock * 0.5 + s.turn) * 3;
    const y = -h + (hf > SPREADS ? s.lag * 26 * spread : 0);
    const level = Math.min(COOL.length - 1, Math.floor(hf * 4.2 * COOL.length));
    const size = s.size * (0.7 + 0.7 * hf) * (1 - seg(u, 0.93, 1));
    const a = s.turn + u * 5;
    const p = paths[level];
    p.moveTo(x + Math.cos(a) * size * 1.5, y + Math.sin(a) * size * 1.5);
    p.lineTo(x + Math.cos(a + 2.5) * size, y + Math.sin(a + 2.5) * size);
    p.lineTo(x + Math.cos(a - 2.6) * size * 0.8, y + Math.sin(a - 2.6) * size * 0.8);
    p.closePath();
  }
  paths.forEach((p, level) => {
    c.fillStyle = rgba(level === COOL.length - 1 ? '#6E86C0' : COOL[level], level === COOL.length - 1 ? 0.78 : 0.95);
    c.fill(p);
  });
}
