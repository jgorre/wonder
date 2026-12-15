/**
 * 1.1: Texas, 1867. A plain in low golden light, and a mass of longhorns walking across it
 * against the sun: horns catching the light, dust hanging, a few riders at its edges. The
 * camera walks with the herd and leans in, slowly.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { lens, type Cam } from '../../herd/camera';
import { placeAll, rider, steer, trailThrough, type Beast, type Herd, type Placed } from '../../herd/herd';
import { dustOf, finish, paintHerd, type Sun } from '../../herd/render';
import { CATTLE } from '../../look';
import { cuesFor, saidBy } from './timing';

const CUES = cuesFor('1.1', 0.6, [0.5, 0.55, 0.6]);
export const T11 = { cues: CUES, seconds: saidBy('1.1', CUES) + 1.0 };

/** The camera, low on the herd's flank, looking into the sun. */
const S0 = 0.95;
const REACH = 1300;
const ELEV = 0.1157;
export const LOW_SUN: Sun = { bearing: Math.PI / 2 - Math.atan(230 / (S0 * REACH)), stretch: 5, across: 230, above: 40 };

/** Units a second: a herd on the trail ambles. */
export const PACE = 30;

/** The gathered herd: a mass of cattle to the horizon, all walking the same way. */
function gathered(): Herd {
  const rand = prng(41);
  const beasts: Beast[] = [];
  // rows by how large they are in the frame, nearest first: how many, and from where to where across it
  const rows: [number, number, number, number][] = [
    [0.95, 10, 200, 1420],
    [0.76, 14, 190, 1445],
    [0.6, 19, 205, 1440],
    [0.47, 25, 225, 1430],
    [0.37, 32, 245, 1415],
    [0.29, 41, 265, 1400],
    [0.23, 52, 285, 1385],
    [0.18, 64, 305, 1370],
    [0.14, 76, 325, 1355],
    [0.11, 84, 345, 1340],
    [0.088, 90, 365, 1325],
  ];
  const depth = (s: number) => (S0 / s - 1) * REACH;
  rows.forEach(([s, n, x0, x1], ri) => {
    const z = depth(s);
    const gap = ri < rows.length - 1 ? depth(rows[ri + 1][0]) - z : z - depth(rows[ri - 1][0]);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 + (rand() - 0.5) * 0.9) / n;
      beasts.push(steer(rand, (lerp(x0, x1, u) - 800) / s, z + (rand() - 0.5) * gap * 0.5, { near: ri < 1 }));
    }
  });
  // a few riders at its edges
  beasts.push(rider(rand, (1455 - 800) / 0.26, depth(0.26), { coat: 1 }));
  beasts.push(rider(rand, (112 - 800) / 0.6, depth(0.6), { coat: 0 }));
  beasts.push(rider(rand, (1512 - 800) / 0.8, depth(0.8), { coat: 3 }));
  return { trail: trailThrough([[0, 0], [6000, 0]], 200), beasts, speed: PACE };
}

let herd: Herd | null = null;
const placed: Placed[] = [];

export function paint11(c: Ctx, f: Frame) {
  herd ??= gathered();
  const time = f.life;
  const lean = seg(f.t, 0, T11.seconds, ease.sine);
  const S = S0 * lerp(1, 1.06, lean);
  const cam: Cam = { tx: PACE * time, tz: 0, elev: ELEV, S, k: 1 / REACH, px: 800, py: 675.5 };
  placeAll(herd, time, placed);
  const L = lens(cam);
  paintHerd(c, f, L, placed, { sun: LOW_SUN, time, f0: S0 * REACH, puffs: dustOf(herd, time, 110) });
  finish(c, f, L);
  // the film opens on the dark
  const open = 1 - seg(f.t, 0.1, 1.9, ease.out);
  if (open > 0.003) {
    c.globalAlpha = open;
    c.fillStyle = CATTLE.bg0;
    c.fillRect(0, 0, 1600, 900);
    c.globalAlpha = 1;
  }
}
