import { ease, rgba, seg, W } from '../../../src/engine/draw';
import { haze } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { CREW, drawCrew, drawHerd, ground, HERD, label, placeBeast, smooth, Trail, type HerdView } from '../herd';
import { C, framed, shot, timesOf } from '../look';
import { overhead } from './common';
import { AH } from './ch2';

const T31 = timesOf('3.1', { 1: 0.6, 2: 4.6 });
const T32 = timesOf('3.2', { 0: 5.4 });
const T33 = timesOf('3.3', { 0: 4.0 });

/** A straight trail that bends up and away in front: the leaders turn, and the line follows. */
const BEND = new Trail(smooth([[-1100, 350], [0, 350], [700, 345], [950, 330], [1150, 280], [1300, 190], [1420, 60], [1520, -120]], 30));
const BEND_HEAD = 1100 + 880;
/** The same bend the other way: down and away (3.2). */
const DOWN = new Trail(smooth([[-1100, 330], [0, 330], [700, 335], [950, 350], [1150, 400], [1300, 490], [1420, 620], [1520, 800]], 30));

/** Chapter 3: The leaders */
export const ch3: Record<string, Scene> = {
  // The same overhead herd, no riders. A handful at the front light up. They turn; the line behind them turns too.
  '3.1': (ctx) =>
    shot(ctx, T31, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        const lead = seg(f.t, T31.at[2] + 0.2, T31.at[2] + 1.0, ease.out);
        const go = seg(f.t, T31.at[2] + 1.0, T31.at[2] + 5.4, ease.io);
        const view: HerdView = { trail: BEND, head: BEND_HEAD + 520 * go, length: 1000, width: 36, life: f.life, leaders: lead };
        ground(c, f.life, 10);
        drawHerd(c, view);
        haze(c, 0, 360, 220, 90, C.dust, 0.3);
        const p = placeBeast(HERD[0], view);
        label(c, 'leaders', p.x, p.y - 40, lead * (1 - go), C.sun);
      }),
    ),

  // The riders return. The point riders nudge the lit leaders to one side; the whole mile-long line bends after them.
  '3.2': (ctx) =>
    shot(
      ctx,
      T32,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const back = seg(f.t, 0.1, 0.9, ease.out);
          const go = seg(f.t, T32.at[0] + 0.4, T32.at[0] + 5.4, ease.io);
          const nudge = seg(f.t, T32.at[0] + 0.1, T32.at[0] + 0.9, ease.out) * (1 - seg(f.t, T32.at[0] + 3.4, T32.at[0] + 4.4));
          const view: HerdView = { trail: DOWN, head: BEND_HEAD + 520 * go, length: 1000, width: 36, life: f.life, leaders: 1 };
          ground(c, f.life, 10);
          drawHerd(c, view);
          // the point riders lean in on the leaders' outside
          drawCrew(c, view, {
            alpha: () => back,
            lit: (r) => (r.role === 'point' ? 1 : 0.3),
            crew: CREW.map((r) => (r.role === 'point' && r.side < 0 ? { ...r, side: -1 + 0.4 * nudge, lag: r.lag - 0.02 * nudge } : r)),
          });
          haze(c, 0, 330, 220, 90, C.dust, 0.3);
        }),
      { cut: true },
    ),

  // Cattle drift forward, heads down, eating as they walk. Days flicker past over the moving herd.
  '3.3': (ctx) =>
    shot(
      ctx,
      T33,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          overhead(c, f, { view: { graze: 1 }, pace: 4, crew: { lit: () => 0.3 } });
          // days and nights: a slow, soft swell of dark (well under a flash's rate and contrast)
          const days = seg(f.t, T33.at[0] + 0.2, T33.at[0] + 4.0, ease.linear);
          const night = days > 0 && days < 1 ? 0.5 - 0.5 * Math.cos(days * Math.PI * 2 * 4) : 0;
          c.fillStyle = rgba(C.night, 0.45 * night);
          c.fillRect(0, 0, W, 900);
        }),
      { cut: true },
    ),

};
