/**
 * The herd: the topic's recurring image. A long overhead line of small longhorns walking a
 * trail, with the crew at its edges. Built once here and used by Chapters 2, 3, 4 and 5.5.
 *
 * A herd is laid along a Trail (a polyline with arc lengths). Every animal has a place in the
 * line (`lag`, 0 at the front, 1 at the back) and across it (`side`, -1..1); the trail decides
 * where that is on the stage. Bend the trail, or move the head along it, and the whole line
 * follows the leaders' path, the way a herd does.
 *
 * Animatic: placeholder art. The shape of the idea is the real one.
 */
import { circle, clamp, ease, lerp, mixHex, prng, rgba, TAU, W, type Ctx } from '../../src/engine/draw';
import { glow, haze, tag } from '../../src/engine/house';
import { C } from './look';

// ---------------------------------------------------------------- the trail

export interface TrailPoint {
  x: number;
  y: number;
  /** The unit direction of travel. */
  tx: number;
  ty: number;
}

/** A path on the ground, measured along its length. Before its start and past its end it runs on straight. */
export class Trail {
  readonly total: number;
  private cum: number[] = [0];
  constructor(readonly pts: [number, number][]) {
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.total = this.cum[this.cum.length - 1];
  }
  at(s: number): TrailPoint {
    const p = this.pts;
    const n = p.length;
    const dir = (i: number) => {
      const dx = p[i + 1][0] - p[i][0];
      const dy = p[i + 1][1] - p[i][1];
      const l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    };
    if (s <= 0) {
      const [tx, ty] = dir(0);
      return { x: p[0][0] + tx * s, y: p[0][1] + ty * s, tx, ty };
    }
    if (s >= this.total) {
      const [tx, ty] = dir(n - 2);
      return { x: p[n - 1][0] + tx * (s - this.total), y: p[n - 1][1] + ty * (s - this.total), tx, ty };
    }
    // binary search for the segment
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= s) lo = mid;
      else hi = mid;
    }
    const u = (s - this.cum[lo]) / (this.cum[hi] - this.cum[lo] || 1);
    const [tx, ty] = dir(Math.min(lo, n - 2));
    return { x: lerp(p[lo][0], p[hi][0], u), y: lerp(p[lo][1], p[hi][1], u), tx, ty };
  }
}

/** A smooth path through control points (Catmull-Rom), as a polyline. */
export function smooth(ctrl: [number, number][], per = 24): [number, number][] {
  const out: [number, number][] = [];
  const P = (i: number) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i))];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

// ---------------------------------------------------------------- the animals

export interface Beast {
  /** Place in the line: 0 at the front, 1 at the back. */
  lag: number;
  /** Place across the line, -1..1. */
  side: number;
  /** Its own rhythm. */
  ph: number;
  size: number;
  /** Where it would be if the herd had not sorted itself out yet (3.1). */
  jlag: number;
  jside: number;
  tone: number;
}

/** How many animals at the front are the leaders. */
export const LEADERS = 6;

export function makeHerd(n = 300, seed = 3): Beast[] {
  const r = prng(seed);
  const beasts: Beast[] = [];
  for (let i = 0; i < n; i++) {
    const lead = i < LEADERS;
    const lag = lead ? (i / LEADERS) * 0.03 : 0.035 + ((i - LEADERS) / (n - LEADERS)) * 0.965 + (r() - 0.5) * 0.01;
    // across the line: bunched towards the middle
    const side = lead ? (r() - 0.5) * 0.6 : (r() + r() + r() - 1.5) / 1.5;
    beasts.push({ lag, side, ph: r() * TAU, size: 0.85 + r() * 0.3, jlag: (r() - 0.5) * 0.35, jside: (r() - 0.5) * 2.6, tone: r() });
  }
  return beasts;
}

/** The same herd everywhere it appears. */
export const HERD = makeHerd();

/** How wide the line is at a place along it: narrow at the leaders, widest in the middle, loose at the back. */
const profile = (lag: number) => lerp(0.32, 1, ease.out(clamp(lag / 0.22))) * lerp(1, 0.85, lag);

