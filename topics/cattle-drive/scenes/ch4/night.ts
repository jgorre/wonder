/**
 * The night (4.5 to 4.8): the herd asleep, the thunder, the run, and the mill.
 *
 * The night is a place: the same land, under a moon. It is painted by the day's own painter
 * (`paintHerd`) in a plain white light, and then the night is laid over it as light, not as
 * dark: a map of how much light falls where (the moon's, faint and blue, everywhere; a warm
 * pool round each rider's lantern and round the camp fire; the leaders' gold) multiplies the
 * picture. So the cattle are cattle, asleep on real ground with the moon's long shadows beside
 * them, and whatever a lantern passes is seen in its light. Lightning is the same map gone
 * white for an instant.
 *
 * Where everything is follows from the clock alone:
 *  - the bed ground: every animal lying where it lies, two riders walking round it;
 *  - the run: at the thunder every animal is up and going the same way, the front ones fastest,
 *    so the herd draws out into a column as it goes;
 *  - the mill: the column as a ribbon wound on a spool (as in the river: see crossing.ts). The
 *    riders turn the leaders; the ribbon winds round them, each turn outside the last, and the
 *    whole coil turns together. As the last of it winds on it slows, and stops.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { glow, haze } from '../../../../src/engine/house';
import { STEER_RUN, strideOf } from '../../herd/anatomy';
import { lens, see, type Lens, type Seen } from '../../herd/camera';
import { horse, rider, steer, type Beast, type Placed } from '../../herd/herd';
import { paintHerd, type Billow, type Light, type Sun } from '../../herd/render';

const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};

// ------------------------------------------------------------------ the herd

/** The column, as it runs: how long, how wide. */
export const LONG = 4700;
const HALF = 190;
/** The leaders' own circle, and how much wider each turn of the coil lies. */
const R0 = 200;
const PITCH = 380;
const roundTo = (u: number) => (Math.sqrt(R0 * R0 + (PITCH / Math.PI) * Math.max(0, u)) - R0) / (PITCH / TAU);
const radiusAt = (u: number) => Math.sqrt(R0 * R0 + (PITCH / Math.PI) * Math.max(0, u));
/** A stampede's pace: about five of its own lengths a second, as cattle do run. */
export const RUN = 440;

interface One {
  b: Beast;
  /** Where it sleeps, and which way it lies. */
  x: number;
  z: number;
  a: number;
  /** Its place in the column. */
  d: number;
  o: number;
  /** How soon after the thunder it is up, and how fast it goes. */
  late: number;
  pace: number;
}
interface Night {
  herd: One[];
  riders: Beast[];
  /** The camp's wagon, and the horses picketed by it: where each stands, and which way. */
  camp: { b: Beast; x: number; z: number; a: number }[];
  beasts: Beast[];
}
let made: Night | null = null;
export const BED = { rx: 1180, rz: 700 };

export function theNight(): Night {
  if (made) return made;
  const rand = prng(4646);
  const herd: One[] = [];
  // the column: a point of leaders, the body behind them
  const spots: [number, number][] = [];
  for (let tries = 0; herd.length < 280 && tries < 60000; tries++) {
    const lead = herd.length < 5;
    const d = lead ? herd.length * 62 + rand() * 30 : 240 + rand() * (LONG - 240);
    const wide = HALF * (lead ? 0.4 : Math.min(1, 0.35 + d / 900)) * (d > LONG - 700 ? 0.5 + (0.5 * (LONG - d)) / 700 : 1);
    const o = (rand() * 2 - 1) * wide;
    if (spots.some(([qd, qo]) => ((qd - d) / 118) ** 2 + ((qo - o) / 60) ** 2 < 1)) continue;
    spots.push([d, o]);
    herd.push({ b: steer(rand, 0, 0, { lead: false }), x: 0, z: 0, a: 0, d, o, late: 0, pace: 0 });
  }
  // the bed ground: the same animals lying down for the night, close, each its own way
  const beds: [number, number][] = [];
  for (const h of herd) {
    for (let tries = 0; tries < 4000; tries++) {
      const a = rand() * TAU;
      const r = rand() ** 0.55;
      const x = Math.cos(a) * r * BED.rx;
      const z = Math.sin(a) * r * BED.rz;
      if (beds.some(([qx, qz]) => ((qx - x) / 100) ** 2 + ((qz - z) / 62) ** 2 < 1)) continue;
      beds.push([x, z]);
      h.x = x;
      h.z = z;
      break;
    }
    h.a = (rand() - 0.5) * 1.5 + (rand() < 0.3 ? Math.PI : 0);
    h.late = 0.02 + rand() * 0.2;
    // (the ones in front go fastest: the herd draws out as it runs, and nothing runs through anything else)
    h.pace = RUN * (0.86 + 0.2 * ((h.x + BED.rx) / (2 * BED.rx)) + 0.03 * rand());
  }
  const riders = [0, 1, 2].map((i) => rider(rand, 0, 0, { coat: [1, 3, 0][i] }));
  const camp: Night['camp'] = [
    { b: { ...rider(rand, 0, 0), kind: 'wagon', light: 0 }, x: CAMP.x - 250, z: CAMP.z + 170, a: 0.3 },
    { b: horse(rand, 0, 0, { coat: 2, scale: 1 }), x: CAMP.x - 420, z: CAMP.z - 60, a: 2.2 },
    { b: horse(rand, 0, 0, { coat: 4, scale: 1 }), x: CAMP.x - 500, z: CAMP.z + 40, a: 2.6 },
    { b: horse(rand, 0, 0, { coat: 0, scale: 1 }), x: CAMP.x - 380, z: CAMP.z - 170, a: 1.9 },
  ];
  made = { herd, riders, camp, beasts: [...herd.map((h) => h.b), ...riders, ...camp.map((q) => q.b)] };
  return made;
}

