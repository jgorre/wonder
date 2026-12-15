/**
 * Concept phase: the drawing kit the three concepts' stills share. Anatomy only (a longhorn and
 * a mounted rider, side-on and from straight above), the herd's layout along a line, and the
 * caption. How any of it is lit and coloured belongs to each concept's own still.ts.
 *
 * Every figure is posed by a walk phase (0..1 through one stride), so the same code that makes
 * a still makes the gait: nothing here is a drawn frame.
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/kit.ts sheet
 */
import { TAU, clamp, lerp, prng, type Ctx } from '../../../src/engine/draw';

// ------------------------------------------------------------------ side-on

export interface SidePose {
  /** Where in the stride, 0..1. */
  phase: number;
  /** 0 head carried, 1 grazing. */
  head?: number;
  /** Horn length, 1 = a good longhorn. */
  horn?: number;
  /** 0 standing still .. 1 full walk (scales the swing of the legs). */
  stride?: number;
}

type P2 = [number, number];
const rot = (a: number, len: number): P2 => [Math.sin(a) * len, Math.cos(a) * len];

/** A tapered limb segment from a to b. */
function limb(c: Ctx, a: P2, b: P2, wa: number, wb: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  c.beginPath();
  c.moveTo(a[0] + nx * wa, a[1] + ny * wa);
  c.lineTo(b[0] + nx * wb, b[1] + ny * wb);
  c.arc(b[0], b[1], wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
  c.lineTo(a[0] - nx * wa, a[1] - ny * wa);
  c.arc(a[0], a[1], wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
  c.closePath();
  c.fill();
}

/**
 * One leg of a walking quadruped: swings from its joint, and folds while it is carried forward.
 * `fore` legs fold at the knee (hoof goes back), hind legs keep the hock's backward angle.
 */
function leg(c: Ctx, top: P2, phase: number, stride: number, fore: boolean, upper: number, lower: number, w: number, swing = 0.3) {
  const a = TAU * phase;
  const sw = Math.sin(a) * swing * stride; // + = reaching forward
  const lift = Math.max(0, Math.cos(a)) * stride; // carried forward while cos > 0
  let k: P2;
  let f: P2;
  if (fore) {
    const u = sw * 0.9 + lift * 0.28;
    k = [top[0] + rot(u, upper)[0], top[1] + rot(u, upper)[1]];
    const lo = sw * 0.8 - lift * 0.85;
    f = [k[0] + rot(lo, lower)[0], k[1] + rot(lo, lower)[1]];
  } else {
    const u = 0.22 + sw * 0.8 + lift * 0.2;
    k = [top[0] + rot(u, upper)[0], top[1] + rot(u, upper)[1]];
    const lo = -0.3 + sw * 0.9 - lift * 0.6;
    f = [k[0] + rot(lo, lower)[0], k[1] + rot(lo, lower)[1]];
  }
  limb(c, top, k, w, w * 0.62);
  limb(c, k, f, w * 0.6, w * 0.44);
  // hoof
  c.beginPath();
  c.ellipse(f[0] + w * 0.25, f[1], w * 0.72, w * 0.5, 0, 0, TAU);
  c.fill();
}

/** A horn as a tapered sweep through three points. */
function horn(c: Ctx, a: P2, m: P2, tip: P2, w: number) {
  const dx = m[0] - a[0];
  const dy = m[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w;
  const ny = (dx / l) * w;
  c.beginPath();
  c.moveTo(a[0] + nx, a[1] + ny);
  c.quadraticCurveTo(m[0] + nx * 0.7, m[1] + ny * 0.7, tip[0], tip[1]);
  c.quadraticCurveTo(m[0] - nx * 0.7, m[1] - ny * 0.7, a[0] - nx, a[1] - ny);
  c.closePath();
  c.fill();
}

/** Where a side-on steer's head is: the poll (between the horns), and the way the face points. */
function steerHead(p: SidePose) {
  const h = clamp(p.head ?? 0);
  const bob = Math.sin(TAU * p.phase * 2) * 1.2 * (p.stride ?? 1);
  const poll: P2 = [lerp(46, 50, h), lerp(-59, -33, h) + bob];
  const face = lerp(0.72, 0.2, h); // radians from straight down, towards the front
  return { poll, face, h };
}

/**
 * A Texas longhorn from the side, facing +x, hooves on y = 0, about 100 long and 66 at the
 * withers. Fills with the current fillStyle (silhouette; a shadow; a flat hide).
 */
export function steerSide(c: Ctx, p: SidePose) {
  const stride = p.stride ?? 1;
  const ph = p.phase;
  // far legs first (they sit a little behind), then the body, then the near legs
  leg(c, [19, -34], ph + 0.75, stride, true, 17, 17.5, 4.8, 0.22);
  leg(c, [-21, -40], ph + 0.5, stride, false, 20, 20.5, 6.2, 0.22);

  const { poll, face, h } = steerHead(p);
  // barrel
  c.beginPath();
  c.moveTo(-35, -52);
  c.bezierCurveTo(-33, -62, -22, -64, -9, -61);
  c.bezierCurveTo(2, -58.5, 10, -61, 19, -65);
  c.bezierCurveTo(28, -67.5, 36, -63, 37, -54);
  c.bezierCurveTo(38, -42, 35, -30, 28, -25);
  c.bezierCurveTo(16, -20, -4, -20, -19, -25);
  c.bezierCurveTo(-31, -29, -38, -40, -35, -52);
  c.closePath();
  c.fill();
  // neck: withers and brisket to the poll and the throat
  const throat: P2 = [poll[0] + Math.sin(face) * 6, poll[1] + 14];
  c.beginPath();
  c.moveTo(16, -64.5);
  c.quadraticCurveTo(lerp(34, 40, h), lerp(-68, -60, h), poll[0], poll[1] - 4);
  c.lineTo(throat[0], throat[1]);
  c.quadraticCurveTo(lerp(42, 44, h), lerp(-30, -22, h), 29, -24); // the dewlap
  c.closePath();
  c.fill();
  // head: a long wedge from the poll to the muzzle
  const mz: P2 = [poll[0] + Math.sin(face) * 19, poll[1] + Math.cos(face) * 19];
  limb(c, [poll[0] + 1, poll[1] + 4], mz, 7.4, 5);
  // ear
  c.beginPath();
  c.ellipse(poll[0] - 6, poll[1] + 4, 5.5, 2.2, -0.3, 0, TAU);
  c.fill();
  // horns: the head is turned a little to us, so both sweep out and up
  const hs = p.horn ?? 1;
  const hx = poll[0];
  const hy = poll[1] - 1;
  horn(c, [hx + 2, hy], [hx + 19 * hs, hy - 1 * hs], [hx + 30 * hs, hy - 21 * hs], 2.6);
  horn(c, [hx - 2, hy], [hx - 16 * hs, hy - 5 * hs], [hx - 23 * hs, hy - 25 * hs], 2.4);
  // tail, with its switch
  const sway = Math.sin(TAU * ph + 1) * 3 * stride;
  c.beginPath();
  c.moveTo(-33, -58);
  c.quadraticCurveTo(-41, -53, -39 + sway, -24);
  c.lineTo(-37.2 + sway, -24);
  c.quadraticCurveTo(-38, -48, -32, -53);
  c.closePath();
  c.fill();
  c.beginPath();
  c.ellipse(-38 + sway * 1.1, -19, 2.4, 6, 0.08, 0, TAU);
  c.fill();
  // near legs
  leg(c, [24, -34], ph + 0.25, stride, true, 17, 17.5, 5.2, 0.22);
  leg(c, [-26, -40], ph, stride, false, 20, 20.5, 6.8, 0.22);
}

/** The edges a low sun behind the animal would catch: the back, the neck, the horns. Strokes with the current strokeStyle. */
export function steerSideRim(c: Ctx, p: SidePose, parts: { back?: boolean; horns?: boolean } = { back: true, horns: true }) {
  const { poll, h } = steerHead(p);
  if (parts.back !== false) {
    c.beginPath();
    c.moveTo(-34.5, -54);
    c.bezierCurveTo(-32.5, -62.5, -22, -64.5, -9, -61.5);
    c.bezierCurveTo(2, -59, 10, -61.5, 17, -65);
    c.quadraticCurveTo(lerp(34, 40, h), lerp(-68.5, -60.5, h), poll[0] - 1, poll[1] - 4.5);
    c.stroke();
  }
  if (parts.horns !== false) {
    const hs = p.horn ?? 1;
    const hx = poll[0];
    const hy = poll[1] - 1;
    c.beginPath();
    c.moveTo(hx + 2, hy - 1.5);
    c.quadraticCurveTo(hx + 19 * hs, hy - 2.5 * hs, hx + 30 * hs, hy - 21 * hs);
    c.moveTo(hx - 2, hy - 1.5);
    c.quadraticCurveTo(hx - 16 * hs, hy - 6.5 * hs, hx - 23 * hs, hy - 25 * hs);
    c.stroke();
  }
}

/**
 * A horse and its rider from the side, facing +x, hooves on y = 0: about 112 long, 80 at the
 * withers, the hat's crown near -128. People stay simple: a seat, a back, a hat.
 */
export function riderSide(c: Ctx, p: SidePose) {
  const stride = p.stride ?? 1;
  const ph = p.phase;
  const bob = Math.sin(TAU * ph * 2) * 1.2 * stride;
  leg(c, [21, -48], ph + 0.75, stride, true, 24, 24.5, 4.8, 0.26);
  leg(c, [-23, -54], ph + 0.5, stride, false, 27, 27.5, 6, 0.25);
  // barrel
  c.beginPath();
  c.moveTo(-34, -68);
  c.bezierCurveTo(-30, -80, -15, -79, -2, -75);
  c.bezierCurveTo(8, -73, 16, -76, 24, -80);
  c.bezierCurveTo(34, -80, 39, -70, 38, -60);
  c.bezierCurveTo(36, -48, 27, -42, 14, -41);
  c.bezierCurveTo(2, -40, -14, -41, -25, -46);
  c.bezierCurveTo(-35, -51, -38, -58, -34, -68);
  c.closePath();
  c.fill();
  // neck and head
  const poll: P2 = [44, -99 + bob];
  c.beginPath();
  c.moveTo(14, -79);
  c.quadraticCurveTo(28, -92, poll[0] - 4, poll[1] - 3);
  c.lineTo(poll[0] + 6, poll[1] + 10);
  c.quadraticCurveTo(44, -70, 36, -52);
  c.closePath();
  c.fill();
  limb(c, [poll[0] + 1, poll[1] + 4], [poll[0] + 13, poll[1] + 24], 7, 4.4);
  c.beginPath(); // ears
  c.moveTo(poll[0] - 3, poll[1] - 1);
  c.lineTo(poll[0] - 1, poll[1] - 9);
  c.lineTo(poll[0] + 3, poll[1] - 1);
  c.closePath();
  c.fill();
  // tail
  const sway = Math.sin(TAU * ph + 1) * 4 * stride;
  c.beginPath();
  c.moveTo(-31, -74);
  c.bezierCurveTo(-46, -72, -46 + sway, -50, -42 + sway, -30);
  c.bezierCurveTo(-40 + sway, -46, -37, -60, -30, -66);
  c.closePath();
  c.fill();
  leg(c, [26, -48], ph + 0.25, stride, true, 24, 24.5, 5.2, 0.26);
  leg(c, [-28, -54], ph, stride, false, 27, 27.5, 6.6, 0.25);
  // the rider: leg, back, head, hat
  const sy = bob * 0.6;
  limb(c, [1, -76 + sy], [8, -52 + sy], 5, 3.4);
  limb(c, [8, -52 + sy], [14, -49 + sy], 3, 2.4);
  c.beginPath();
  c.moveTo(-8, -77 + sy);
  c.quadraticCurveTo(-10, -102 + sy, -2, -110 + sy);
  c.lineTo(9, -109 + sy);
  c.quadraticCurveTo(12, -94 + sy, 8, -77 + sy);
  c.closePath();
  c.fill();
  limb(c, [5, -103 + sy], [18, -87 + sy], 3.2, 2.4);
  c.beginPath();
  c.arc(4.5, -115 + sy, 5.8, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(4.5, -120 + sy, 15, 2.4, -0.04, 0, TAU);
  c.fill();
  c.beginPath();
  c.roundRect(-1.6, -130 + sy, 12.2, 10.5, 4);
  c.fill();
}

// ------------------------------------------------------------------ from straight above

export interface TopPose {
  phase: number;
  /** The head turned to one side, radians. */
  turn?: number;
  horn?: number;
  stride?: number;
}

/** The outline of a steer's back from above (heading +x, about 100 long nose to tail-head). Path only. */
export function steerTopBody(c: Ctx, p: TopPose) {
  const stride = p.stride ?? 1;
  const w = Math.sin(TAU * p.phase) * 1.3 * stride; // the barrel swings as it walks
  c.beginPath();
  c.moveTo(-44, 0);
  c.bezierCurveTo(-45, -12, -38, -18 + w, -24, -18.5 + w);
  c.bezierCurveTo(-10, -21 + w, 4, -20.5 - w, 16, -17 - w);
  c.bezierCurveTo(24, -14.5, 30, -10, 36, -8);
  c.lineTo(36, 8);
  c.bezierCurveTo(30, 10, 24, 14.5, 16, 17 - w);
  c.bezierCurveTo(4, 20.5 - w, -10, 21 + w, -24, 18.5 + w);
  c.bezierCurveTo(-38, 18 + w, -45, 12, -44, 0);
  c.closePath();
}

/** Head, horns and tail from above. Fills with the current fillStyle unless `hornFill` is given for the horns. */
export function steerTopHead(c: Ctx, p: TopPose, hornFill?: string | CanvasGradient) {
  const stride = p.stride ?? 1;
  const turn = (p.turn ?? 0) + Math.sin(TAU * p.phase + 0.6) * 0.05 * stride;
  // tail
  const sway = Math.sin(TAU * p.phase + 2) * 5 * stride;
  c.beginPath();
  c.moveTo(-43, -1.2);
  c.quadraticCurveTo(-52, sway * 0.3, -60, sway);
  c.quadraticCurveTo(-52, sway * 0.3 + 1.6, -43, 1.2);
  c.closePath();
  c.fill();
  c.save();
  c.translate(34, 0);
  c.rotate(turn);
  // neck and head
  c.beginPath();
  c.moveTo(-2, -8.4);
  c.bezierCurveTo(6, -8.8, 10, -8.2, 14, -7.6);
  c.bezierCurveTo(20, -7, 26, -5.6, 29, -3.6);
  c.quadraticCurveTo(31, 0, 29, 3.6);
  c.bezierCurveTo(26, 5.6, 20, 7, 14, 7.6);
  c.bezierCurveTo(10, 8.2, 6, 8.8, -2, 8.4);
  c.closePath();
  c.fill();
  // ears
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(8, s * 10.5, 2.4, 4.8, s * 0.5, 0, TAU);
    c.fill();
  }
  // horns: straight out, then forward at the tips
  const hs = p.horn ?? 1;
  if (hornFill) c.fillStyle = hornFill;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(9.5, s * 5);
    c.quadraticCurveTo(10, s * 28 * hs, 23, s * 46 * hs);
    c.quadraticCurveTo(16.5, s * 28 * hs, 16, s * 5);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** A horse from above (heading +x, about 110 long), path only: body, neck and head as one outline. */
export function horseTopBody(c: Ctx, p: TopPose) {
  const stride = p.stride ?? 1;
  const w = Math.sin(TAU * p.phase) * 1 * stride;
  c.beginPath();
  c.moveTo(-46, 0);
  c.bezierCurveTo(-47, -9, -40, -13 + w, -28, -13 + w);
  c.bezierCurveTo(-14, -13.5 + w, 2, -13 - w, 14, -11.5 - w);
  c.bezierCurveTo(24, -10, 28, -6, 36, -5.2);
  c.bezierCurveTo(44, -4.8, 50, -5.6, 56, -4.4);
  c.bezierCurveTo(62, -3.4, 66, -2.4, 66, 0);
  c.bezierCurveTo(66, 2.4, 62, 3.4, 56, 4.4);
  c.bezierCurveTo(50, 5.6, 44, 4.8, 36, 5.2);
  c.bezierCurveTo(28, 6, 24, 10, 14, 11.5 - w);
  c.bezierCurveTo(2, 13 - w, -14, 13.5 + w, -28, 13 + w);
  c.bezierCurveTo(-40, 13 + w, -47, 9, -46, 0);
  c.closePath();
}

/** The horse's tail from above. */
export function horseTopTail(c: Ctx, p: TopPose) {
  const sway = Math.sin(TAU * p.phase + 2) * 5 * (p.stride ?? 1);
  c.beginPath();
  c.moveTo(-45, -2.4);
  c.quadraticCurveTo(-58, sway * 0.4 - 2, -68, sway);
  c.quadraticCurveTo(-58, sway * 0.4 + 3, -45, 2.4);
  c.closePath();
}

// ------------------------------------------------------------------ the herd as a line on the land

export interface Animal {
  x: number;
  y: number;
  /** Heading, radians. */
  a: number;
  /** How far along the line, 0 at the tail .. 1 at the very front. */
  u: number;
  /** How far to the side of the line's middle, -1..1. */
  v: number;
  phase: number;
  /** 0..1, for whatever a concept varies per animal (hide, horn, brightness). */
  r1: number;
  r2: number;
  r3: number;
  lead: boolean;
}

export interface River {
  /** The herd's middle line, tail first, as points to pass through. */
  line: P2[];
  /** Half the herd's width at its widest. */
  half: number;
  /** How many animals to try to place. */
  count: number;
  /** Closest two animals may stand, along and across. */
  gapAlong: number;
  gapAcross: number;
  /** How many at the very front are the leaders. */
  leaders: number;
  seed: number;
}

/** A smooth curve through the points (Catmull-Rom), sampled evenly along its length. */
export function trail(pts: P2[], step = 6): { x: number; y: number; a: number; s: number }[] {
  const raw: P2[] = [];
  const at = (i: number) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const q = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      raw.push([q(0), q(1)]);
    }
  }
  raw.push(pts[pts.length - 1]);
  const out: { x: number; y: number; a: number; s: number }[] = [];
  let carry = 0;
  let s = 0;
  for (let i = 0; i < raw.length - 1; i++) {
    const [ax, ay] = raw[i];
    const [bx, by] = raw[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    let d = carry;
    while (d < l) {
      out.push({ x: lerp(ax, bx, d / l), y: lerp(ay, by, d / l), a: Math.atan2(by - ay, bx - ax), s: s + d });
      d += step;
    }
    carry = d - l;
    s += l;
  }
  return out;
}

/**
 * Stand a herd along a line: a spearhead of leaders at the front, the body widening behind them
 * and thinning to stragglers at the tail. Animals keep their distance from each other, and each
 * faces the way the line runs where it stands, give or take.
 */
export function herdAlong(r: River): Animal[] {
  const rand = prng(r.seed);
  const path = trail(r.line, 4);
  const total = path[path.length - 1].s;
  const out: Animal[] = [];
  const cell = Math.max(r.gapAlong, r.gapAcross);
  const grid = new Map<string, Animal[]>();
  const key = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  /** The herd's half-width at u: a point at the front, full by a fifth of the way back, thin at the tail. */
  const width = (u: number) => r.half * Math.min(1, 0.1 + ((1 - u) / 0.2) ** 0.7) * (0.45 + 0.55 * Math.min(1, u / 0.25));
  const place = (u: number, v: number, lead: boolean, jitter: number): boolean => {
    const i = Math.round(clamp(u) * (path.length - 1));
    const p = path[i];
    const off = v * width(u);
    const x = p.x - Math.sin(p.a) * off;
    const y = p.y + Math.cos(p.a) * off;
    const a = p.a + (rand() - 0.5) * jitter;
    const ca = Math.cos(p.a);
    const sa = Math.sin(p.a);
    const [gx, gy] = [Math.floor(x / cell), Math.floor(y / cell)];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const o of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
          const ex = o.x - x;
          const ey = o.y - y;
          const al = (ex * ca + ey * sa) / r.gapAlong;
          const ac = (-ex * sa + ey * ca) / r.gapAcross;
          if (al * al + ac * ac < 1) return false;
        }
    const an: Animal = { x, y, a, u, v, phase: rand(), r1: rand(), r2: rand(), r3: rand(), lead };
    out.push(an);
    const k = key(x, y);
    grid.set(k, [...(grid.get(k) ?? []), an]);
    return true;
  };
  // the leaders: a loose arrowhead at the very front
  for (let i = 0, tries = 0; i < r.leaders && tries < 400; tries++) {
    const back = (i / Math.max(1, r.leaders - 1)) ** 1.2;
    const u = 1 - back * ((r.gapAlong * 2.6) / total) - rand() * 0.004;
    const v = (rand() - 0.5) * 1.7;
    if (place(u, v, true, 0.1)) i++;
  }
  // the body
  for (let tries = 0; out.length < r.count && tries < r.count * 60; tries++) {
    const u = 1 - (r.gapAlong * 2.9) / total - rand() ** 0.9 * (1 - (r.gapAlong * 2.9) / total);
    const g = (rand() + rand() + rand()) / 1.5 - 1; // gathered to the middle
    place(u, clamp(g * 1.15, -1, 1), false, 0.34);
  }
  return out;
}

// ------------------------------------------------------------------ the words, as the house style sets them

/** The caption: serif on a soft scrim, where the player puts it. `scrim` is the canvas's own dark. */
export function caption(c: Ctx, lines: string[], scrim: [number, number, number], ink = '#fff1e2', strength = 1) {
  const g = c.createLinearGradient(0, 560, 0, 900);
  const s = (a: number) => `rgba(${scrim[0]},${scrim[1]},${scrim[2]},${a * strength})`;
  g.addColorStop(0, s(0));
  g.addColorStop(0.35, s(0.5));
  g.addColorStop(0.7, s(0.86));
  g.addColorStop(1, s(0.95));
  c.fillStyle = g;
  c.fillRect(0, 560, 1600, 340);
  c.font = "420 38px 'Newsreader Variable', Georgia, serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = s(0.7 / strength);
  c.shadowBlur = 16;
  c.fillStyle = ink;
  lines.forEach((line, i) => c.fillText(line, 800, 766 + (i - (lines.length - 1) / 2) * 52));
  c.shadowBlur = 0;
}

/** Film grain, so flat gradients do not band. */
export function grain(c: Ctx, amount = 0.035, seed = 7) {
  const rand = prng(seed);
  const n = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = rand() * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  c.save();
  c.globalAlpha = amount;
  c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(cv, 'repeat')!;
  c.fillRect(0, 0, 1600, 900);
  c.restore();
}

// ------------------------------------------------------------------ the model sheet

/** Every figure in the kit, large, at a few moments of the stride: to judge the anatomy. */
export function sheet(c: Ctx) {
  c.fillStyle = '#e9d3b4';
  c.fillRect(0, 0, 1600, 900);
  c.fillStyle = '#2a1420';
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(170 + i * 310, 230);
    c.scale(2.3, 2.3);
    steerSide(c, { phase: i / 5, head: i === 4 ? 1 : i === 3 ? 0.5 : 0 });
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(220 + i * 330, 560);
    c.scale(2.1, 2.1);
    riderSide(c, { phase: i / 3 });
    c.restore();
  }
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(1180 + (i % 2) * 260, 420 + Math.floor(i / 2) * 170);
    c.scale(1.8, 1.8);
    c.fillStyle = '#7a3d22';
    steerTopBody(c, { phase: i / 4 });
    c.fill();
    steerTopHead(c, { phase: i / 4, turn: (i - 1.5) * 0.12 }, '#f3e6cf');
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(200 + i * 330, 760);
    c.scale(1.8, 1.8);
    c.fillStyle = '#3a2418';
    horseTopTail(c, { phase: i / 3 });
    c.fill();
    horseTopBody(c, { phase: i / 3 });
    c.fill();
    c.restore();
  }
}
