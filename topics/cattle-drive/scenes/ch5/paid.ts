/**
 * 5.3: the end of the job. Two pictures:
 *
 *  - The street at night. The stores are lit, and their light lies out across the street from
 *    every door and window; the moon throws the false fronts' shadows the other way. The
 *    riders come up the street out of the dark, into the light. Horses stand tied at the rails.
 *  - Morning, outside town. A few riders and their spare horses going back the way the herd
 *    came, with the end of the track behind them. All film long everything has travelled from
 *    left to right; they are the first thing in it to go the other way.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { HORSE_GAIT, strideOf } from '../../herd/anatomy';
import { lens, see, type Lens } from '../../herd/camera';
import { along, horse, rider, trailThrough, type Beast, type Placed, type Trail } from '../../herd/herd';
import { finish, paintHerd } from '../../herd/render';
import { TRAIL_SUN } from '../ch1/s17';
import { calm } from '../ch2/drive';
import { MOON, PALE, nightLight } from '../ch4/night';
import { softCut } from './cut';
import { STREET, onGround, townGround, townHitches, townLamps, townRoofs, townRoofsOnGround, townShadows, townWindows, type Cast, type TownFrame } from './town';
import { T53 } from './when';

const at = T53.at;
const STRIDE = strideOf(HORSE_GAIT);
const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** Night gives way to morning on "before heading home to Texas." */
const HOME: [number, number] = [at(1, 0.5) - 0.45, at(1, 0.5) + 0.45];

interface Rides {
  b: Beast;
  /** How far behind the first of them, and how far to the side. */
  back: number;
  side: number;
}
interface Paid {
  /** Coming up the street; standing tied; going home. */
  in: Rides[];
  tied: { b: Beast; x: number; z: number; a: number }[];
  home: Rides[];
}
/** A tied horse stands this far from its rail's line, on the boardwalk side; tied horses stand this far apart, nose to tail. */
const TIE_OFF = 21;
const TIE_GAP = 138;
let IN: Trail;
let WEST: Trail;
let made: Paid | null = null;
function thePaid(): Paid {
  if (made) return made;
  const rand = prng(5353);
  IN = trailThrough(
    [
      [STREET.x0 - 2200, STREET.z - 120],
      [STREET.x0 - 500, STREET.z - 10],
      [STREET.x1, STREET.z + 10],
    ],
    10,
  );
  WEST = trailThrough(
    [
      [-100, 780],
      [-2000, 700],
      [-4200, 500],
      [-7400, 240],
      [-13000, -100],
    ],
    10,
  );
  const riders = (n: number, gap: number, wide: number): Rides[] =>
    Array.from({ length: n }, (_, i) => ({ b: rider(rand, 0, 0, { coat: [1, 0, 3, 2, 4, 0, 1][i % 7] }), back: i * gap + (rand() - 0.5) * gap * 0.5, side: (i % 2 ? -1 : 1) * (wide * 0.4 + rand() * wide * 0.6) }));
  // Horses stand tied along the hitching rail in front of their store, nose to tail, on the
  // boardwalk side of it: the rail is between them and the street, and the riders come up the
  // middle. (The random numbers are drawn exactly as they always were, so nothing else moves.)
  const tied: Paid['tied'] = [];
  const hitches = townHitches();
  for (const [x, z, w, lamp] of townWindows()) {
    if (lamp < 0.7 || w < 60) continue;
    const south = z > STREET.z;
    const rail = hitches.filter(([x0, rz]) => rz > STREET.z === south && x0 <= x).reduce((a, b) => (b[0] > a[0] ? b : a));
    const group: Paid['tied'] = [];
    for (let i = 0; i < 2 + Math.floor(rand() * 2); i++) {
      const b = horse(rand, 0, 0, { scale: 1, coat: Math.floor(rand() * 8) });
      const jx = rand() * 10;
      const r = rand();
      group.push({ b, x: jx, z: rail[1] + (south ? 1 : -1) * TIE_OFF, a: (r < 0.5 ? 0 : Math.PI) + (r - (r < 0.5 ? 0.25 : 0.75)) * 0.12 });
    }
    const mid = (rail[0] + rail[2]) / 2;
    group.forEach((h, i) => (h.x += mid + (i - (group.length - 1) / 2) * TIE_GAP));
    tied.push(...group);
  }
  const home = riders(5, 150, 60);
  // (two spare horses go with them, led)
  for (let i = 0; i < 2; i++) home.push({ b: horse(rand, 0, 0, { scale: 1, coat: 5 + i * 2 }), back: 260 + i * 240, side: -150 - rand() * 30 });
  // (they come up the middle of the street: well inside the hitching rails)
  made = { in: riders(7, 190, 45), tied, home };
  return made;
}

const placed: Placed[] = [];
const put = (n: number, b: Beast, x: number, z: number, a: number, phase: number, still: number, saddled = false) => {
  const p = (placed[n] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
  p.b = b;
  p.x = x;
  p.z = z;
  p.a = a;
  p.phase = phase;
  p.still = still;
  p.saddled = saddled;
  b.show = 1;
};

const town: TownFrame = { sun: MOON, time: 0 };
const P = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };
const LAMPS = townLamps();
const ROOFS = townRoofsOnGround();
/** The moon is high over the town: its shadows are short. */
const HIGH_MOON: Cast = { bearing: MOON.bearing, stretch: 1.25 };
const WINDOWS = townWindows();