// ------------------------------------------------------------------ the night's look

/**
 * The moon stands where the low sun did, and does the same drawing: every animal has a pale
 * edge on the moon's side and a long shadow on the other. Lightning comes from the same quarter.
 */
export const MOON: Sun = { bearing: 0.95, stretch: 3.1, across: 230, above: 40 };
/** The land and the herd as a white light would show them. What colour they are at night is the lights' doing (see `lightUp`). */
export const PALE: Light = { wash: ['#d3d6ea', '#a3a8c8', '#64658e'], shadow: '#140e2a', warm: '196,214,255' };

/** The night camp, at the edge of the bed ground: the chuck wagon, the fire, the hands who are not on guard asleep round it, the next guard's horses on a picket line. */
export const CAMP = { x: -1700, z: 730 };
const BEDROLLS: [number, number, number][] = [];
{
  const rand = prng(912);
  for (let i = 0; i < 8; i++) {
    // (feet to the fire, as men sleep by one; none on the side the smoke goes)
    const a = 0.5 + (i / 8) * 4.6 + (rand() - 0.5) * 0.24;
    const r = 150 + rand() * 46;
    BEDROLLS.push([CAMP.x + Math.cos(a) * r, CAMP.z + Math.sin(a) * r, a + (rand() - 0.5) * 0.3]);
  }
}
/** The way the air moves, units a second: the smoke and the mist go with it. */
const WIND: [number, number] = [34, -11];

let lightMap: [HTMLCanvasElement, Ctx] | null = null;
const MAP_Q = 0.25;
/** A pool of light in the light map, in stage units. */
const pool = (m: Ctx, x: number, y: number, r: number, rgb: string, a: number) => {
  if (a <= 0.003 || x < -r || x > 1600 + r || y < -r || y > 900 + r) return;
  const g = m.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.22, `rgba(${rgb},${a * 0.62})`);
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.24})`);
  g.addColorStop(0.78, `rgba(${rgb},${a * 0.06})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  m.fillStyle = g;
  m.fillRect(x - r, y - r, 2 * r, 2 * r);
};

/**
 * Night falls on a picture that was painted in a plain white light: it is multiplied by how
 * much light there is at each place. The moon's is everywhere, a little, and blue (`moon`: how
 * much of it is out). `add` puts in the warm lights, each a pool (stage units; colour as
 * "r,g,b"), and can then shade whatever they do not reach. Lightning (`flash`) is the whole of it gone pale for an instant.
 */
