/**
 * 1.7: twelve riders, 3,000 animals, 800 miles. The herd on the trail, walking past side-on
 * against the sun; then the camera rises straight up over it. The silhouettes close like a
 * book, their shadows open out along the ground, the land comes up gold, and the herd is a
 * shape on it.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { lens, type Cam } from '../../herd/camera';
import { along, edgeAt, placeAll, rider, strungOut, trailThrough, type Herd, type Placed } from '../../herd/herd';
import { dustOf, finish, paintHerd, rehearseHerd, type Sun } from '../../herd/render';
import { cuesFor, saidBy } from './timing';
import { PACE } from './s11';

const CUES = cuesFor('1.7', 0.6, [0.5]);
/** The rise: when it starts, and how long it takes. */
const RISE = { at: CUES[1] - 0.2, takes: 5.6 };
export const T17 = { cues: CUES, seconds: Math.max(saidBy('1.7', CUES) + 0.8, RISE.at + RISE.takes + 0.6), rise: RISE };

const REACH = 1300;
const LOW = { elev: 0.09, S: 0.8, py: 640 };
const HIGH = { elev: Math.PI / 2, S: 0.4, py: 372, reach: 9000 };
export const TRAIL_SUN: Sun = { bearing: Math.PI / 2 - Math.atan(230 / (LOW.S * REACH)), stretch: 2.4, across: 230, above: 40 };

/** How far back from its leaders the herd reaches, and where along it the camera looks: low down, at its middle; from above, at its front half. */
const LENGTH = 4800;
const LOW_BACK = 2500;
const HIGH_BACK = 1300;

/** Where the leaders are on the trail when the shot begins. */
let front = 0;

function onTheTrail(): Herd {
  // it runs straight past the low camera, then bends away towards the sun
  const trail = trailThrough(
    [
      [-5400, -760],
      [-3700, -540],
      [-2300, -170],
      [-1000, 0],
      [800, 0],
      [1900, 200],
      [2800, 700],
      [3600, 1350],
      [4500, 2150],
      [6600, 4000],
    ],
    12,
  );
  // the low camera looks at where the trail crosses x = 0
  const mid = trail.pts.findIndex((p) => p.x >= 0) * trail.gap;
  front = mid + LOW_BACK;
  const herd = strungOut({ trail, speed: PACE, front, length: LENGTH, half: 280, count: 230, gapAlong: 128, gapAcross: 70, leaders: 5, seed: 6 });
  const rand = prng(17);
  // the riders: point either side of the leaders, swing and flank in pairs down the sides, drag behind
  const beside = (back: number, side: 1 | -1, out: number, coat: number) => {
    const s = front - back;
    const e = edgeAt(herd, s);
    herd.beasts.push(rider(rand, s, side > 0 ? e.left + out : e.right - out, { coat }));
  };
  beside(40, 1, 150, 0);
  beside(90, -1, 160, 1);
  beside(1300, 1, 170, 2);
  beside(1420, -1, 175, 3);
  beside(2560, 1, 170, 1);
  beside(2450, -1, 190, 4);
  herd.beasts.push(rider(rand, front - LENGTH - 60, 120, { coat: 3 }));
  herd.beasts.push(rider(rand, front - LENGTH - 110, -20, { coat: 0 }));
  herd.beasts.push(rider(rand, front - LENGTH - 40, -170, { coat: 2 }));
  // the trail boss, out ahead
  herd.beasts.push(rider(rand, front + 400, -10, { coat: 1, drift: [0, 0, 0] }));
  return herd;
}

let herd: Herd | null = null;
const placed: Placed[] = [];

export function cam17(t: number, time: number): Cam {
  const u = seg(t, RISE.at, RISE.at + RISE.takes, ease.io);
  const at = along(herd!.trail, front - lerp(LOW_BACK, HIGH_BACK, u) + PACE * time);
  return {
    tx: at.x,
    tz: at.z,
    elev: lerp(LOW.elev, HIGH.elev, u),
    S: Math.exp(lerp(Math.log(LOW.S), Math.log(HIGH.S), u ** 1.15)),
    k: 1 / lerp(REACH, HIGH.reach, u * u),
    px: 800,
    // (as the ground opens out under the camera the herd is lifted clear of the words)
    py: lerp(LOW.py, HIGH.py, 1 - (1 - u) ** 2.6),
  };
}

function ready(): Herd {
  if (!herd) {
    herd = onTheTrail();
    // the animals nearest the low camera are drawn fresh every frame
    const near = herd.beasts.filter((b) => Math.abs(b.s0 - (front - LOW_BACK)) < 1500).sort((a, b) => a.off - b.off);
    near.slice(0, 13).forEach((b) => (b.near = true));
  }
  return herd;
}

function herdAt(c: Ctx, f: Frame) {
  const h = ready();
  const time = f.life;
  placeAll(h, time, placed);
  const L = lens(cam17(f.t, time));
  paintHerd(c, f, L, placed, { sun: TRAIL_SUN, time, f0: LOW.S * REACH, puffs: dustOf(h, time, 110), focus: [760, 330] });
  return L;
}

let rehearsed = false;
/**
 * Paint every picture the rise will need, once, before the shot plays (the shot before the
 * guess calls this too, where a moment's work is not seen).
 */
export function rehearse17() {
  if (rehearsed) return;
  rehearsed = true;
  const moments: number[] = [0, 3];
  for (let t = RISE.at; t <= RISE.at + RISE.takes + 4; t += 0.2) moments.push(t);
  rehearseHerd(moments, herdAt);
}

export function paint17(c: Ctx, f: Frame) {
  finish(c, f, herdAt(c, f));
}