/** The street at night. */
function paintNightStreet(c: Ctx, f: Frame): Lens {
  const { t } = f;
  const W = thePaid();
  const u = seg(t, 0, HOME[1], calm);
  const L = lens({ tx: lerp(120, 260, u), tz: STREET.z - 60, elev: Math.PI / 2, S: lerp(0.35, 0.37, u), k: 1 / 9000, px: 800, py: 338 });
  let n = 0;
  // they come up the street at a walk, and the first of them are pulling up
  W.in.forEach((r) => {
    const s = 3250 + 52 * t - r.back;
    const p = along(IN, s);
    r.b.light = 0;
    put(n++, r.b, p.x - Math.sin(p.a) * r.side, p.z + Math.cos(p.a) * r.side, p.a, r.b.phase0 + s / STRIDE, 0);
  });
  for (const h of W.tied) put(n++, h.b, h.x, h.z, h.a, 0.1, 1, true);
  placed.length = n;
  town.sun = HIGH_MOON;
  town.time = f.life;
  town.train = undefined;
  paintHerd(c, f, L, placed, {
    sun: MOON,
    time: f.life,
    f0: 1040,
    focus: [800, 380],
    light: PALE,
    // (faint: under the lamps the moon's shadows are all but lost)
    shadow: 0.24,
    cast: HIGH_MOON,
    beyond: (g, l) => townGround(g, l, town),
    casts: (g, l) => {
      townShadows(g, l, town);
      // (in the street itself there is lamplight from both sides: the moon throws no shadow there)
      const K = g.getTransform().a;
      g.save();
      onGround(g, l, K);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.fillRect(STREET.x0 - 900, STREET.z - STREET.half, STREET.x1 - STREET.x0 + 1800, STREET.half * 2);
      g.restore();
      g.setTransform(K, 0, 0, K, 0, 0);
    },
    over: (g, l) => townRoofs(g, l, town),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  const sx = (x: number) => L.px + (x - L.tx) * L.S;
  const sy = (z: number) => L.py - (z - L.tz) * L.S;
  // the lamps: every lit front throws its light out across the street
  nightLight(c, 0.8, 0, (pool, shade) => {
    LAMPS.forEach(([x, z, r, a], i) => {
      const live = 0.93 + 0.07 * Math.sin(f.life * (1.1 + (i % 5) * 0.23) + i * 1.7);
      pool(sx(x), sy(z), r * 1.5 * L.S, '255,176,96', 0.9 * a * live);
      pool(sx(x), sy(z), r * 0.6 * L.S, '255,214,150', 0.5 * a * live);
    });
    for (const [x, z, w, d] of ROOFS) shade(sx(x), sy(z + d), w * L.S, d * L.S);
  });
  // the windows and doors themselves, seen from above as a line of light along the foot of each front
  WINDOWS.forEach(([x, z, w, a], i) => {
    const live = 0.9 + 0.1 * Math.sin(f.life * (1.1 + (i % 5) * 0.23) + i * 1.7);
    const s = see(L, x, 0, z, P);
    c.fillStyle = `rgba(255,224,160,${0.9 * a * live})`;
    c.fillRect(s.x - (w / 2) * L.S, s.y - 1.6, w * L.S, 3.2);
    glow(c, s.x, s.y + (z > STREET.z ? 5 : -5), 60 * L.S + 8, '#FFB45C', 0.5 * a * live);
    glow(c, s.x, s.y, 9, '#FFF0CF', 0.7 * a * live);
  });
  finish(c, f, L);
  return L;
}

const HOME_WORN: [number, number][] = [
  [-13000, -100],
  [-7400, 240],
  [-4200, 500],
  [-2000, 700],
  [-40, 780],
];
/** Morning: the way home. */
function paintHome(c: Ctx, f: Frame): Lens {
  const { t } = f;
  const W = thePaid();
  // (they go on riding through the hold: the shot's own clock runs on after its words)
  const since = Math.max(t, f.life) - HOME[0];
  const u = seg(Math.max(t, f.life), HOME[0], T53.seconds + 6, calm);
  const L = lens({ tx: lerp(-2700, -3300, u), tz: 470, elev: Math.PI / 2, S: lerp(0.26, 0.275, u), k: 1 / 9000, px: 800, py: 338 });
  let n = 0;
  W.home.forEach((r) => {
    const s = 2300 + 62 * since - r.back;
    const p = along(WEST, s);
    r.b.light = r.b.kind === 'rider' ? 0.55 : 0;
    put(n++, r.b, p.x - Math.sin(p.a) * r.side, p.z + Math.cos(p.a) * r.side, p.a, r.b.phase0 + s / STRIDE, 0);
  });
  placed.length = n;
  town.sun = TRAIL_SUN;
  town.time = f.life;
  town.train = undefined;
  paintHerd(c, f, L, placed, {
    sun: TRAIL_SUN,
    time: f.life,
    f0: 1040,
    far: true,
    focus: [700, 330],
    meadow: { a: 0.62, worn: { line: HOME_WORN, half: 230, a: 1 } },
    beyond: (g, l) => townGround(g, l, town),
    casts: (g, l) => townShadows(g, l, town),
    over: (g, l) => townRoofs(g, l, town),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  finish(c, f, L);
  void smooth;
  return L;
}

export function paint53(c: Ctx, f: Frame) {
  softCut(
    c,
    f,
    seg(f.t, HOME[0], HOME[1]),
    (g) => void paintNightStreet(g, f),
    (g) => void paintHome(g, f),
  );
}
export const REHEARSE53 = [0.5, HOME[1] + 0.5];