export function nightLight(c: Ctx, moon: number, flash: number, add: (pool: (x: number, y: number, r: number, rgb: string, a: number) => void, shade: (x: number, y: number, w: number, h: number) => void) => void) {
  lightMap ??= offscreen(1600 * MAP_Q, 900 * MAP_Q);
  const [mapCv, m] = lightMap;
  m.setTransform(MAP_Q, 0, 0, MAP_Q, 0, 0);
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  const out = 0.34 + 0.66 * moon;
  m.fillStyle = `rgb(${Math.round(27 * out)},${Math.round(25 * out)},${Math.round(60 * out)})`;
  m.fillRect(0, 0, 1600, 900);
  m.globalCompositeOperation = 'lighter';
  // (moonlight lies brightest where the picture's subject is, and from the moon's side)
  pool(m, 880, 330, 1250, '60,62,112', 0.86 * moon);
  pool(m, 1180, 120, 900, '46,54,96', 0.5 * moon);
  add(
    (x, y, r, rgb, a) => pool(m, x, y, r, rgb, a),
    // (a place no warm light reaches: it has the moon's alone)
    (x, y, w, h) => {
      m.globalCompositeOperation = 'source-over';
      m.fillStyle = `rgb(${Math.round(27 * out + 50 * moon)},${Math.round(25 * out + 52 * moon)},${Math.round(60 * out + 92 * moon)})`;
      m.fillRect(x, y, w, h);
      m.globalCompositeOperation = 'lighter';
    },
  );
  if (flash > 0.003) {
    m.globalAlpha = flash;
    m.fillStyle = 'rgb(176,190,246)';
    m.fillRect(0, 0, 1600, 900);
    m.globalAlpha = 1;
  }
  c.globalCompositeOperation = 'multiply';
  c.imageSmoothingEnabled = true;
  // (plain smoothing: a finer kind stays set on the canvas, and every sprite drawn after it pays for it)
  c.drawImage(mapCv, 0, 0, 1600, 900);
  c.globalCompositeOperation = 'source-over';
}

/** The fire's light is never still: a few slow swells, never a flicker (and well under any flash threshold). */
const fireAt = (time: number) => 0.9 + 0.05 * Math.sin(time * 5.3) + 0.035 * Math.sin(time * 8.9 + 1.2) + 0.03 * Math.sin(time * 2.1 + 0.4);

// ------------------------------------------------------------------ one frame

export interface NightFrame {
  cam: { x: number; z: number; S: number };
  placed: Placed[];
  /** The gold on the leaders (the first five), 0..1. */
  gold?: number;
  /** How much of the moon is out, 0..1 (1 if not given): cloud comes over it before the thunder. */
  moon?: number;
  /** Lightning, 0..1. */
  flash?: number;
  /** Dust in the air: [x, z, radius, how much]. */
  dust?: [number, number, number, number][];
  /** The camp is in this picture (the fire, the sleepers). */
  camp?: boolean;
  /** The film's clock for this picture, seconds. */
  time: number;
}

const billows: Billow[] = [];
const HAT: Seen = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };

