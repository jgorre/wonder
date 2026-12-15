/**
 * The night (4.5 to 4.8): the herd asleep, the thunder, the run, and the mill.
 *
 * It is the film's other look, the dark one: a land with no light on it, where an animal is a
 * darker shape with one lit edge and a pair of bright horns, and a rider is a small warm light.
 * Lightning shows the herd, for an instant, as the day shows it: lit hides and long shadows,
 * but cold (the day's own painter, `paintHerd`, in another light).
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
import { STEER_RUN, horseTopBody, steerTopBody, steerTopHead, steerTopHorns, strideOf } from '../../herd/anatomy';
import { lens, type Lens } from '../../herd/camera';
import { rider, steer, type Beast, type Placed } from '../../herd/herd';
import { paintHerd, type Light, type Sun } from '../../herd/render';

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
  made = { herd, riders, beasts: [...herd.map((h) => h.b), ...riders] };
  return made;
}

// ------------------------------------------------------------------ the dark look

const ANGLES = 64;
const BOX = 150;
const Q = 0.62;
let atlas: HTMLCanvasElement | null = null;
/** Every way an animal can face, painted once: a dark body, the edge the last light catches (it comes from up the picture), bright horns. Rows: a steer, a leader, a horse. */
function sprites(): HTMLCanvasElement {
  if (atlas) return atlas;
  const size = Math.ceil(BOX * Q);
  const [cv, g] = offscreen(size * ANGLES, size * 3);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < ANGLES; i++) {
      const a = (i / ANGLES) * TAU;
      const shape = (dy: number, fill: string) => {
        g.save();
        g.translate((i + 0.5) * size, (row + 0.5) * size + dy * Q);
        g.scale(Q, Q);
        g.rotate(-a);
        g.fillStyle = fill;
        if (row === 2) {
          horseTopBody(g);
          g.fill();
        } else {
          steerTopBody(g);
          g.fill();
          g.translate(34, 0);
          steerTopHead(g);
          g.fill();
        }
        g.restore();
      };
      // the lit edge is what the dark body, set a little down the picture, leaves showing
      shape(0, row === 1 ? '#ffd9a0' : '#f0a868');
      shape(row === 1 ? 5.5 : 3.1, row === 1 ? '#8a4526' : '#2c1322');
      if (row < 2) {
        g.save();
        g.translate((i + 0.5) * size, (row + 0.5) * size);
        g.scale(Q, Q);
        g.rotate(-a);
        g.translate(34, 0);
        g.shadowColor = 'rgba(255,180,104,0.9)';
        g.shadowBlur = 5;
        g.fillStyle = row === 1 ? '#fffaf0' : '#ffe6bc';
        steerTopHorns(g, 1.05);
        g.fill();
        g.restore();
      }
    }
  atlas = cv;
  return cv;
}

let land: { cv: HTMLCanvasElement; pattern: CanvasPattern | null } | null = null;
const LAND = 1536;
/** The dark land: a little of the last light on its grass, enough to see it go by. */
function ground(c: Ctx, L: Lens) {
  if (!land) {
    const q = 0.5;
    const [cv, g] = offscreen(LAND * q, LAND * q);
    g.scale(q, q);
    const rand = prng(88);
    // (tufts of grass with a breath of light on them: small, and enough of them that the land is seen to go by)
    for (let i = 0; i < 700; i++) {
      const x = rand() * LAND;
      const y = rand() * LAND;
      g.fillStyle = `rgba(255,170,110,${0.06 + rand() ** 2 * 0.2})`;
      g.beginPath();
      g.ellipse(x, y, 2 + rand() * 5, 1.2 + rand() * 1.8, (rand() - 0.5) * 0.6, 0, TAU);
      g.fill();
    }
    land = { cv, pattern: null };
  }
  const bg = c.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, '#1a0b1c');
  bg.addColorStop(0.5, '#140818');
  bg.addColorStop(1, '#0a0511');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1600, 900);
  land.pattern ??= c.createPattern(land.cv, 'repeat');
  const m = L.S / 0.5;
  land.pattern!.setTransform(new DOMMatrix([m, 0, 0, m, L.px - L.S * L.tx, L.py + L.S * L.tz]));
  c.fillStyle = land.pattern!;
  c.fillRect(0, 0, 1600, 900);
}

const blob = (c: Ctx, x: number, y: number, r: number, rgb: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.42})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
};

/** Lightning's light on the land: cold, and from one side. */
const BOLT: Sun = { bearing: 0.95, stretch: 3.3, across: 230, above: 40 };
const COLD: Light = { wash: ['#c9cfe6', '#8d95bd', '#4c4c78'], shadow: '#17112e', warm: '196,214,255' };

// ------------------------------------------------------------------ one frame

export interface NightFrame {
  cam: { x: number; z: number; S: number };
  placed: Placed[];
  /** How fast each is going, 0..1 of a run (it surges with its stride). */
  going: (i: number) => number;
  /** The gold on the leaders (the first five), 0..1. */
  gold?: number;
  /** Lightning, 0..1. */
  flash?: number;
  /** Dust in the dark: [x, z, radius, how much]. */
  dust?: [number, number, number, number][];
  /** The film's clock for this picture, seconds. */
  time: number;
}

