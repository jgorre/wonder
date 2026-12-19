/**
 * 3.1: sand. Out of the second station a handful of it pours into a small heap. Then the
 * grains drift apart and the camera goes in to one of them, which catches the light.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, hexMix, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, shade } from '../../../../src/engine/house';
import { CHIP, CX, CY, spark } from '../../look';
import { chain, CHAIN } from '../ch1/s17';
import { plan, stage } from '../kit';

export const T31 = plan('3.1', { lead: 0.5, tail: 2.0 });

/** The foot of the heap, and where the sand comes from: the station. */
const BASE = 470;
const SPOUT: [number, number] = [CHAIN.xs[1], CHAIN.y];
/** The one grain, in the heap (from the middle of its foot). */
const THE = { x: 30, y: -120 };
const N = 900;
const TONES = 6;

interface Grain {
  x: number;
  y: number;
  r: number;
  tone: number;
  z: number;
  turn: number;
  shape: number[][];
  rank: number;
}
const GRAINS: Grain[] = (() => {
  const rand = prng(31);
  return Array.from({ length: N }, (_, i) => {
    const x = i === 0 ? THE.x : ((rand() + rand() + rand()) / 1.5 - 1) * 360;
    const top = 172 * Math.exp(-((x / 210) ** 2));
    const y = i === 0 ? THE.y : -rand() * top;
    const sides = 5 + Math.floor(rand() * 3);
    const shape = Array.from({ length: sides }, (_, s) => {
      const a = (s / sides) * TAU;
      const rad = 0.72 + 0.5 * rand();
      return [Math.cos(a) * rad, Math.sin(a) * rad];
    });
    return {
      x,
      y,
      r: i === 0 ? 7.5 : 2.6 + 4.4 * rand() ** 2,
      // (lighter towards the top of the heap, where the light falls)
      tone: clamp(0.15 + 0.55 * (-y / 172) + 0.4 * rand()),
      z: rand(),
      turn: rand() * TAU,
      shape,
      rank: clamp((-y / 172) * 0.78 + rand() * 0.22),
    };
  });
})();

/** The sand at shot-time `t`; `a` fades the heap, `theOne` the one grain. */
export function sand(c: Ctx, f: Frame, t: number, a = 1, theOne = 1) {
  const apart = seg(t, 2.3, T31.seconds - 0.05, ease.io);
  const zoom = lerp(1, 2.5, apart);
  const gx = lerp(CX + THE.x, CX, apart);
  const gy = lerp(BASE + THE.y, CY, apart);
  const heaped = seg(t, 0.3, 1.9);
  shade(c, CX, BASE + 6, 380, 26, CHIP.bg0, 0.6 * heaped * (1 - apart) * a);
  const at = (g: Grain): [number, number, number] | null => {
    const from = 0.2 + 1.45 * g.rank;
    const p = seg(t, from, from + 0.52);
    if (p <= 0) return null;
    const drift = 1 + 2.3 * apart * (0.3 + g.z);
    const bob = apart * 5;
    const hx = gx + (g.x - THE.x) * drift * zoom + bob * Math.sin(f.film * 0.5 + g.turn);
    const hy = gy + (g.y - THE.y) * drift * zoom + bob * Math.cos(f.film * 0.43 + g.turn * 2);
    if (p >= 1) return [hx, hy, g.r * zoom ** 0.55];
    // (poured: out along an arc, and down faster and faster)
    return [lerp(SPOUT[0], hx, p ** 0.85), lerp(SPOUT[1], hy, p ** 1.7) - 54 * Math.sin(Math.PI * p) * (1 - p), g.r * lerp(0.5, 1, p)];
  };
  const trace = (g: Grain, x: number, y: number, r: number, turn: number, ox = 0, oy = 0) => {
    const cos = Math.cos(turn) * r;
    const sin = Math.sin(turn) * r;
    g.shape.forEach(([px, py], i) => {
      const vx = x + ox + px * cos - py * sin;
      const vy = y + oy + px * sin + py * cos;
      if (i === 0) c.moveTo(vx, vy);
      else c.lineTo(vx, vy);
    });
    c.closePath();
  };
  const placed = GRAINS.map(at);
  const dim = a * lerp(1, 0.5, apart);
  if (dim > 0.003) {
    for (let tone = 0; tone < TONES; tone++) {
      c.beginPath();
      GRAINS.forEach((g, i) => {
        const p = placed[i];
        if (i === 0 || !p || Math.min(TONES - 1, Math.floor(g.tone * TONES)) !== tone) return;
        trace(g, p[0], p[1], p[2], g.turn + apart * (g.z - 0.5) * 1.6);
      });
      c.fillStyle = rgba(hexMix(CHIP.mid, CHIP.line, tone / (TONES - 1), TONES), dim);
      c.fill();
    }
    // the facet of each grain that faces the light
    c.beginPath();
    GRAINS.forEach((g, i) => {
      const p = placed[i];
      if (i === 0 || !p || p[2] < 3.4) return;
      trace(g, p[0], p[1], p[2] * 0.46, g.turn + apart * (g.z - 0.5) * 1.6, -p[2] * 0.2, -p[2] * 0.26);
    });
    c.fillStyle = rgba(CHIP.pale, 0.3 * dim);
    c.fill();
  }
  // the one grain
  const one = placed[0];
  if (one && theOne > 0.003) {
    const [x, y, r] = one;
    c.save();
    c.globalAlpha *= theOne;
    const found = seg(t, 1.9, 3.0, ease.io);
    const glint = 0.55 + 0.45 * Math.sin(f.film * 2.3) ** 2;
    glow(c, x, y, r * (4 + 6 * found), CHIP.violet, (0.25 + 0.4 * found) * glint);
    c.beginPath();
    trace(GRAINS[0], x, y, r * (1 + 0.5 * found), GRAINS[0].turn);
    c.fillStyle = hexMix(CHIP.line, CHIP.hot, 0.45 + 0.55 * found);
    c.fill();
    spark(c, x - r * 0.25, y - r * 0.3, (0.35 + 0.75 * found) * (0.7 + 0.3 * glint), 0.35 + 0.65 * found * glint);
    c.restore();
  }
}

export function paint31(c: Ctx, f: Frame) {
  const { t } = f;
  const gone = seg(t, 0.15, 1.3, ease.io);
  stage(c, f, { glow: 0.7 }, () => {
    if (gone < 1) {
      // the chain, as 2.7 left it: the second station lit
      c.save();
      c.globalAlpha = 1 - gone;
      chain(c, f, 1, () => 1, (i) => (i === 1 ? 0.55 : 0), (i) => (i === 1 ? 1 : 0));
      c.restore();
    }
    sand(c, f, t);
  });
}
