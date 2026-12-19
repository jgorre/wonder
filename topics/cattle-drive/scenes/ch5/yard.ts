/**
 * 5.2: what becomes of the herd. Three pictures, one for each sentence, each dissolving into
 * the next:
 *
 *  - The grass outside town. The herd is spread out with its heads down; the pens and the
 *    train are waiting beyond it. A rider comes out from the town to the trail boss: the buyer.
 *  - The stock pens. Cattle are walked up the alley and into a pen, and from the pen up the
 *    chute into a car. The engine's long shadow lies on the open ground south of the track.
 *    Then the train pulls out, east.
 *  - The map of Chapter 1. A light runs back along the track it laid then, from the end of the
 *    line to Chicago, and on from Chicago to New York.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { HORSE_GAIT, STEER_GAIT, strideOf } from '../../herd/anatomy';
import { lens, type Lens } from '../../herd/camera';
import { along, rider, steer, trailThrough, type Beast, type Placed, type Trail } from '../../herd/herd';
import { finish, paintHerd } from '../../herd/render';
import { CATTLE, hairLabel } from '../../look';
import { CHICAGO, RAIL, RAILHEAD, at as onMap, letteringAt, pointOn, route } from '../ch1/map';
import { mapShot } from '../ch1/s12';
import { MAP_AFTER_13 } from '../ch1/s13';
import { TRAIL_SUN } from '../ch1/s17';
import { calm } from '../ch2/drive';
import { softCut } from './cut';
import { CHUTE, DOOR, YARD, townGround, townRoofs, townShadows, type TownFrame } from './town';
import { waiting } from '../ch1/timing';
import { T52 } from './when';

const at = T52.at;
const STRIDE = strideOf(STEER_GAIT);
const HSTRIDE = strideOf(HORSE_GAIT);
const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};

// ------------------------------------------------------------------ when

/** The grass gives way to the pens as the second sentence begins; the pens to the map as the third does. */
const TO_PENS: [number, number] = [T52.cues[1] - 0.8, T52.cues[1] - 0.1];
const TO_MAP: [number, number] = [T52.cues[2] - 0.4, T52.cues[2] + 0.3];
/** The buyer reaches the trail boss: "until a buyer comes." */
const MET = at(0, 0.9);
/** The last animal is in the car, and the train starts: "and sent east." */
const GO = at(1, 0.5);
/** How the train gathers way: slowly, as a heavy thing does. */
const gone = (t: number) => 40 * Math.max(0, t - GO) ** 2;

// ------------------------------------------------------------------ who is there

interface Stands {
  b: Beast;
  x: number;
  z: number;
  a: number;
}
interface Grazes extends Stands {
  pace: number;
}
interface Files {
  b: Beast;
  back: number;
  side: number;
}
interface Yard {
  grazing: Grazes[];
  penned: Stands[];
  alley: Files[];
  chute: Files[];
  /** The hands holding the herd on the grass, the trail boss, and the two working the pens. */
  hands: Stands[];
  boss: Stands;
  buyer: Beast;
  drover: Beast;
  heads: Set<Beast>;
}
/** The herd on the grass: where its middle is, and how far it spreads. */
const GRASS = { x: -5700, z: 100, rx: 2000, rz: 1020 };
/** The way the buyer rides out; the way up the alley and into the pen; the way from the pen up the chute. */
let OUT: Trail;
let ALLEY: Trail;
let UP: Trail;
const ALLEY_PACE = 46;
const UP_PACE = 124;