export interface HerdView {
  trail: Trail;
  /** Where the leaders are, along the trail. */
  head: number;
  /** How long the line is on the stage (a mile or more). */
  length?: number;
  /** Half the line's width at its widest. */
  width?: number;
  /** Seconds, for the walking. */
  life: number;
  /** 1: sorted into a line; 0: a loose crowd. */
  order?: number;
  /** How brightly the leaders are lit, 0..1. */
  leaders?: number;
  /** How large each animal is drawn. */
  size?: number;
  alpha?: number;
  /** 0: walking. 1: running flat out (stampede). */
  run?: number;
  /** 1: heads down, grazing as they go. */
  graze?: number;
  /** Lift one animal out: the lead steer gets its own light (Old Blue). */
  first?: number;
  /** Change where an animal ends up (a river's current). */
  place?: (x: number, y: number, b: Beast) => { x: number; y: number; wet?: number };
}

export interface Placed {
  x: number;
  y: number;
  a: number;
  wet: number;
}

export function placeBeast(b: Beast, v: HerdView): Placed {
  const L = v.length ?? 1000;
  const w = v.width ?? 34;
  const order = v.order ?? 1;
  const run = v.run ?? 0;
  const lag = b.lag + (1 - order) * b.jlag * (b.lag < 0.03 ? 0.2 : 1);
  const pace = lerp(0.9, 7, run);
  const s = v.head - lag * L + Math.sin(v.life * pace + b.ph) * lerp(2, 5, run);
  const p = v.trail.at(s);
  const across = lerp(b.jside, b.side, order) * w * profile(clamp(b.lag)) + Math.sin(v.life * 0.4 + b.ph * 2) * 2.5;
  let x = p.x - p.ty * across;
  let y = p.y + p.tx * across;
  let wet = 0;
  if (v.place) {
    const q = v.place(x, y, b);
    x = q.x;
    y = q.y;
    wet = q.wet ?? 0;
  }
  return { x, y, a: Math.atan2(p.ty, p.tx) + Math.sin(v.life * 0.6 + b.ph) * 0.12 * (1 - run), wet };
}

/** One longhorn from above: a body, a head, and the long horns. */
export function beast(c: Ctx, x: number, y: number, a: number, s: number, body: string, horn: string, wet = 0, graze = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  if (wet > 0) {
    // swimming: only the back and the head show, and the water rings around it
    c.strokeStyle = rgba(C.water, 0.5 * wet);
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, 0, 9, 5, 0, 0, TAU);
    c.stroke();
  }
  c.fillStyle = body;
  c.globalAlpha *= 1 - 0.45 * wet;
  c.beginPath();
  c.ellipse(0, 0, 6.2, 2.9, 0, 0, TAU);
  c.fill();
  const hx = 7 - 1.8 * graze;
  c.beginPath();
  c.ellipse(hx, 0, 2.1, 1.6, 0, 0, TAU);
  c.fill();
  c.globalAlpha /= 1 - 0.45 * wet;
  c.strokeStyle = horn;
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(hx + 1.6, -6.2);
  c.quadraticCurveTo(hx - 1.4, 0, hx + 1.6, 6.2);
  c.stroke();
  c.restore();
}

/** Draw the herd. Returns where every animal is, for shots that want to point at some. */
export function drawHerd(c: Ctx, v: HerdView, herd: Beast[] = HERD): Placed[] {
  const lit = v.leaders ?? 0;
  const size = v.size ?? 1;
  const graze = v.graze ?? 0;
  const placed = herd.map((b) => placeBeast(b, v));
  c.save();
  c.globalAlpha *= v.alpha ?? 1;
  // the leaders' light, under them
  if (lit > 0) {
    for (let i = 0; i < LEADERS; i++) glow(c, placed[i].x, placed[i].y, 34 * size, C.sun, 0.42 * lit);
  }
  if ((v.first ?? 0) > 0) glow(c, placed[0].x, placed[0].y, 70 * size, C.sun, 0.7 * (v.first ?? 0));
  for (let i = herd.length - 1; i >= 0; i--) {
    const b = herd[i];
    const p = placed[i];
    const leader = i < LEADERS;
    const tone = mixHex(C.beastDim, C.beast, 0.35 + 0.65 * b.tone);
    const body = leader && lit > 0 ? mixHex(tone, C.hot, lit) : tone;
    const horn = leader && lit > 0 ? mixHex(C.horn, '#FFFFFF', lit) : C.horn;
    const g = graze * (0.5 + 0.5 * Math.sin(v.life * 0.8 + b.ph));
    beast(c, p.x, p.y, p.a, b.size * size, body, horn, p.wet, g);
  }
  c.restore();
  return placed;
}