/** Paint the night. Returns the lens. */
export function paintNight(c: Ctx, f: Frame, o: NightFrame): Lens {
  const N = theNight();
  const L = lens({ tx: o.cam.x, tz: o.cam.z, elev: Math.PI / 2, S: o.cam.S, k: 1 / 9000, px: 800, py: 380 });
  const flash = o.flash ?? 0;
  const { S } = L;
  if (flash > 0.02) {
    // the instant of the lightning: the herd as the day shows it, in a cold light
    for (const b of N.riders) b.light = 0.4;
    paintHerd(c, f, L, o.placed, { sun: BOLT, time: o.time, f0: 1040, far: true, focus: [800, 380], light: COLD, shadow: 0.78 });
    c.setTransform(f.k, 0, 0, f.k, 0, 0);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#aab6ee';
    c.fillRect(0, 0, 1600, 900);
    c.globalCompositeOperation = 'source-over';
    // and the dark coming back over it
    c.globalAlpha = 1 - flash;
    ground(c, L);
  } else {
    c.setTransform(f.k, 0, 0, f.k, 0, 0);
    ground(c, L);
  }
  const dark = 1 - flash;
  c.globalAlpha = 1;
  // dust, under everything: it has a little of the riders' light in it
  for (const [x, z, r, a] of o.dust ?? []) blob(c, L.px + (x - L.tx) * S, L.py - (z - L.tz) * S, r * S, '150,92,96', a * dark);
  if (dark > 0.02) {
    const pic = sprites();
    const size = Math.ceil(BOX * Q);
    const gold = o.gold ?? 0;
    for (let i = 0; i < o.placed.length; i++) {
      const p = o.placed[i];
      if (p.b.show <= 0.003) continue;
      const x = L.px + (p.x - L.tx) * S;
      const y = L.py - (p.z - L.tz) * S;
      if (x < -60 || x > 1660 || y < -60 || y > 960) continue;
      const steer = p.b.kind === 'steer';
      // it surges with its stride as it runs
      const go = o.going(i);
      const surge = go * Math.sin(TAU * p.phase);
      const sx = x + Math.cos(p.a) * surge * 5 * S;
      const sy = y - Math.sin(p.a) * surge * 5 * S;
      const w = BOX * S * p.b.scale * (1 + 0.035 * go * Math.sin(TAU * p.phase + 1.3));
      let k = Math.round((p.a / TAU) * ANGLES) % ANGLES;
      if (k < 0) k += ANGLES;
      c.globalAlpha = dark * p.b.show;
      c.drawImage(pic, k * size, steer ? 0 : 2 * size, size, size, sx - w / 2, sy - w / 2, w, w);
      if (steer && i < 5 && gold > 0.003) {
        c.globalAlpha = dark * gold;
        c.drawImage(pic, k * size, size, size, size, sx - w / 2, sy - w / 2, w, w);
      }
    }
    c.globalAlpha = 1;
    if (gold > 0.003)
      for (let i = 0; i < 5; i++) {
        const p = o.placed[i];
        blob(c, L.px + (p.x - L.tx) * S, L.py - (p.z - L.tz) * S, 150 * S, '255,190,110', 0.2 * gold * dark);
      }
  }
  // the riders: small warm lights
  c.globalCompositeOperation = 'lighter';
  for (const p of o.placed) {
    if (p.b.kind !== 'rider' || p.b.show <= 0.003) continue;
    const x = L.px + (p.x - L.tx) * S;
    const y = L.py - (p.z - L.tz) * S;
    const a = p.b.show * (0.9 + 0.1 * Math.sin(o.time * 2.3 + p.b.r * 40));
    blob(c, x, y, Math.max(60, 300 * S), '255,170,96', 0.3 * a * (0.4 + 0.6 * dark));
    blob(c, x, y, Math.max(13, 44 * S), '255,224,170', 0.95 * a);
    blob(c, x, y, Math.max(4.5, 13 * S), '255,250,236', a);
  }
  c.globalCompositeOperation = 'source-over';
  // the frame falls to black round it
  const vg = c.createRadialGradient(800, 380, 380, 800, 380, 1150);
  vg.addColorStop(0, 'rgba(6,3,10,0)');
  vg.addColorStop(1, `rgba(6,3,10,${0.86 * dark})`);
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

/** The column at a moment: `wound` and `pace` as above; `ran` is how far its animals have run in all (their legs keep step with it). */
export function milling(wound: number, pace: number, ranInAll: number, time: number, riders: (i: number, p: Placed, m: Mill) => number): { placed: Placed[]; mill: Mill } {
  const N = theNight();
  const rim = radiusAt(wound);
  const m: Mill = { wound, pace, cx: 0, cz: rim, rim };
  let n = 0;
  for (const h of N.herd) {
    const p = (placed[n] ??= { b: h.b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = h.b;
    h.b.show = 1;
    const sway = 7 * Math.sin(time * 1.3 + h.b.r * 60) * pace;
    const v = inMill(m, h.d, h.o + sway, p);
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
