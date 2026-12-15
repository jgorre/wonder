/**
 * The herd as a thing on the land: where every animal and rider is at any moment.
 *
 * A herd walks along a trail. Each animal has a place in it (how far along, how far to the
 * side) and keeps roughly to that place, gaining and losing a little, as cattle do. Where it
 * is, which way it faces and where it is in its stride all follow from the time alone, so any
 * moment can be drawn from nothing: and its stride turns exactly as fast as the ground it
 * covers, so no hoof slides.
 */
import { TAU, clamp, lerp, prng } from '../../../src/engine/draw';
import { HORSE_GAIT, STEER_GAIT, strideOf } from './anatomy';
import { COATS, HIDES, SIDE_VARIANTS } from './sprites';

type P2 = [number, number];

// ------------------------------------------------------------------ the trail

export interface Trail {
  /** Points a `gap` apart along the trail: where, and which way it runs there (radians on the ground). */
  pts: { x: number; z: number; a: number }[];
  gap: number;
  length: number;
}

/** A smooth trail through the points (Catmull-Rom), measured evenly along its length. */
export function trailThrough(points: P2[], gap = 10): Trail {
  const raw: P2[] = [];
  const at = (i: number) => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let n = 0; n < 60; n++) {
      const t = n / 60;
      const q = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      raw.push([q(0), q(1)]);
    }
  }
  raw.push(points[points.length - 1]);
  const pts: Trail['pts'] = [];
  let carry = 0;
  for (let i = 0; i < raw.length - 1; i++) {
    const [ax, az] = raw[i];
    const [bx, bz] = raw[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    let d = carry;
    while (d < l) {
      pts.push({ x: lerp(ax, bx, d / l), z: lerp(az, bz, d / l), a: Math.atan2(bz - az, bx - ax) });
      d += gap;
    }
    carry = d - l;
  }
  // (the way it runs at a point is smoothed over its neighbours, so a heading never steps)
  const smooth = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 2)];
    const b = pts[Math.min(pts.length - 1, i + 2)];
    return a === b ? p.a : Math.atan2(b.z - a.z, b.x - a.x);
  });
  pts.forEach((p, i) => (p.a = smooth[i]));
  return { pts, gap, length: (pts.length - 1) * gap };
}

/** The trail at `s` along it. Before its start and past its end it runs on straight. */
export function along(tr: Trail, s: number): { x: number; z: number; a: number } {
  const n = tr.pts.length - 1;
  if (s <= 0) {
    const p = tr.pts[0];
    return { x: p.x + Math.cos(p.a) * s, z: p.z + Math.sin(p.a) * s, a: p.a };
  }
  if (s >= tr.length) {
    const p = tr.pts[n];
    const d = s - tr.length;
    return { x: p.x + Math.cos(p.a) * d, z: p.z + Math.sin(p.a) * d, a: p.a };
  }
  const i = Math.floor(s / tr.gap);
  const f = s / tr.gap - i;
  const p = tr.pts[i];
  const q = tr.pts[Math.min(n, i + 1)];
  let da = q.a - p.a;
  if (da > Math.PI) da -= TAU;
  if (da < -Math.PI) da += TAU;
  return { x: lerp(p.x, q.x, f), z: lerp(p.z, q.z, f), a: p.a + da * f };
}

// ------------------------------------------------------------------ the animals

export interface Beast {
  /** A steer; a horse with its rider; a horse alone (a spare, or one of a team); the chuck wagon. */
  kind: 'steer' | 'rider' | 'horse' | 'wagon';
  /** Its place in the herd: along the trail at the start, and to the side (+ is to the left of the way the trail runs). */
  s0: number;
  off: number;
  scale: number;
  phase0: number;
  /** How it gains and loses against the herd, along and across: [how far, how fast, where it starts]. */
  drift: [number, number, number];
  sway: [number, number, number];
  /** Its own speed on top of the herd's, in units a second (a rider working up the side). */
  gain: number;
  /** Which sheet it is drawn from side-on, which hide it wears from above, how long its horns are. */
  variant: number;
  hide: number;
  horn: number;
  head: number;
  coat: number;
  /** One of the few the rest follow. */
  lead: boolean;
  /** Near enough to the camera, in this shot, to be drawn fresh every frame. */
  near: boolean;
  /** Its own number, 0..1, for anything else that should differ from animal to animal. */
  r: number;
  /**
   * What a shot makes of it at this moment (a shot may set these every frame): how much of it
   * is there, 0..1, and how much light is on it, 0..1 (a rider's pool of light; on a steer, a
   * leader's gold, coming on).
   */
  show: number;
  light: number;
}