let made: Yard | null = null;
function theYard(): Yard {
  if (made) return made;
  const rand = prng(5252);
  OUT = trailThrough(
    [
      [-1500, 2250],
      [-2400, 2060],
      [-2900, 1700],
      [-3130, 1100],
      [-3180, 640],
      [-3170, 480],
    ],
    10,
  );
  ALLEY = trailThrough(
    [
      [-3400, 640],
      [-1300, 740],
      [-100, 780],
      [545, 780],
      [640, 742],
      [676, 640],
      [692, 520],
      [700, 380],
    ],
    10,
  );
  UP = trailThrough(
    [
      [640, 600],
      [712, 440],
      [CHUTE, 300],
      [CHUTE, DOOR - 30],
    ],
    8,
  );
  const heads = new Set<Beast>();
  const grazing: Grazes[] = [];
  for (let tries = 0; grazing.length < 400 && tries < 60000; tries++) {
    const a = rand() * TAU;
    const r = rand() ** 0.6;
    const x = GRASS.x + Math.cos(a) * r * GRASS.rx;
    const z = GRASS.z + Math.sin(a) * r * GRASS.rz;
    if (grazing.some((g) => ((g.x - x) / 150) ** 2 + ((g.z - z) / 100) ** 2 < 1)) continue;
    const b = steer(rand, 0, 0);
    // (most have their heads down; a few are walking to better grass)
    const down = rand() < 0.86;
    if (down) heads.add(b);
    grazing.push({ b, x, z, a: 0.3 + (rand() - 0.5) * 2.6 + (rand() < 0.2 ? Math.PI : 0), pace: down ? 2.5 + rand() * 5 : 16 + rand() * 10 });
  }
  const penned: Stands[] = [];
  const fill = (x0: number, x1: number, z0: number, z1: number, n: number) => {
    const from = penned.length;
    for (let tries = 0; penned.length < from + n && tries < 4000; tries++) {
      const x = lerp(x0 + 62, x1 - 62, rand());
      const z = lerp(z0 + 50, z1 - 50, rand());
      if (penned.slice(from).some((p) => ((p.x - x) / 112) ** 2 + ((p.z - z) / 66) ** 2 < 1)) continue;
      penned.push({ b: steer(rand, 0, 0), x, z, a: (rand() - 0.5) * 1.6 + (rand() < 0.45 ? Math.PI : 0) });
    }
  };
  const { x0, z0, z1, alley } = YARD;
  for (const i of [0, 1, 2, 3]) fill(x0 + i * 500 + (i ? 0 : 0), i === 0 ? 400 : x0 + (i + 1) * 500 + (i === 3 ? 0 : 0), alley[1], z1, 17);
  for (const i of [0, 2, 3]) fill(i === 0 ? x0 : 400 + (i - 1) * 500 + (i === 2 ? 0 : 0), i === 0 ? 400 : 400 + i * 500, z0, alley[0], 17);
  // the pen that is being loaded from: a few waiting their turn, out of the way of the rest
  fill(400, 610, z0, alley[0] - 40, 6);
  fill(800, 900, z0 + 60, alley[0], 3);
  const alleyFile: Files[] = [];
  for (let i = 0; i < 15; i++) alleyFile.push({ b: steer(rand, 0, 0), back: i * 104 + (rand() - 0.5) * 30, side: (rand() - 0.5) * 34 });
  const chute: Files[] = [];
  for (let i = 0; i < 4; i++) chute.push({ b: steer(rand, 0, 0), back: i * 92 + (rand() - 0.5) * 10, side: 0 });
  const hand = (x: number, z: number, a: number, coat: number): Stands => ({ b: rider(rand, 0, 0, { coat }), x, z, a });
  // (by the pens, close to, a hand's light is a small thing: the day is bright here)
  const hands = [hand(GRASS.x + 1500, GRASS.z + 1130, -0.6, 0), hand(GRASS.x + 1750, GRASS.z - 1000, 0.5, 3), hand(GRASS.x - 600, GRASS.z + 1240, -1.2, 2), hand(835, 640, Math.PI * 0.82, 4)];
  const boss = hand(-3290, 430, 0.5, 1);
  // (the buyer rides a grey: the one horse on this drive nobody has seen before)
  const buyer = rider(rand, 0, 0, { coat: 9 });
  const drover = rider(rand, 0, 0, { coat: 2 });
  made = { grazing, penned, alley: alleyFile, chute, hands, boss, buyer, drover, heads };
  return made;
}