// ---------------------------------------------------------------- the crew

export type Role = 'point' | 'swing' | 'flank' | 'drag' | 'boss' | 'wrangler';

export interface Rider {
  role: Role;
  /** Along the line, as for the animals; negative is ahead of the leaders. */
  lag: number;
  /** Which side, and how far out: 1 is just outside the edge. */
  side: number;
}

/** The twelve riders: two on point, swing and flank pairs down the sides, two on drag, the boss ahead, the wrangler with the horses. */
export const CREW: Rider[] = [
  { role: 'point', lag: 0.05, side: -1 },
  { role: 'point', lag: 0.05, side: 1 },
  { role: 'swing', lag: 0.27, side: -1 },
  { role: 'swing', lag: 0.27, side: 1 },
  { role: 'flank', lag: 0.5, side: -1 },
  { role: 'flank', lag: 0.5, side: 1 },
  { role: 'flank', lag: 0.72, side: -1 },
  { role: 'flank', lag: 0.72, side: 1 },
  { role: 'drag', lag: 1.04, side: -0.4 },
  { role: 'drag', lag: 1.05, side: 0.45 },
  { role: 'boss', lag: -0.2, side: 0.6 },
  { role: 'wrangler', lag: 0.62, side: -3.4 },
];

export function riderAt(r: Rider, v: HerdView, extra = { lag: 0, side: 0 }): Placed {
  const L = v.length ?? 1000;
  const w = v.width ?? 34;
  const lag = r.lag + extra.lag;
  const s = v.head - lag * L + Math.sin(v.life * 0.9 + r.lag * 9) * 3;
  const p = v.trail.at(s);
  // outside the edge (|side| >= 1, further out the larger it is), or inside the line's width (drag)
  const out = Math.abs(r.side);
  const across = (out >= 1 ? Math.sign(r.side) * (w * profile(clamp(lag)) + 16 + (out - 1) * 40) : r.side * w * 0.8) + extra.side;
  return { x: p.x - p.ty * across, y: p.y + p.tx * across, a: Math.atan2(p.ty, p.tx), wet: 0 };
}

