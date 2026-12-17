/**
 * 4.1 to 4.4: the river.
 *
 *  4.1  The drive from high up, as Chapter 2 left it, on open land under passing cloud. The
 *       camera drifts ahead of the herd and finds what lies across its way.
 *  4.2  The herd comes up to the bank and stops. The water goes by, fast.
 *  4.3  The line swims straight across; on "they swim in a circle" its leaders turn back on
 *       themselves; the ring; a rider breaks it.
 *  4.4  The far bank. A saddled horse comes out of the water with nobody on it.
 *
 * The camera is calm throughout: one slow move a shot. What happens is in the herd.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { lens } from '../../herd/camera';
import { placeAll, trailThrough, type Herd, type Placed } from '../../herd/herd';
import { finish, paintHerd } from '../../herd/render';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';
import { FRONT0, calm, dustOver, theDrive } from '../ch2/drive';
import { BREAK, TURN_AT, paintCrossing, ride, type Keys } from './crossing';
import { depth, paintRiver } from './river';
import { T41, T42, T43, T44 } from './when';

const log = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));

// ------------------------------------------------------------------ 4.1

/** The drive on a straight piece of trail that ends at the river: its leaders are `SHORT` from the water as the shot opens. */
const START = -60000;
const SHORT = 3300;
let coming: Herd | null = null;
const walking: Placed[] = [];
/** Cloud shadows on the land: where each is as the shot opens, how large, how dark. They all go the same way, slowly. */
const CLOUDS: [number, number, number, number, number][] = [
  [-15500, 2400, 3300, 1500, 0.34],
  [-9800, -3600, 4200, 1700, 0.4],
  [-5200, 3900, 2600, 1200, 0.3],
  [-1300, -1200, 3800, 1600, 0.42],
  [3400, 3000, 4600, 1900, 0.46],
  [6200, -3400, 3600, 1500, 0.4],
];
const WIND = [210, -64];