const placed: Placed[] = [];
/** Where everything is at `t`. The cattle on their way through the pens are only there once the picture is of the pens. */
function place(t: number, pens: boolean): Placed[] {
  const Y = theYard();
  let n = 0;
  const put = (b: Beast, x: number, z: number, a: number, phase: number, still: number, show = 1) => {
    const p = (placed[n++] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = b;
    p.x = x;
    p.z = z;
    p.a = a;
    p.phase = phase;
    p.still = still;
    b.show = show;
    return p;
  };
  if (!pens)
    for (const g of Y.grazing) {
      const d = g.pace * t;
      put(g.b, g.x + Math.cos(g.a) * d, g.z + Math.sin(g.a) * d, g.a, g.b.phase0 + d / (STRIDE * g.b.scale), 0);
    }
  for (const s of Y.penned) put(s.b, s.x, s.z, s.a, s.b.phase0, 1);
  for (const h of Y.hands) put(h.b, h.x, h.z, h.a, 0.1, 1);
  put(Y.boss.b, Y.boss.x, Y.boss.z, Y.boss.a, 0.1, 1);
  if (!pens) {
    // the buyer: out from the town at a good walk, slowing as he comes up to the boss
    const left = 1500 * (1 - seg(t, MET - 9, MET)) ** 2;
    const p = along(OUT, OUT.length - 30 - left);
    put(Y.buyer, p.x, p.z, p.a, Y.buyer.phase0 - left / HSTRIDE, smooth((t - MET + 0.3) / 0.5));
  } else {
    const tau = t - TO_PENS[0];
    const gate = 3930;
    Y.alley.forEach((q, i) => {
      const s = gate + ALLEY_PACE * tau - q.back;
      // (in the pen they come to a stand, one behind another)
      const stop = ALLEY.length - 20 - i * 96;
      const on = Math.min(s, stop);
      const p = along(ALLEY, on);
      const side = q.side * (1 - smooth((on - (gate - 200)) / 200) * 0.5);
      put(q.b, p.x - Math.sin(p.a) * side, p.z + Math.cos(p.a) * side, p.a, q.b.phase0 + on / (STRIDE * q.b.scale), smooth((s - stop) / 30 + 0.5));
    });
    const back = Y.alley.length * 104 + 90;
    const dp = along(ALLEY, gate + ALLEY_PACE * tau - back);
    put(Y.drover, dp.x, dp.z, dp.a, Y.drover.phase0 + (ALLEY_PACE * tau) / HSTRIDE, 0);
    Y.chute.forEach((q) => {
      const s = UP.length - 60 + UP_PACE * tau - q.back;
      const p = along(UP, Math.min(s, UP.length));
      // (it goes in at the car's door, and is gone)
      put(q.b, p.x, p.z, p.a, q.b.phase0 + s / (STRIDE * q.b.scale), 0, 1 - smooth((s - (UP.length - 58)) / 50));
    });
  }
  placed.length = n;
  return placed;
}

// ------------------------------------------------------------------ the two pictures of the place

const town: TownFrame = { sun: TRAIL_SUN, time: 0, train: 0, steam: 0.2, trainAt: gone };
const WORN: [number, number][] = [
  [-9000, 120],
  [-7400, 240],
  [-4200, 500],
  [-2000, 700],
  [-40, 780],
];

function paintPlace(c: Ctx, f: Frame, pens: boolean): Lens {
  const { t } = f;
  const Y = theYard();
  const u = pens ? seg(t, TO_PENS[0], TO_MAP[1], calm) : seg(t, 0, TO_PENS[1], calm);
  const L = lens(
    pens
      ? { tx: lerp(880, 930, u), tz: 372, elev: Math.PI / 2, S: lerp(0.3, 0.315, u), k: 1 / 9000, px: 800, py: 312 }
      : { tx: lerp(-2050, -1900, u), tz: 440, elev: Math.PI / 2, S: lerp(0.186, 0.198, u), k: 1 / 9000, px: 800, py: 338 },
  );
  town.time = f.life;
  town.train = gone(t);
  town.steam = 0.2 + 0.8 * smooth((t - GO + 0.6) / 1.6);
  paintHerd(c, f, L, place(t, pens), {
    sun: TRAIL_SUN,
    time: f.life,
    f0: 1040,
    far: !pens,
    focus: pens ? [800, 320] : [760, 330],
    meadow: { a: 0.62, worn: { line: WORN, half: 230, a: 1 } },
    graze: (b) => (Y.heads.has(b) ? 1 : 0),
    beyond: (g, lens) => townGround(g, lens, town),
    casts: (g, lens) => townShadows(g, lens, town),
    over: (g, lens) => townRoofs(g, lens, town),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  finish(c, f, L);
  return L;
}

// ------------------------------------------------------------------ the map east

/** On from Chicago: by Toledo, Cleveland, Buffalo and Albany to New York. */
const EAST = route([
  [-87.63, 41.88],
  [-83.55, 41.65],
  [-81.69, 41.5],
  [-78.88, 42.89],
  [-73.76, 42.65],
  [-74.0, 40.71],
]);
const NEW_YORK = onMap(-74.0, 40.71);
const MID: [number, number] = [(RAILHEAD[0] + NEW_YORK[0]) / 2, (RAILHEAD[1] + NEW_YORK[1]) / 2 + 26];

/**
 * While the shot waits, the trains go on going east: one more light sets out from the end of
 * the line, runs to Chicago and on to New York, and then another. Each comes out of nothing
 * at the end of the track and is gone into New York's light.
 */
const TRAINS = { from: 0.5, takes: 8 };
const wait52 = waiting();

function paintEast(c: Ctx, f: Frame) {
  const { t } = f;
  const z = lerp(1.5, 1.57, seg(t, TO_MAP[0], T52.seconds, calm));
  const small = letteringAt(z);
  const toChicago = seg(t, at(2, 0.0), at(2, 0.36), ease.io);
  const toNewYork = seg(t, at(2, 0.44), at(2, 0.96), ease.io);
  mapShot(
    c,
    f,
    { ...MAP_AFTER_13, show: 1, trail: 1, zoom: z },
    (g) => {
      // the track east of Chicago, laid as the light goes along it
      const upto = toNewYork * EAST.length;
      if (toNewYork > 0) {
        g.save();
        g.strokeStyle = 'rgba(255,236,206,0.9)';
        g.lineWidth = 1.15 * z ** -0.7;
        g.beginPath();
        for (let d = 0; d <= upto; d += 2) {
          const p = pointOn(EAST, d);
          if (d) g.lineTo(p.x, p.y);
          else g.moveTo(p.x, p.y);
        }
        g.stroke();
        g.strokeStyle = 'rgba(255,236,206,0.55)';
        g.lineWidth = z ** -0.7;
        g.beginPath();
        for (let d = 4; d <= upto; d += 5.5) {
          const p = pointOn(EAST, d);
          g.moveTo(p.x - Math.sin(p.a) * 2.6, p.y + Math.cos(p.a) * 2.6);
          g.lineTo(p.x + Math.sin(p.a) * 2.6, p.y - Math.cos(p.a) * 2.6);
        }
        g.stroke();
        g.restore();
      }
      // the train: a light on the line
      const p = toNewYork > 0 ? pointOn(EAST, upto) : pointOn(RAIL, RAIL.length * (1 - toChicago));
      const here = toNewYork >= 1 ? 0.5 + 0.12 * Math.sin(f.life * 1.7) : 1;
      glow(g, p.x, p.y, 34, CATTLE.gold, 0.8 * here);
      glow(g, p.x, p.y, 11, CATTLE.hot, here);
      // (while the shot waits) the next train, and the next
      const w = wait52(f);
      if (w > TRAINS.from) {
        const u = ((w - TRAINS.from) / TRAINS.takes) % 1;
        const d = u * (RAIL.length + EAST.length);
        const q = d < RAIL.length ? pointOn(RAIL, RAIL.length - d) : pointOn(EAST, d - RAIL.length);
        const lit = Math.sin(Math.PI * u) ** 0.5;
        glow(g, q.x, q.y, 34, CATTLE.gold, 0.8 * lit);
        glow(g, q.x, q.y, 11, CATTLE.hot, lit);
      }
      // Chicago takes most of them: its light swells as the train comes in
      const taken = seg(t, at(2, 0.3), at(2, 0.5), ease.out);
      glow(g, CHICAGO[0], CHICAGO[1], 46, CATTLE.gold, 0.5 * taken);
      const there = seg(t, at(2, 0.9), at(2, 1.1), ease.out);
      glow(g, NEW_YORK[0], NEW_YORK[1], 40, CATTLE.gold, 0.5 * there);
      hairLabel(g, 'New York', NEW_YORK[0] + 13, NEW_YORK[1] + 15, 13 * small, CATTLE.ink, 0.9 * seg(t, at(2, 0.72), at(2, 0.98)), 'left');
    },
    undefined,
    (g) => {
      g.translate(800, 318);
      g.scale(z, z);
      g.translate(-MID[0], -MID[1]);
    },
  );
}

export function paint52(c: Ctx, f: Frame) {
  const { t } = f;
  const toMap = seg(t, TO_MAP[0], TO_MAP[1]);
  if (toMap > 0)
    return softCut(
      c,
      f,
      toMap,
      (g) => void paintPlace(g, f, true),
      (g) => paintEast(g, f),
    );
  softCut(
    c,
    f,
    seg(t, TO_PENS[0], TO_PENS[1]),
    (g) => void paintPlace(g, f, false),
    (g) => void paintPlace(g, f, true),
  );
}
/** Moments worth rehearsing: one of each picture. */
export const REHEARSE52 = [0.5, TO_PENS[1] + 0.5, GO + 1, T52.seconds - 1];