/** A rider from above: a horse, and a point of light on it. `lit` brightens it. */
export function rider(c: Ctx, x: number, y: number, a: number, lit = 0.5, s = 1, color = C.rider) {
  glow(c, x, y, 26 * s, color, 0.25 + 0.5 * lit);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.fillStyle = mixHex(C.beastDim, '#3A2430', 0.5);
  c.beginPath();
  c.ellipse(0, 0, 7.5, 2.6, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(8.5, 0, 2.6, 1.4, 0, 0, TAU);
  c.fill();
  c.restore();
  c.fillStyle = mixHex(color, C.hot, lit);
  circle(c, x, y, 3.4 * s);
  c.fill();
}

/** Draw the crew around a herd. `lit(role)` says how brightly each is lit; `alpha(role)` whether it is there. */
export function drawCrew(c: Ctx, v: HerdView, opts: { lit?: (r: Rider, i: number) => number; alpha?: (r: Rider, i: number) => number; size?: number; crew?: Rider[] } = {}): Placed[] {
  const crew = opts.crew ?? CREW;
  return crew.map((r, i) => {
    const p = riderAt(r, v);
    const a = opts.alpha?.(r, i) ?? 1;
    if (a > 0.01) {
      c.save();
      c.globalAlpha *= a;
      rider(c, p.x, p.y, p.a, opts.lit?.(r, i) ?? 0.4, opts.size ?? 1);
      c.restore();
    }
    return p;
  });
}

// ---------------------------------------------------------------- around the herd

/** Where the chuck wagon and the horse herd go, beside the line (the horses off to one side, out of the dust). */
export const WAGON_AT: Rider = { role: 'boss', lag: 0.36, side: 2.4 };
export const REMUDA_AT: Rider = { role: 'wrangler', lag: 0.6, side: -4.8 };

/** The chuck wagon from above: a pale canvas cover on a box, with its team ahead. */
export function wagon(c: Ctx, x: number, y: number, a: number, lit = 0.4) {
  glow(c, x, y, 40, C.rider, 0.2 + 0.4 * lit);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = mixHex('#D9C7B0', C.hot, lit);
  c.beginPath();
  c.roundRect(-12, -6, 22, 12, 4);
  c.fill();
  c.strokeStyle = rgba('#5A3E36', 0.8);
  c.lineWidth = 1;
  for (const gx of [-6, 0, 6]) {
    c.beginPath();
    c.moveTo(gx, -6);
    c.lineTo(gx, 6);
    c.stroke();
  }
  c.fillStyle = C.beastDim;
  for (const dy of [-3, 3]) {
    c.beginPath();
    c.ellipse(20, dy, 5, 1.8, 0, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** The horse herd (the remuda): smaller, darker, loosely bunched. */
const REMUDA = (() => {
  const r = prng(17);
  return Array.from({ length: 34 }, () => ({ dx: (r() - 0.5) * 120, dy: (r() - 0.5) * 46, ph: r() * TAU }));
})();
export function remuda(c: Ctx, x: number, y: number, a: number, life: number, lit = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  if (lit > 0) glow(c, 0, 0, 110, C.rider, 0.25 * lit);
  for (const h of REMUDA) {
    const hx = h.dx + Math.sin(life * 0.8 + h.ph) * 2;
    c.fillStyle = mixHex('#7A5A64', C.rider, 0.25 * lit);
    c.beginPath();
    c.ellipse(hx, h.dy, 5.2, 1.9, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(hx + 6, h.dy, 1.8, 1.1, 0, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** The ground going by under a moving herd: faint tufts, drifting back. */
const TUFTS = (() => {
  const r = prng(29);
  return Array.from({ length: 70 }, () => ({ x: r() * (W + 80), y: 40 + r() * 560, s: 0.6 + r() * 0.8 }));
})();
export function ground(c: Ctx, life: number, speed = 12, color = C.faint, a = 0.6) {
  c.save();
  c.strokeStyle = rgba(color, a);
  c.lineWidth = 1;
  for (const t of TUFTS) {
    const x = ((((t.x - life * speed) % (W + 80)) + W + 80) % (W + 80)) - 40;
    c.beginPath();
    c.moveTo(x - 3 * t.s, t.y);
    c.lineTo(x, t.y - 4 * t.s);
    c.lineTo(x + 3 * t.s, t.y);
    c.stroke();
  }
  c.restore();
}

/** Dust raised by the herd: soft and warm, thickest at the back. */
export function dust(c: Ctx, x: number, y: number, rx: number, ry: number, a: number) {
  haze(c, x, y, rx, ry, C.dust, a);
}

/** A small label by something on the stage. */
export const label = (c: Ctx, str: string, x: number, y: number, a = 1, color = C.ink, size = 15) => tag(c, str, x, y, color, a, 'center', size);

// ---------------------------------------------------------------- the standard view

/** The overhead view of Chapter 2, which 3.1, 3.3, 3.5 and 6.3 return to: the line runs left to right, the leaders at the right. */
export const MAIN = new Trail(smooth([[-700, 380], [-200, 360], [200, 330], [560, 350], [900, 300], [1200, 310], [1500, 280], [2100, 260]], 30));
/** Where the leaders stand in the standard view. */
export const MAIN_HEAD = 1190 + 700;

export const mainView = (life: number, extra: Partial<HerdView> = {}): HerdView => ({ trail: MAIN, head: MAIN_HEAD, length: 1050, width: 38, life, ...extra });