export function paint41(c: Ctx, f: Frame) {
  const d = theDrive();
  coming ??= { trail: trailThrough([[START, 0], [START / 2, 0], [0, 0]], 12), beasts: d.herds[0].beasts, speed: PACE };
  for (const h of d.hands) {
    h.beast.show = h.role === 'cook' || h.role === 'wrangler' ? 0 : 1;
    h.beast.light = 1;
  }
  const t = f.life;
  const time = (-SHORT - START - FRONT0) / PACE + t;
  placeAll(coming, time, walking);
  const front = -SHORT + PACE * t;
  // one move: from over the herd to ahead of it, where the river is
  const u = seg(f.t, 0.4, T41.at(2, 1.0) + 0.6, calm);
  const S = log(0.082, 0.112, u);
  const L = lens({ tx: lerp(front - 6700, front + 1700, u), tz: lerp(260, 120, u), elev: Math.PI / 2, S, k: 1 / 9000, px: 800, py: 360 });
  paintHerd(c, f, L, walking, {
    sun: TRAIL_SUN,
    time,
    f0: 1040,
    far: true,
    focus: [lerp(800, 900, u), 350],
    cloud: dustOver(coming.trail, front - START, time, 0.8, S),
    meadow: { a: 0.5 },
    under: (g, lens) => paintRiver(g, lens, { time, drift: true }),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  // the weather: shadows of cloud going over the land, and more of them ahead
  c.globalCompositeOperation = 'multiply';
  for (const [x0, z0, rx, rz, a] of CLOUDS) {
    const x = L.px + (x0 + WIND[0] * t - L.tx) * S;
    const y = L.py - (z0 + WIND[1] * t - L.tz) * S;
    c.save();
    c.translate(x, y);
    c.scale(rx * S, rz * S);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(96,62,110,${a})`);
    g.addColorStop(0.55, `rgba(96,62,110,${a * 0.72})`);
    g.addColorStop(1, 'rgba(96,62,110,0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  c.globalCompositeOperation = 'source-over';
  finish(c, f, L);
}

// ------------------------------------------------------------------ 4.2

/** The riders come along the water's edge from either side and stop to look at it; one stays behind the herd. */
const AT_BANK: Keys[] = [
  [
    [0.4, -92, 930],
    [5.2, -66, 300],
  ],
  [
    [1.0, -88, -860],
    [5.9, -62, -330],
  ],
  [
    [0, -1560, 560],
    [3.5, -1420, 545],
  ],
];
const FACING = [-Math.PI / 2, Math.PI / 2, 0];

export function paint42(c: Ctx, f: Frame) {
  const t = f.life;
  const u = seg(f.t, 0.3, T42.seconds - 0.4, calm);
  const L = paintCrossing(
    c,
    f,
    {
      t: -1,
      arriving: t + 2.2,
      riders: (i, p) => {
        p.b.show = 1;
        p.b.light = 1;
        return ride(p, AT_BANK[i], t, FACING[i]);
      },
    },
    { x: lerp(-520, 230, u), z: lerp(-30, -90, u), S: log(0.5, 0.56, u) },
    100 + t,
    true,
  );
  finish(c, f, L);
}

// ------------------------------------------------------------------ 4.3

/**
 * The rider who breaks the ring goes down to the water beside the leaders and swims with them, on
 * the line's upstream side. When they turn he is carried past, and comes back to the ring's
 * shoulder. There he turns for the far bank, and the line that was coming to the ring follows him
 * across instead. Another goes ahead of the leaders and waits in the shallows under the far bank.
 * The third brings the rest of the herd down to the water. (They are already on their way as the
 * shot opens, from where 4.2 left them.)
 */
const IN_WATER: Keys[] = [
  [
    [-0.6, -66, 300],
    [3.2, 60, 190],
    [TURN_AT, 800, 66],
    [TURN_AT + 2.4, 1030, 36],
    [BREAK - 3.1, 1040, 44],
    [BREAK - 1.0, 940, 40],
    [BREAK + 5.4, 1700, -60],
    [BREAK + 9.6, 1830, 330],
  ],
  [
    [-0.6, -62, -330],
    [9.0, 1180, -420],
    [13.0, 1596, -480],
  ],
  [
    [-0.6, -760, 430],
    [7.0, -120, 345],
  ],
];

/** How far the shot's own clock has run ahead of its words (they can be held back for a clip that is slow to arrive). */
let ahead = 0;

export function paint43(c: Ctx, f: Frame) {
  // what happens keeps to the words while they last, and runs on after them
  if (f.t < f.duration) ahead = f.life - f.t;
  const t = f.life - ahead;
  // one move, with the leaders, from the bank out to the middle of the river; and when the ring is broken, on towards the far bank
  const u = seg(f.t, 0.2, TURN_AT + 2.2, calm);
  const v = seg(f.t, BREAK + 0.8, T43.seconds - 0.1, calm);
  const L = paintCrossing(
    c,
    f,
    {
      t,
      riders: (i, p) => {
        p.b.show = 1;
        p.b.light = 1;
        return ride(p, IN_WATER[i], t, 0);
      },
    },
    { x: lerp(lerp(330, 960, u), 1240, v), z: lerp(lerp(-90, -310, u), -250, v), S: lerp(log(0.57, 0.68, u), 0.62, v) },
    200 + t,
  );
  finish(c, f, L);
}

// ------------------------------------------------------------------ 4.4

/** Two riders sit their horses at the water's edge, looking down the river. A horse comes across to them, alone. */
const WAITING: [number, number, number][] = [
  [2010, -610, Math.PI * 0.97],
  [2150, -655, Math.PI * 1.03],
];
const ALONE: Keys = [
  [0, 1330, -790],
  [6.2, 1716, -706],
  [10.4, 1856, -648],
];

export function paint44(c: Ctx, f: Frame) {
  const t = f.life;
  const u = seg(f.t, 0, T44.seconds, calm);
  const L = paintCrossing(
    c,
    f,
    {
      t: 400,
      riders: (i, p) => {
        p.b.show = i < 2 ? 1 : 0;
        p.b.light = 1;
        if (i < 2) {
          [p.x, p.z, p.a] = WAITING[i];
          p.phase = 0;
          p.still = 1;
          p.swim = depth(p.x, p.z);
        }
        return 0;
      },
      alone: (p) => {
        const speed = ride(p, ALONE, t, 0.2);
        // (out of the water it only walks: slowly, and then not at all)
        p.still = clamp(p.still ?? 0);
        return speed;
      },
    },
    { x: lerp(1700, 1800, u), z: lerp(-560, -600, u), S: log(0.74, 0.84, u) },
    300 + t,
  );
  finish(c, f, L);
}
