/**
 * 2.3: none of it is hard; there is just an absurd amount of it. One small multiplication
 * fills the frame. The camera pulls back and it is one of thousands, being worked through one
 * at a time: a single light crawling along a row. Then, since they do not depend on each
 * other, every one of them fires at the same moment, batch after batch.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, hexMix, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { figures, plan, slowing, stage, waiting } from '../kit';

export const T23 = plan('2.3', { lead: 0.3, tail: 1.6 });

/** The field once the camera has pulled all the way back: cells on a square lattice. */
const PITCH = 13;
const COLS = 92;
const ROWS = 36;
const MID: [number, number] = [CX, 316];
/** The camera starts this many times closer: one cell fills the middle of the frame. */
const CLOSE = 17;
const HOME = { col: 44, row: 17 };

const CELLS = (() => {
  const rand = prng(23);
  const pts: number[] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      // where, how far from the cell the camera starts on, a brightness of its own, and a beat of its own
      const x = (i - HOME.col) * PITCH;
      const y = (j - HOME.row) * PITCH;
      pts.push(x, y, Math.hypot(x, y) / 660, 0.72 + rand() * 0.28, rand());
    }
  return { pts: new Float32Array(pts), n: COLS * ROWS };
})();
/** The sums in the cells near the one the camera starts on (made up; they stand for "a calculation"). */
const PAIRS = (() => {
  const rand = prng(232);
  const one = () => ((Math.round(rand() * 22) - 8) / 10 || 0.3).toFixed(1).replace('-', '−');
  return Array.from({ length: 64 }, () => `${one()} × ${one()}`);
})();
PAIRS[0] = '0.2 × 1.4';
const LEVELS = 5;
/** Batch after batch: the field goes on working for as long as the viewer stays, at half the pace (a calmer pulse to sit with). */
const wait = waiting();

