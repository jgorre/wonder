import { clamp, ease, mixHex, rgba, seg, W, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { drawCrew, drawHerd, label, smooth, Trail, type HerdView } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { baseMap, cities, KANSAS, lineTo, SOUTH_TRACKS, TEXAS, TRACK, TRAIL } from '../map';
import { overhead } from './common';
import { AH } from './ch2';

const AM = air(2, [900, 200], 900);
const AW = air(10, [1100, 140], 1000);

const T61 = timesOf('6.1', { 1: 1.8, 2: 1.8, 3: 1.6 });
const T62 = timesOf('6.2', { 1: 1.4 });
const T63 = timesOf('6.3', { 1: 0.6, 2: 0.6, 3: 1.0 }, 0.4, 2.0);

/** Barbed wire over Texas: a grid of fence lines, drawn in as `p` grows. */
function fences(c: Ctx, p: number) {
  if (p <= 0) return;
  c.save();
  c.beginPath();
  TEXAS.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  c.strokeStyle = rgba(C.horn, 0.45);
  c.lineWidth = 1;
  c.setLineDash([5, 3]);
  for (let i = 0; i < 16; i++) {
    const k = clamp(p * 1.6 - i / 16);
    if (k <= 0) continue;
    const x = 520 + i * 32;
    c.beginPath();
    c.moveTo(x, 200);
    c.lineTo(x, 200 + 360 * k);
    c.stroke();
    const y = 230 + i * 22;
    c.beginPath();
    c.moveTo(520, y);
    c.lineTo(520 + 500 * k, y);
    c.stroke();
  }
  c.restore();
}

/** The valley in Wyoming: mountains behind, summer grass, the herd strung out along it. */
const VALLEY = new Trail(smooth([[-300, 600], [200, 560], [520, 500], [800, 480], [1050, 450], [1300, 420], [1700, 400]], 30));
function mountains(c: Ctx) {
  const ranges: [string, number, number[]][] = [
    [mixHex(C.dusk, C.violet, 0.35), 110, [0, 90, 260, 30, 430, 120, 610, 10, 800, 110, 980, 40, 1180, 130, 1380, 20, 1600, 100]],
    [mixHex(C.dusk, '#1A0F1C', 0.35), 200, [0, 110, 200, 60, 380, 140, 560, 50, 760, 130, 960, 70, 1160, 150, 1400, 80, 1600, 130]],
  ];
  for (const [col, base, pts] of ranges) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, base + 200);
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1] + base);
    c.lineTo(W, base + 200);
    c.fill();
  }
  // the valley floor, green in summer
  const g = c.createLinearGradient(0, 330, 0, 640);
  g.addColorStop(0, rgba(C.green, 0.25));
  g.addColorStop(1, rgba(C.green, 0.08));
  c.fillStyle = g;
  c.fillRect(0, 330, W, 330);
}

/** Chapter 6: The end, and today */
export const ch6: Record<string, Scene> = {
  // Track lines grow south into Texas. Fences criss-cross the map. The trail lines fade one by one.
  '6.1': (ctx) =>
    shot(
      ctx,
      T61,
      (c, f) =>
        framed(c, f, AM, 0.25, () => {
          baseMap(c, 1);
          cities(c, 1, f.life);
          lineTo(c, [...TRACK].reverse(), 1, C.rider, 0.85, 2, 'ties');
          const fade = 1 - seg(f.t, T61.at[3] + 0.4, T61.at[3] + 1.8, ease.io);
          lineTo(c, TRAIL, 1, C.sun, 0.95 * fade, 3, 'dash');
          SOUTH_TRACKS.forEach((tr, i) => lineTo(c, tr, seg(f.t, T61.at[1] + 0.3 + i * 0.4, T61.at[1] + 1.8 + i * 0.4, ease.io), C.rider, 0.85, 2, 'ties'));
          fences(c, seg(f.t, T61.at[2] + 0.3, T61.at[2] + 2.0, ease.io));
          // the states close their borders to Texas cattle
          const shut = seg(f.t, T61.at[3] + 0.4, T61.at[3] + 1.4, ease.out);
          if (shut > 0) {
            c.save();
            c.strokeStyle = rgba(C.rose, 0.9 * shut);
            c.lineWidth = 3;
            c.beginPath();
            KANSAS.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
            c.closePath();
            c.stroke();
            c.restore();
          }
        }),
      { cut: true },
    ),

  // Mountains, green summer grass. A herd strings out along a valley, riders at its edges.
  '6.2': (ctx) =>
    shot(
      ctx,
      T62,
      (c, f) =>
        framed(c, f, AW, 0.3, () => {
          glow(c, 1100, 140, 300, C.amber, 0.25);
          mountains(c);
          const herd = seg(f.t, T62.at[1], T62.at[1] + 1.2, ease.out);
          const view: HerdView = { trail: VALLEY, head: 1500 + 200 * seg(f.t, T62.at[1], T62.seconds), length: 900, width: 22, life: f.life, size: 0.8, alpha: herd };
          drawHerd(c, view);
          c.save();
          c.globalAlpha *= herd;
          drawCrew(c, view, { size: 0.8, lit: () => 0.5, alpha: (r) => (r.role === 'boss' || r.role === 'wrangler' ? 0 : 1) });
          c.restore();
          haze(c, 300, 580, 260, 60, C.dust, 0.15 * herd);
          label(c, 'Wyoming', 1380, 80, seg(f.t, T62.at[1], T62.at[1] + 1), C.dim);
        }),
      { cut: true },
    ),

  // Overhead again, the same view as Chapter 2: the long line moving, the leaders lit. Hold.
  '6.3': (ctx) =>
    shot(
      ctx,
      T63,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const lead = seg(f.t, T63.at[1], T63.at[1] + 0.8, ease.out);
          const edges = seg(f.t, T63.at[2], T63.at[2] + 0.8, ease.out);
          overhead(c, f, { view: { leaders: 0.3 + 0.7 * lead }, crew: { lit: (r) => (r.role === 'point' ? 0.4 + 0.6 * lead : 0.3 + 0.6 * edges) } });
        }),
      { cut: true },
    ),
};