/** An animal at one moment. */
export interface Placed {
  b: Beast;
  x: number;
  z: number;
  /** The way it faces and walks, radians on the ground. */
  a: number;
  phase: number;
  /**
   * What it is doing, if it is not walking: each 0..1, set by a shot every frame it applies.
   * `swim`: in deep water, where only its head and horns show and it throws no shadow. `still`:
   * standing. `run`: at the gallop. `lie`: lying down (`asleep`: with its head laid round).
   */
  swim?: number;
  still?: number;
  run?: number;
  lie?: number;
  asleep?: boolean;
  /** A horse with an empty saddle on it. */
  saddled?: boolean;
}

export interface Herd {
  trail: Trail;
  beasts: Beast[];
  /** Units a second. A steer is about 100 long. */
  speed: number;
}

export function steer(rand: () => number, s0: number, off: number, o: Partial<Beast> = {}): Beast {
  const variant = rand() < 0.55 ? 0 : 1;
  return {
    kind: 'steer',
    s0,
    off,
    scale: 0.9 + rand() * 0.2,
    phase0: rand(),
    drift: [10 + rand() * 26, 0.1 + rand() * 0.16, rand() * TAU],
    sway: [3 + rand() * 9, 0.08 + rand() * 0.12, rand() * TAU],
    gain: 0,
    variant,
    hide: Math.floor(rand() * HIDES.length),
    horn: SIDE_VARIANTS[variant].horn + (rand() - 0.5) * 0.1,
    head: SIDE_VARIANTS[variant].head,
    coat: 0,
    lead: false,
    near: false,
    r: rand(),
    show: 1,
    light: 0,
    ...o,
  };
}

export function rider(rand: () => number, s0: number, off: number, o: Partial<Beast> = {}): Beast {
  return {
    kind: 'rider',
    s0,
    off,
    scale: 1,
    phase0: rand(),
    drift: [8 + rand() * 10, 0.07 + rand() * 0.08, rand() * TAU],
    sway: [4 + rand() * 6, 0.06 + rand() * 0.07, rand() * TAU],
    gain: 0,
    variant: 0,
    hide: 0,
    horn: 1,
    head: 0,
    // (a rider's mount is one of the first five coats)
    coat: Math.floor(rand() * 5),
    lead: false,
    near: false,
    r: rand(),
    show: 1,
    light: 1,
    ...o,
  };
}

/** A horse with nobody on it: one of the spare horses, or one of a wagon's team. */
export function horse(rand: () => number, s0: number, off: number, o: Partial<Beast> = {}): Beast {
  return {
    ...rider(rand, s0, off),
    kind: 'horse',
    scale: 0.92 + rand() * 0.14,
    drift: [14 + rand() * 30, 0.08 + rand() * 0.14, rand() * TAU],
    sway: [8 + rand() * 16, 0.07 + rand() * 0.12, rand() * TAU],
    coat: Math.floor(rand() * COATS.length),
    light: 0,
    ...o,
  };
}

/** How far the herd has come along its trail by time t. */
export const travelled = (h: Herd, t: number) => h.speed * t;

/** Where one animal is at time t. */
export function place(h: Herd, b: Beast, t: number, out: Placed = { b, x: 0, z: 0, a: 0, phase: 0 }): Placed {
  const go = (h.speed + b.gain) * t;
  const s = b.s0 + go + b.drift[0] * (Math.sin(b.drift[1] * t + b.drift[2]) - Math.sin(b.drift[2]));
  const o = b.off + b.sway[0] * Math.sin(b.sway[1] * t + b.sway[2]);
  const ds = h.speed + b.gain + b.drift[0] * b.drift[1] * Math.cos(b.drift[1] * t + b.drift[2]);
  const dout = b.sway[0] * b.sway[1] * Math.cos(b.sway[1] * t + b.sway[2]);
  const p = along(h.trail, s);
  out.b = b;
  out.x = p.x - Math.sin(p.a) * o;
  out.z = p.z + Math.cos(p.a) * o;
  // it faces the way it is actually going: never sideways
  out.a = p.a + Math.atan2(dout, Math.max(1, ds));
  out.phase = b.phase0 + (s - b.s0) / (strideOf(b.kind === 'steer' ? STEER_GAIT : HORSE_GAIT) * b.scale);
  return out;
}

/** Every animal at time t. Pass the same array back in to reuse it frame after frame. */
export function placeAll(h: Herd, t: number, out: Placed[] = []): Placed[] {
  for (let i = 0; i < h.beasts.length; i++) out[i] = place(h, h.beasts[i], t, out[i]);
  out.length = h.beasts.length;
  return out;
}

