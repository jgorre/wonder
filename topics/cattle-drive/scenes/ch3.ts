import { ease, lerp, rgba, seg, W } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { longhorn } from '../figures';
import { CREW, drawCrew, drawHerd, ground, HERD, label, mainView, placeBeast, smooth, Trail, type HerdView } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { overhead } from './common';
import { AH } from './ch2';

const T31 = timesOf('3.1', { 2: 1.0, 3: 1.6 });
const T32 = timesOf('3.2', { 1: 5.0, 2: 1.0 });
const T33 = timesOf('3.3', { 0: 4.5 });
const T34 = timesOf('3.4', { 1: 1.6 });
const T35 = timesOf('3.5', { 0: 3.2, 2: 2.4 });

/** A straight trail that bends up and away in front: the leaders turn, and the line follows. */
const BEND = new Trail(smooth([[-1100, 350], [0, 350], [700, 345], [950, 330], [1150, 280], [1300, 190], [1420, 60], [1520, -120]], 30));
const BEND_HEAD = 1100 + 880;

const AS = air(4, [800, 260], 900);

/** Chapter 3: The leaders */
export const ch3: Record<string, Scene> = {
  // The same overhead herd. A handful at the front light up. Behind them, the line settles into order.
  '3.1': (ctx) =>
    shot(ctx, T31, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        const order = seg(f.t, T31.at[3], T31.at[3] + 2.2, ease.io);
        const lead = seg(f.t, T31.at[2] + 0.2, T31.at[2] + 1.0, ease.out);
        overhead(c, f, { view: { order, leaders: lead }, crew: { lit: () => 0.3 } });
        const v = { ...mainView(f.life), order };
        const p = placeBeast(HERD[0], v);
        label(c, 'leaders', p.x, p.y - 40, lead, C.sun);
      }),
    ),

  // The point riders nudge the lit leaders to one side; the whole mile-long line bends after them.
  '3.2': (ctx) =>
    shot(
      ctx,
      T32,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const go = seg(f.t, T32.at[1] + 0.5, T32.at[1] + 5.2, ease.io);
          const nudge = seg(f.t, T32.at[1] + 0.2, T32.at[1] + 1.0, ease.out) * (1 - seg(f.t, T32.at[1] + 3, T32.at[1] + 4));
          const view: HerdView = { trail: BEND, head: BEND_HEAD + 520 * go, length: 1000, width: 36, life: f.life, leaders: 1, first: seg(f.t, T32.at[2], T32.at[2] + 0.8, ease.out) };
          ground(c, f.life, 10);
          drawHerd(c, view);
          // the point riders lean in on the leaders' outside
          drawCrew(c, view, { lit: (r) => (r.role === 'point' ? 1 : 0.3), crew: CREW.map((r) => (r.role === 'point' && r.side > 0 ? { ...r, side: 1 - 0.4 * nudge, lag: r.lag - 0.02 * nudge } : r)) });
          haze(c, 0, 360, 220, 90, C.dust, 0.3);
          const p = placeBeast(HERD[0], view);
          label(c, 'Old Blue', p.x + 10, p.y - 44, view.first ?? 0, C.sun, 17);
        }),
      { cut: true },
    ),

  // Cattle drift forward, heads down, eating as they walk. A sun arcs across the sky.
  '3.3': (ctx) =>
    shot(
      ctx,
      T33,
      (c, f) =>
        framed(c, f, AS, 0.3, () => {
          const u = seg(f.t, 0, T33.seconds, ease.sine);
          const sx = lerp(120, 1480, u);
          const sy = 210 - Math.sin(u * Math.PI) * 170;
          glow(c, sx, sy, 260, C.amber, 0.35);
          glow(c, sx, sy, 60, C.sun, 0.9);
          glow(c, sx, sy, 18, C.hot, 1);
          overhead(c, f, { view: { graze: 1 }, pace: 4, crew: { lit: () => 0.3 } });
        }),
      { cut: true },
    ),

  // One steer, side view, at the start and at the end of the trail. The second is visibly fuller.
  '3.4': (ctx) =>
    shot(
      ctx,
      T34,
      (c, f) =>
        framed(c, f, AS, 0.3, () => {
          const fill = seg(f.t, T34.at[1] + 0.3, T34.at[1] + 1.6, ease.io);
          c.strokeStyle = rgba(C.faint, 0.9);
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(200, 430);
          c.lineTo(1400, 430);
          c.stroke();
          longhorn(c, 470, 430, 3.4, '#4A2E3C', C.sun, 0, 0);
          longhorn(c, 1050, 430, 3.4, '#4A2E3C', C.sun, lerp(0, 1, fill), 0);
          label(c, 'start', 520, 480, 1, C.dim);
          label(c, 'end of the trail', 1100, 480, 1, C.dim);
          label(c, '80 to 100 pounds heavier', 1100, 160, fill, C.sun, 17);
        }),
      { cut: true },
    ),

  // Days flicker past over the moving herd. Then clouds gather on the horizon.
  '3.5': (ctx) =>
    shot(
      ctx,
      T35,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          overhead(c, f, { pace: 18, crew: { lit: () => 0.35 } });
          // days and nights: a slow, soft swell of dark (well under a flash's rate and contrast)
          const days = seg(f.t, 0.3, T35.at[1], ease.linear);
          const night = days > 0 && days < 1 ? 0.5 - 0.5 * Math.cos(days * Math.PI * 2 * 5) : 0;
          c.fillStyle = rgba(C.night, 0.45 * night);
          c.fillRect(0, 0, W, 900);
          // clouds gather at the top
          const clouds = seg(f.t, T35.at[2], T35.at[2] + 2.4, ease.io);
          if (clouds > 0) {
            c.fillStyle = rgba('#0A0814', 0.55 * clouds);
            c.fillRect(0, 0, W, 900);
            for (let i = 0; i < 7; i++) haze(c, 120 + i * 230, lerp(-120, 30, clouds) + (i % 2) * 30, 260, 110, '#2A2238', 0.9 * clouds);
          }
        }),
      { cut: true },
    ),
};