/** Paint the night. Returns the lens. */
export function paintNight(c: Ctx, f: Frame, o: NightFrame): Lens {
  const N = theNight();
  const L = lens({ tx: o.cam.x, tz: o.cam.z, elev: Math.PI / 2, S: o.cam.S, k: 1 / 9000, px: 800, py: 380 });
  const flash = o.flash ?? 0;
  const moon = o.moon ?? 1;
  const gold = o.gold ?? 0;
  const { S } = L;
  const at = (x: number, z: number): [number, number] => [L.px + (x - L.tx) * S, L.py - (z - L.tz) * S];
  // (a rider's light is the night's own, laid on once the dark is: the day's painter gives them none)
  for (const b of N.riders) b.light = 0;
  N.herd.forEach((h, i) => (h.b.light = i < 5 ? gold * 0.62 : 0));
  let n = 0;
  for (const [x, z, r, a] of o.dust ?? []) {
    const b = (billows[n] ??= { x: 0, z: 0, r: 0, a: 0, v: 0 });
    b.x = x;
    b.z = z;
    b.r = r * 0.62;
    b.a = Math.min(1, a * 3.4);
    b.v = n % 4;
    n++;
  }
  billows.length = n;
  const fire = o.camp ? fireAt(o.time) : 0;
  const [fx, fy] = at(CAMP.x, CAMP.z);

  // the land and the herd, in a plain white light from the moon's quarter
  paintHerd(c, f, L, o.placed, {
    sun: MOON,
    time: o.time,
    f0: 1040,
    far: true,
    focus: [800, 380],
    light: PALE,
    shadow: 0.5 + 0.3 * flash,
    meadow: { a: 0.5 },
    cloud: billows,
    over: o.camp
      ? (g) => {
          // the sleepers: a blanket, and a hat laid over a face
          for (const [x, z, a] of BEDROLLS) {
            const [bx, by] = at(x, z);
            if (bx < -40 || bx > 1640 || by < -40 || by > 940) continue;
            g.save();
            g.translate(bx, by);
            g.rotate(-a);
            g.scale(S, S);
            g.fillStyle = 'rgba(20,10,30,0.5)';
            g.beginPath();
            g.roundRect(-46, -12, 96, 38, 15);
            g.fill();
            g.fillStyle = '#6f5148';
            g.beginPath();
            g.roundRect(-44, -17, 84, 34, 14);
            g.fill();
            g.fillStyle = '#8f6c5c';
            g.fillRect(-22, -17, 9, 34);
            g.fillRect(4, -17, 5, 34);
            g.fillStyle = '#cdbb98';
            g.beginPath();
            g.arc(50, 0, 13, 0, TAU);
            g.fill();
            g.restore();
          }
          // the fire's bed: a ring of stones, and what is burning in it
          g.save();
          g.translate(fx, fy);
          g.scale(S, S);
          g.fillStyle = '#2c1a26';
          for (let k = 0; k < 9; k++) {
            g.beginPath();
            g.ellipse(Math.cos(k * 0.7) * 27, Math.sin(k * 0.7) * 27, 8.5, 6.5, k * 0.7, 0, TAU);
            g.fill();
          }
          // (the logs, laid across each other)
          g.strokeStyle = '#3b2020';
          g.lineCap = 'round';
          g.lineWidth = 7;
          g.beginPath();
          g.moveTo(-17, -9);
          g.lineTo(17, 8);
          g.moveTo(-15, 11);
          g.lineTo(15, -11);
          g.moveTo(-3, -18);
          g.lineTo(2, 18);
          g.stroke();
          g.restore();
        }
      : undefined,
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);

  // what light there is: the moon's, a little of it everywhere; and the warm lights, each a pool on the land
  nightLight(c, moon, flash, (pool) => {
    for (const p of o.placed) {
      if (p.b.kind !== 'rider' || p.b.show <= 0.003) continue;
      const s = see(L, p.x, 0, p.z, HAT);
      const a = p.b.show * (0.94 + 0.06 * Math.sin(o.time * 2.3 + p.b.r * 40));
      pool(s.x, s.y, Math.max(120, 520 * S), '255,170,92', 0.95 * a);
    }
    if (fire > 0) {
      pool(fx, fy, 1050 * S, '255,150,70', 0.9 * fire);
      pool(fx, fy, 430 * S, '255,196,120', 0.6 * fire);
    }
    if (gold > 0.003)
      for (let i = 0; i < 5; i++) {
        const [x, y] = at(o.placed[i].x, o.placed[i].z);
        pool(x, y, 250 * S, '255,196,110', 0.42 * gold);
      }
  });

  // the air: mist lying in the low places, with the moon on it; it goes by with the wind (and with the land, when the camera runs)
  const dark = 1 - flash;
  const CELL = 1500;
  const wx = WIND[0] * o.time;
  const wz = WIND[1] * o.time;
  const i0 = Math.floor((L.tx - 800 / S - wx) / CELL) - 1;
  const i1 = Math.floor((L.tx + 800 / S - wx) / CELL) + 1;
  const j0 = Math.floor((L.tz - 520 / S - wz) / CELL) - 1;
  const j1 = Math.floor((L.tz + 380 / S - wz) / CELL) + 1;
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const r = prng((i * 7919) ^ (j * 104729) ^ 5);
      const x = (i + r()) * CELL + wx;
      const z = (j + r()) * CELL + wz;
      const size = 700 + 900 * r();
      const a = (0.09 + 0.1 * r()) * (0.75 + 0.25 * Math.sin(o.time * 0.21 + r() * 9));
      const [mx, my] = at(x, z);
      haze(c, mx, my, size * S, size * S * 0.5, '#7f95e8', a * (0.3 + 0.7 * moon) * dark);
    }

  // the dust the herd raises hangs in the dark, with what light there is on it
  for (const [x, z, r, a] of o.dust ?? []) {
    const [dx, dy] = at(x, z);
    haze(c, dx, dy, r * S, r * S * 0.72, '#8d86c4', Math.min(1, a * 1.5) * (0.45 + 0.55 * moon) * dark);
  }

  // the fire, and its smoke going off down the wind
  if (fire > 0) {
    for (let k = 0; k < 7; k++) {
      const life = 9;
      const u = ((o.time / life + k / 7) % 1 + 1) % 1;
      const age = u * life;
      const [sx, sy] = at(CAMP.x + WIND[0] * 2.4 * age + 26 * Math.sin(k * 2.3 + age * 0.5), CAMP.z + WIND[1] * 2.4 * age + 18 * Math.sin(k * 1.7 + age * 0.4));
      const sr = (46 + 34 * age) * S;
      haze(c, sx, sy, sr, sr * 0.8, u < 0.25 ? '#e8a070' : '#8b8fc0', 0.13 * Math.sin(Math.PI * u) ** 0.7 * (1 - 0.5 * u) * dark);
    }
    glow(c, fx, fy, 300 * S, '#FF8A3C', 0.5 * fire);
    // (flames: three tongues of light that lean and shift, never the same shape twice)
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + 0.6 * Math.sin(o.time * (1.3 + k * 0.4) + k);
      const d = (7 + 5 * Math.sin(o.time * (3.1 + k * 0.9) + k * 2)) * S;
      glow(c, fx + Math.cos(a) * d, fy + Math.sin(a) * d, (58 + 12 * Math.sin(o.time * (4.3 + k) + k * 5)) * S, '#FFB45C', 0.7 * fire);
    }
    glow(c, fx + 3 * S * Math.sin(o.time * 6.1), fy + 3 * S * Math.sin(o.time * 7.7), 26 * S, '#FFF2D0', 0.95);
    // sparks going up, and off down the wind
    for (let k = 0; k < 9; k++) {
      const life = 2.6 + (k % 3) * 0.7;
      const u = ((o.time / life + k * 0.37) % 1 + 1) % 1;
      const [sx, sy] = at(CAMP.x + WIND[0] * 3 * u * life + 30 * Math.sin(k * 4.1 + u * 5), CAMP.z + WIND[1] * 3 * u * life + 60 * u + 22 * Math.sin(k * 2.9 + u * 4));
      glow(c, sx, sy, 3.2, '#FFC27A', 0.8 * (1 - u) ** 1.5);
    }
  }
  // the leaders' gold: it is their own light
  if (gold > 0.003)
    for (let i = 0; i < 5; i++) {
      const p = o.placed[i];
      const [x, y] = at(p.x + Math.cos(p.a) * 20, p.z + Math.sin(p.a) * 20);
      glow(c, x, y, 120 * S, '#FFBE5C', 0.1 * gold * dark);
    }
  // the riders: each carries a small warm light
  for (const p of o.placed) {
    if (p.b.kind !== 'rider' || p.b.show <= 0.003) continue;
    const s = see(L, p.x + Math.cos(p.a) * 22, 118, p.z + Math.sin(p.a) * 22, HAT);
    const a = p.b.show * (0.92 + 0.08 * Math.sin(o.time * 2.3 + p.b.r * 40));
    glow(c, s.x, s.y, Math.max(44, 190 * S), '#FF9A4A', 0.34 * a * (0.5 + 0.5 * dark));
    glow(c, s.x, s.y, Math.max(13, 46 * S), '#FFD9A0', 0.9 * a);
    glow(c, s.x, s.y, Math.max(4.5, 14 * S), '#FFFAEC', a);
  }
  // the frame falls to black round it
  const vg = c.createRadialGradient(800, 380, 420, 800, 380, 1180);
  vg.addColorStop(0, 'rgba(6,3,12,0)');
  vg.addColorStop(1, `rgba(6,3,12,${0.7 * dark})`);
  c.fillStyle = vg;
  c.fillRect(0, 0, 1600, 900);
  return L;
}