/** Several herds at time t, one after another in the same array (the cattle, the spare horses, the wagon). */
export function placeEach(herds: Herd[], t: number, out: Placed[] = []): Placed[] {
  let n = 0;
  for (const h of herds) for (let i = 0; i < h.beasts.length; i++, n++) out[n] = place(h, h.beasts[i], t, out[n]);
  out.length = n;
  return out;
}

/** The same trail, moved bodily to one side (`dz` further from the low camera: up the picture, from above). */
export function trailBeside(tr: Trail, dz: number): Trail {
  return { ...tr, pts: tr.pts.map((p) => ({ ...p, z: p.z + dz })) };
}

// ------------------------------------------------------------------ ways to stand a herd

/**
 * A herd strung out along its trail, the way it travels: a spearhead of leaders at the front,
 * the body widening behind them and thinning to stragglers at the tail. `front` is how far
 * along the trail the leaders stand at the start; the herd reaches back `length` from there.
 */
export function strungOut(o: {
  trail: Trail;
  speed: number;
  front: number;
  length: number;
  half: number;
  count: number;
  gapAlong: number;
  gapAcross: number;
  leaders: number;
  seed: number;
  /** How the width swells and narrows along it, on top of its own shape: a multiplier at u (0 tail .. 1 front). */
  swell?: (u: number) => number;
}): Herd {
  const rand = prng(o.seed);
  const beasts: Beast[] = [];
  const cell = Math.max(o.gapAlong, o.gapAcross);
  const grid = new Map<string, P2[]>();
  /** The herd's half-width at u (0 tail .. 1 front): a point at the front, full by a fifth of the way back, thin at the tail. */
  const width = (u: number) => o.half * Math.min(1, 0.1 + ((1 - u) / 0.2) ** 0.7) * (0.45 + 0.55 * Math.min(1, u / 0.25)) * (o.swell?.(u) ?? 1);
  const put = (u: number, v: number, lead: boolean): boolean => {
    const s = o.front - (1 - u) * o.length;
    const off = v * width(u);
    const [gx, gy] = [Math.floor(s / cell), Math.floor(off / cell)];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const [qs, qo] of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
          const al = (qs - s) / o.gapAlong;
          const ac = (qo - off) / o.gapAcross;
          if (al * al + ac * ac < 1) return false;
        }
    beasts.push(steer(rand, s, off, lead ? { lead, drift: [4, 0.1, rand() * TAU], sway: [3, 0.08, rand() * TAU] } : {}));
    const key = `${gx},${gy}`;
    grid.set(key, [...(grid.get(key) ?? []), [s, off]]);
    return true;
  };
  for (let i = 0, tries = 0; i < o.leaders && tries < 400; tries++) {
    const back = (i / Math.max(1, o.leaders - 1)) ** 1.2;
    if (put(1 - back * ((o.gapAlong * 2.6) / o.length) - rand() * 0.004, (rand() - 0.5) * 1.7, true)) i++;
  }
  for (let tries = 0; beasts.length < o.count && tries < o.count * 60; tries++) {
    const u = 1 - (o.gapAlong * 2.9) / o.length - rand() ** 0.9 * (1 - (o.gapAlong * 2.9) / o.length);
    const g = (rand() + rand() + rand()) / 1.5 - 1; // gathered to the middle
    put(u, clamp(g * 1.15, -1, 1), false);
  }
  return { trail: o.trail, beasts, speed: o.speed };
}

/** The half-width of a strung-out herd at `s` along the trail, at the start: for standing riders off its edge. */
export function edgeAt(h: Herd, s: number, reach = 140): { left: number; right: number } {
  let left = 0;
  let right = 0;
  for (const b of h.beasts) {
    if (b.kind !== 'steer' || Math.abs(b.s0 - s) > reach) continue;
    left = Math.max(left, b.off);
    right = Math.min(right, b.off);
  }
  return { left, right };
}

/** Loose horses travelling in a bunch: `count` of them about `s0` along the trail, spread `along` and `across`. */
export function bunch(o: { trail: Trail; speed: number; at: number; along: number; across: number; count: number; gapAlong: number; gapAcross: number; seed: number }): Herd {
  const rand = prng(o.seed);
  const beasts: Beast[] = [];
  const spots: P2[] = [];
  for (let tries = 0; beasts.length < o.count && tries < o.count * 80; tries++) {
    // gathered to the middle, ragged at its edges
    const a = rand() * TAU;
    const d = rand() ** 0.62;
    const ds = Math.cos(a) * d * o.along;
    const off = Math.sin(a) * d * o.across;
    if (spots.some(([qs, qo]) => ((qs - ds) / o.gapAlong) ** 2 + ((qo - off) / o.gapAcross) ** 2 < 1)) continue;
    spots.push([ds, off]);
    beasts.push(horse(rand, o.at + ds, off));
  }
  return { trail: o.trail, beasts, speed: o.speed };
}