export function paint23(c: Ctx, f: Frame) {
  const t = f.t + slowing(wait(f), 0.5, 2.5);
  const T = T23;
  /** The pull back: over the second sentence, and done before the third is far in. */
  const back = seg(t, T.cues[1] - 0.25, T.cues[2] + 0.9, ease.io);
  const s = CLOSE ** (1 - back);
  const cell = PITCH * s;
  /** One at a time: the light is on cell `step` of the row, counting from the one in the middle. */
  const first = 0.95;
  const each = 0.46;
  const fire = T.cues[2] + 3.3;
  const tf = t - fire;
  const blaze = seg(tf, 0, 0.9, ease.out);
  const step = Math.min((t - first) / each, (fire - first) / each + 0.2);

  stage(c, f, { intensity: lerp(0.3, 0.5, seg(tf, 0, 1.4, ease.io)), glow: 0.35 + 0.65 * blaze }, () => {
    const P = CELLS.pts;
    const paths: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
    const dim = new Path2D();
    const side = Math.max(1.7, cell * (cell > 40 ? 0.86 : lerp(0.44, 0.86, seg(cell, 14, 40))));
    const frames = seg(cell, 26, 60);
    if (blaze > 0) haze(c, MID[0], MID[1], 760, 330, CHIP.blue, 0.2 * blaze);
    // batch after batch: the whole field breathes together, a batch every 1.25 s
    const batch = tf > 0 ? 0.62 + 0.38 * Math.cos(6.2832 * Math.max(0, tf - 0.5) / 1.25) ** 2 : 0;
    for (let i = 0; i < CELLS.n; i++) {
      const x = MID[0] + P[i * 5] * s;
      const y = MID[1] + P[i * 5 + 1] * s;
      if (x < -cell || x > 1600 + cell || y < -cell || y > 660 + cell) continue;
      const col = i % COLS;
      const row = (i / COLS) | 0;
      // its place in the queue: along the middle row from the middle cell, then the rows below
      const order = (row - HOME.row) * COLS + (col - HOME.col);
      let lit = 0;
      if (order >= 0 && order <= step) lit = order > step - 1 ? 1 : 0.5;
      if (tf > 0) {
        // all at once: it catches from the middle in a third of a second
        const since = tf - P[i * 5 + 2] * 0.3 - P[i * 5 + 4] * 0.1;
        if (since > 0) {
          const on = since > 0.3 ? 1 : ease.out(since / 0.3);
          const strike = since < 0.8 ? 0.45 * (1 - since / 0.8) ** 2 : 0;
          // (no two quite alike, and a slow shimmer crossing the field, so it is alive and not a flat panel)
          lit = Math.max(lit, on * (0.82 + 0.18 * P[i * 5 + 3]) * Math.min(1, batch * (0.88 + 0.12 * Math.sin(P[i * 5] * 0.011 + P[i * 5 + 1] * 0.017 - tf * 2.2)) + strike));
        }
      }
      if (lit <= 0.02) {
        dim.rect(x - side / 2, y - side / 2, side, side);
        continue;
      }
      const level = Math.min(LEVELS - 1, Math.floor(lit * LEVELS));
      const grown = side * (cell > 30 ? 1 : 1 + 0.12 * level);
      paths[level].rect(x - grown / 2, y - grown / 2, grown, grown);
    }
    // cells not yet worked: faint (close up, each is a small dark tile with an edge of light)
    c.fillStyle = rgba(CHIP.line, lerp(0.42, 0.1, frames));
    c.fill(dim);
    if (frames > 0) {
      c.strokeStyle = rgba(CHIP.line, 0.5 * frames);
      c.lineWidth = 1.2;
      c.stroke(dim);
    }
    paths.forEach((path, level) => {
      const u = (level + 0.5) / LEVELS;
      c.fillStyle = rgba(hexMix(CHIP.blue, '#FFFFFF', 0.35 + 0.65 * u, LEVELS), lerp(Math.min(1, 0.4 + 0.75 * u), 0.14 + 0.2 * u, frames));
      c.fill(path);
      if (frames > 0) {
        c.strokeStyle = rgba(CHIP.hot, frames * u);
        c.lineWidth = 1.5;
        c.stroke(path);
      }
    });
    // the light that works through them one at a time
    if (step >= 0 && tf < 0.5) {
      const n = Math.floor(step);
      const x = MID[0] + ((n % COLS) + 0) * PITCH * s;
      const here = 1 - clamp(tf / 0.5);
      glow(c, x, MID[1], Math.max(26, cell * 1.1), CHIP.violet, lerp(0.5, 0.32, frames) * here);
      glow(c, x, MID[1], Math.max(9, cell * 0.5), CHIP.pale, 0.55 * here * seg(cell, 60, 16));
    }
    // close up, each cell is one small sum
    const words = seg(cell, 70, 150);
    if (words > 0) {
      const fs = cell * 0.17;
      for (let j = -2; j <= 2; j++)
        for (let i = -4; i <= 4; i++) {
          const x = MID[0] + i * cell;
          const y = MID[1] + j * cell;
          if (x < -cell || x > 1600 + cell || y < -cell || y > 660 + cell) continue;
          const order = j * COLS + i;
          const now = order >= 0 && order <= step && order > step - 1;
          const done = order >= 0 && order <= step - 1;
          if (j < -1 || j > 1) continue;
          const which = i === 0 && j === 0 ? 0 : 1 + (((j + 2) * 23 + (i + 4) * 7) % (PAIRS.length - 1));
          figures(c, PAIRS[which], x, y + fs * 0.35, fs, now ? '#FFFFFF' : CHIP.pale, words * (now ? 1 : done ? 0.85 : 0.5));
        }
    }
    // it catches: a burst that opens from the middle and is gone in a second
    const burst = seg(tf, 0, 1.0, ease.out);
    if (tf > 0) haze(c, MID[0], MID[1], 300 + 700 * burst, 160 + 300 * burst, CHIP.pale, 0.32 * (1 - burst) ** 1.5);
  });
}