// ------------------------------------------------------------------ the bed ground, and the run

const placed: Placed[] = [];
const speeds: number[] = [];
const STRIDE = strideOf(STEER_RUN);
/** How far it has run, `x` seconds after it started, at pace 1: it is at a run within a second. */
const GETS = 0.7;
const ran = (x: number) => (x <= 0 ? 0 : x - GETS * (1 - Math.exp(-x / GETS)));

/**
 * The herd asleep, and (from `since` seconds after the thunder, if it has come) on its feet and
 * running east. `up`, 0..1: how much of it has been startled to its feet without yet running.
 */
export function bedded(time: number, up: number, since: number, riders: (i: number, p: Placed) => void): Placed[] {
  const N = theNight();
  let n = 0;
  for (const h of N.herd) {
    const p = (placed[n] ??= { b: h.b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = h.b;
    h.b.show = 1;
    const x = since - h.late;
    const far = h.pace * ran(x);
    const turn = smooth(x / 0.7);
    // (the herd closes up as it runs: a column, not a field)
    p.x = h.x + far;
    p.z = h.z * (1 - 0.42 * smooth(x / 7)) + 9 * Math.sin(time * 1.7 + h.b.r * 60) * turn;
    let da = -h.a;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    p.a = h.a + da * turn;
    p.phase = h.b.phase0 + far / (STRIDE * h.b.scale);
    const rise = Math.max(clamp(up * 1.4 - h.b.r * 0.4), clamp(x / 0.25));
    p.lie = 1 - rise;
    p.asleep = h.b.r < 0.6;
    p.run = clamp(x / 0.5);
    p.still = 1 - p.run;
    speeds[n] = clamp(x / 0.8);
    n++;
  }
  N.riders.forEach((b, i) => {
    const p = (placed[n] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = b;
    p.lie = 0;
    p.run = 0;
    p.still = 0;
    riders(i, p);
    speeds[n] = 0;
    n++;
  });
  for (const q of N.camp) {
    const p = (placed[n] ??= { b: q.b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = q.b;
    p.x = q.x;
    p.z = q.z;
    p.a = q.a;
    p.phase = 0.1;
    p.lie = 0;
    p.run = 0;
    p.still = 1;
    p.saddled = q.b.kind === 'horse';
    speeds[n] = 0;
    n++;
  }
  placed.length = n;
  return placed;
}
export const speedOf = (i: number) => speeds[i] ?? 0;

// ------------------------------------------------------------------ the column, and the mill

export interface Mill {
  /** How much of the column has wound on (before the leaders are turned: less than nothing, how far they still have to run). */
  wound: number;
  /** The pace of the column still coming, 0..1 of a run. */
  pace: number;
  /** The middle of the coil. */
  cx: number;
  cz: number;
  rim: number;
}

/** A place in the column (`d` behind the leaders, `o` to its left) on the land: on its way in, or in the coil. Returns how fast it is going there, 0..1. */
export function inMill(m: Mill, d: number, o: number, p: { x: number; z: number; a: number }): number {
  if (d >= m.wound) {
    p.x = m.cx - (d - m.wound);
    p.z = o;
    p.a = 0;
    return m.pace;
  }
  const r = radiusAt(d) - o;
  const a = -Math.PI / 2 + roundTo(m.wound) - roundTo(d);
  p.x = m.cx + r * Math.cos(a);
  p.z = m.cz + r * Math.sin(a);
  p.a = a + Math.PI / 2;
  return (m.pace * r) / m.rim;
}

/** The column at a moment: `wound` and `pace` as above; `ran` is how far its animals have run in all (their legs keep step with it). `restless` 0..1 is for a herd at a stand while its shot waits: every animal shifting a little where it stands. */
export function milling(wound: number, pace: number, ranInAll: number, time: number, riders: (i: number, p: Placed, m: Mill) => number, restless = 0): { placed: Placed[]; mill: Mill } {
  const N = theNight();
  const rim = radiusAt(wound);
  const m: Mill = { wound, pace, cx: 0, cz: rim, rim };
  let n = 0;
  for (const h of N.herd) {
    const p = (placed[n] ??= { b: h.b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = h.b;
    h.b.show = 1;
    const sway = 7 * Math.sin(time * 1.3 + h.b.r * 60) * pace;
    // (at a stand it is not stone: each shifts a little where it stands, in its own time)
    const shift = restless * 13 * Math.sin(time * 0.95 + h.b.r * 47);
    const v = inMill(m, h.d + restless * 16 * Math.sin(time * 0.74 + h.b.r * 83), h.o + sway + shift, p);
    p.a += restless * 0.15 * Math.sin(time * 0.83 + h.b.r * 131);
    p.phase = h.b.phase0 + (ranInAll * (h.d < wound ? (radiusAt(h.d) - h.o) / rim : 1)) / (STRIDE * h.b.scale);
    p.lie = 0;
    p.run = clamp(v * 1.6);
    p.still = 1 - p.run;
    speeds[n] = clamp(v * 1.3);
    n++;
  }
  N.riders.forEach((b, i) => {
    const p = (placed[n] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = b;
    p.lie = 0;
    speeds[n] = riders(i, p, m);
    p.run = speeds[n];
    p.still = 1 - p.run;
    n++;
  });
  placed.length = n;
  return { placed, mill: m };
}
