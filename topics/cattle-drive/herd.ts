/**
 * The herd: the topic's recurring image. A long line of small longhorns walking a trail, seen
 * from above in low sun, with the crew at its edges. Built once here and used by every chapter.
 *
 * A herd is laid along a Trail (a polyline with arc lengths). Every animal has a place in the
 * line (`lag`, 0 at the front, 1 at the back) and across it (`side`, -1..1); the trail decides
 * where that is on the ground. Bend the trail, or move the head along it, and the whole line
 * follows the leaders' path, the way a herd does.
 *
 * How it is drawn (the look of the whole topic):
 *   cattle    small dusk-coloured backs, lighter on the side the sun is on, with pale horns;
 *   shadows   the sun is low, so every animal lays a long shadow on the ground, and the shadow
 *             is the animal's side view: from above you still see a longhorn, or a rider;
 *   riders    a dark horse and one warm point of light: the hat. Riders are the lights;
 *   leaders   the few at the front can be lit: gold, with their own glow on the ground.
 *
 * The ground is the stage seen from straight above. A Lens (ground.ts) can look at the same
 * ground from low down instead: then each animal stands up as its side view (figures.ts).
 */
import { clamp, ease, hexMix, layer, lerp, mixHex, prng, rgba, TAU, W, type Ctx } from '../../src/engine/draw';
import { glow, haze, spark, tag } from '../../src/engine/house';
import { drawFigure, mountedPose, steerPose, type Figure } from './figures';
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

// ---------------------------------------------------------------- the light

/** Where the low sun is, seen from above: the way to it along the ground (up the stage, a little to the right). */
export const SUN_DIR: [number, number] = [0.292, -0.956];
/** How long a shadow is, for each unit of height. */
export const SHADOW = 2.1;
/** One unit of a side-view figure (figures.ts), in ground units: a longhorn is 13 long from above. */
export const FIG = 0.21;
/** Standing up, seen from low down, the animals are drawn a little larger than life: a mass, not a scatter. */
const SIDE_SCALE = 1.3;
const SHADE = '#07030C';

/** A camera looking at the ground (ground.ts). Without one the ground is the stage, seen from straight above. */
export interface Lens {
  /** A point on the ground, on the screen: where, how large one ground unit is there, and how far away. */
  at(x: number, y: number): { x: number; y: number; s: number; z: number };
  /** The ground around a point as a canvas transform: [a, b, c, d] (e and f are where `at` puts the point). */
  plane(x: number, y: number): [number, number, number, number];
  /** How much of an upright thing's height is seen (1 from the side, 0 from above), and of the ground's depth. */
  tall: number;
  down: number;
  /** How much the animals are drawn standing up (side views) and lying flat (from above): a cross-fade as the camera rises. */
  side: number;
  top: number;
  /** How far away the nearest and the furthest of the herd are: the further, the more dust in between. */
  near: number;
  far: number;
}

type M6 = [number, number, number, number, number, number];
/** The transform that lays a thing on the ground at (x, y), turned by `a` and scaled by `s`. */
function onGround(lens: Lens | undefined, x: number, y: number, a: number, s: number): M6 {
  const cs = Math.cos(a) * s;
  const sn = Math.sin(a) * s;
  if (!lens) return [cs, sn, -sn, cs, x, y];
  const [pa, pb, pc, pd] = lens.plane(x, y);
  const p = lens.at(x, y);
  return [pa * cs + pc * sn, pb * cs + pd * sn, -pa * sn + pc * cs, -pb * sn + pd * cs, p.x, p.y];
}
/** The transform that lays a side-view figure down as its shadow: its length along its heading, its height away from the sun. */
function asShadow(lens: Lens | undefined, x: number, y: number, a: number, s: number): M6 {
  // along the ground: the figure's x runs along its heading, as seen across the light; its height runs down-sun
  const hx = Math.cos(a);
  const hy = Math.sin(a);
  const [lx, ly] = [-SUN_DIR[1], SUN_DIR[0]]; // across the light
  const across = hx * lx + hy * ly;
  // (an animal walking straight at the sun still casts a shadow with some width)
  const w = (across < 0 ? -1 : 1) * lerp(0.45, 1, Math.abs(across)) * FIG * s;
  const k = FIG * s * SHADOW;
  const g: M6 = [lx * w, ly * w, SUN_DIR[0] * k, SUN_DIR[1] * k, x, y];
  if (!lens) return g;
  const [pa, pb, pc, pd] = lens.plane(x, y);
  const p = lens.at(x, y);
  return [pa * g[0] + pc * g[1], pb * g[0] + pd * g[1], pa * g[2] + pc * g[3], pb * g[2] + pd * g[3], p.x, p.y];
}
const init = (m: M6) => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] });

// ---------------------------------------------------------------- shapes from above

const ell = (p: Path2D, x: number, y: number, rx: number, ry: number) => {
  p.moveTo(x + rx, y);
  p.ellipse(x, y, rx, ry, 0, 0, TAU);
};
/** A longhorn from above, facing +x, 13 long: hips and barrel, shoulders; its head; its horns. */
const TOP = (() => {
  const body = new Path2D();
  ell(body, -1.5, 0, 4.9, 2.85);
  ell(body, 2.4, 0, 3.3, 2.4);
  const lit = new Path2D();
  ell(lit, -1.5, 0, 4.0, 2.05);
  ell(lit, 2.3, 0, 2.7, 1.75);
  const head = new Path2D();
  ell(head, 0, 0, 2.5, 1.35);
  const horns = new Path2D();
  for (const k of [-1, 1]) {
    horns.moveTo(-1.5, k * 0.9);
    horns.quadraticCurveTo(-2.3, k * 4.7, -0.1, k * 7.3);
  }
  return { body, lit, head, horns };
})();
/** A rider from above: the horse; the rider's shoulders; the hat. */
const TOP_RIDER = (() => {
  const horse = new Path2D();
  ell(horse, -1.2, 0, 5.6, 2.3);
  ell(horse, 3.2, 0, 3, 1.9);
  ell(horse, 7.6, 0, 3.3, 1.05);
  horse.moveTo(-6.4, 0.5);
  horse.lineTo(-9.4, 0);
  horse.lineTo(-6.4, -0.5);
  horse.closePath();
  const lit = new Path2D();
  ell(lit, -1.2, 0, 4.6, 1.5);
  const man = new Path2D();
  ell(man, 0.2, 0, 1.6, 3.1);
  return { horse, lit, man };
})();

/** The herd's colours in dusk light: each a back and the side of it the sun is on. Longhorns come in every colour. */
const COATS: [string, string][] = [
  ['#2E1D28', '#4C3136'],
  ['#55322E', '#84513C'],
  ['#70513F', '#AB805C'],
  ['#84705F', '#BDA286'],
];
const coatOf = (tone: number) => (tone < 0.22 ? 0 : tone < 0.62 ? 1 : tone < 0.9 ? 2 : 3);
/** How far towards the sun the light on a back sits. */
const LIT_OFF = 0.55;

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
  /** Where it stands when the herd is gathered in a mass, from the mass's middle; and which way it faces there. */
  mx: number;
  my: number;
  ma: number;
  /** How wide its horns are, and how it carries its head when it stands (-1 grazing .. 1 up). */
  horn: number;
  head: number;
}

/** How many animals at the front are the leaders. */
export const LEADERS = 6;
/** The gathered herd: half its width and half its depth on the ground. */
export const MASS = { rx: 318, ry: 112 };

export function makeHerd(n = 380, seed = 3): Beast[] {
  const r = prng(seed);
  const beasts: Beast[] = [];
  for (let i = 0; i < n; i++) {
    const lead = i < LEADERS;
    const lag = lead ? (i / LEADERS) * 0.03 : 0.035 + ((i - LEADERS) / (n - LEADERS)) * 0.965 + (r() - 0.5) * 0.01;
    // across the line: bunched towards the middle
    const side = lead ? (r() - 0.5) * 0.6 : (r() + r() + r() - 1.5) / 1.5;
    beasts.push({ lag, side, ph: r() * TAU, size: 0.85 + r() * 0.3, jlag: (r() - 0.5) * 0.35, jside: (r() - 0.5) * 2.6, tone: r(), mx: 0, my: 0, ma: 0, horn: 0.8 + r() * 0.45, head: r() < 0.3 ? -1 : r() * 1.3 - 0.5 });
  }
  // The mass: animals spread evenly through a loose, lumpy oval, a few straying off its edge.
  const pts: [number, number][] = [];
  while (pts.length < n) {
    const a = r() * TAU;
    const q = Math.sqrt(r());
    const lump = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2.4);
    const stray = r() < 0.035 ? 1.12 + r() * 0.16 : 1;
    pts.push([Math.cos(a) * q * lump * stray * MASS.rx, Math.sin(a) * q * lump * stray * MASS.ry]);
  }
  for (let it = 0; it < 26; it++) {
    for (let i = 0; i < n; i++) {
      let fx = 0;
      let fy = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dx = pts[i][0] - pts[j][0];
        const dy = (pts[i][1] - pts[j][1]) * 1.5;
        const d2 = dx * dx + dy * dy;
        if (d2 < 484 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          fx += (dx / d) * (22 - d);
          fy += (dy / d) * (22 - d);
        }
      }
      pts[i][0] += fx * 0.12;
      pts[i][1] += fy * 0.08;
    }
  }
  // The right of the mass will be the front of the line, so that it draws out without crossing itself.
  pts.sort((p, q) => q[0] - p[0]);
  const order = beasts.map((_, i) => i).sort((i, j) => beasts[i].lag - beasts[j].lag);
  const SLAB = 10;
  for (let k = 0; k < n; k += SLAB) {
    const slab = pts.slice(k, k + SLAB).sort((p, q) => p[1] - q[1]);
    const who = order.slice(k, k + SLAB).sort((i, j) => beasts[i].side - beasts[j].side);
    who.forEach((i, m) => {
      beasts[i].mx = slab[m][0];
      beasts[i].my = slab[m][1];
      // standing about: most face the way they will go, some any way at all
      beasts[i].ma = r() < 0.7 ? (r() - 0.5) * 0.9 : r() < 0.5 ? Math.PI + (r() - 0.5) * 0.9 : (r() - 0.5) * TAU;
    });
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
  /** The herd gathered in a mass around a point, before it strings out: `k` is how gathered each animal still is (1: in the mass). */
  mass?: { x: number; y: number; k: (lag: number) => number };
  /** How dark the shadows are, 0..1 (default 1). Night has none. */
  shadows?: number;
  /** Look at the ground through a camera (ground.ts). */
  lens?: Lens;
  /** From low down: how brightly an animal's horns catch the sun right now, 0..1, given where it is on the stage. Default: a glint here and there. */
  glint?: (x: number, b: Beast) => number;
}

export interface Placed {
  x: number;
  y: number;
  a: number;
  wet: number;
  /** How much it is walking (0 standing in the mass, 1 on the move; 1 if not given). */
  go?: number;
}

/** Turn from one heading to another the short way round. */
const turn = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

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
  let a = Math.atan2(p.ty, p.tx) + Math.sin(v.life * 0.6 + b.ph) * 0.12 * (1 - run);
  let wet = 0;
  let go = 1;
  if (v.mass) {
    const k = clamp(v.mass.k(b.lag));
    if (k > 0) {
      // standing in the mass: shifting its feet, turning its head about
      const mx = v.mass.x + b.mx + Math.sin(v.life * 0.23 + b.ph) * 2.2;
      const my = v.mass.y + b.my + Math.cos(v.life * 0.19 + b.ph * 1.7) * 1.4;
      const e = ease.io(k);
      x = lerp(x, mx, e);
      y = lerp(y, my, e);
      a = turn(a, b.ma + Math.sin(v.life * 0.3 + b.ph * 3) * 0.25, e);
      go = 1 - k;
    }
  }
  if (v.place) {
    const q = v.place(x, y, b);
    x = q.x;
    y = q.y;
    wet = q.wet ?? 0;
  }
  return { x, y, a, wet, go };
}

/** One longhorn from above, on its own (a herd is drawn all at once by `drawHerd`). */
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
  c.fill(TOP.body);
  c.translate(6.6 - 1.8 * graze, 0);
  c.fill(TOP.head);
  c.globalAlpha /= 1 - 0.45 * wet;
  c.strokeStyle = horn;
  c.lineWidth = 1.15;
  c.lineCap = 'round';
  c.stroke(TOP.horns);
  c.restore();
}

/** A long shadow on the ground: a side-view figure laid down away from the sun. */
function castShadow(g: Ctx, fig: Figure, lens: Lens | undefined, x: number, y: number, a: number, s: number) {
  const m = asShadow(lens, x, y, a, s);
  g.save();
  g.transform(...m);
  g.fill(fig.body);
  g.fill(fig.horns);
  g.restore();
}

/** Which side-view pose an animal is in right now. */
function poseOf(b: Beast, p: Placed, v: HerdView) {
  const run = v.run ?? 0;
  const graze = (v.graze ?? 0) * (0.5 + 0.5 * Math.sin(v.life * 0.8 + b.ph));
  const walking = (p.go ?? 1) > 0.5;
  return steerPose({
    walk: walking ? 1 : 0,
    step: v.life * lerp(3.1, 11, run) + b.ph,
    head: walking ? (graze > 0.5 ? -1 : run > 0.5 ? 0.3 : -0.15) : clamp(b.head + 0.35 * Math.sin(v.life * 0.21 + b.ph * 5), -1, 1),
    horn: b.horn,
    tail: Math.sin(v.life * 0.9 + b.ph * 2),
  });
}

/** Draw the herd. Returns where every animal is, for shots that want to point at some. */
export function drawHerd(c: Ctx, v: HerdView, herd: Beast[] = HERD): Placed[] {
  const lit = v.leaders ?? 0;
  const size = v.size ?? 1;
  const lens = v.lens;
  const top = lens ? lens.top : 1;
  const side = lens ? lens.side : 0;
  const placed = herd.map((b) => placeBeast(b, v));
  c.save();
  c.globalAlpha *= v.alpha ?? 1;

  // the long shadows, all one darkness
  const shade = (v.shadows ?? 1) * 0.72;
  if (shade > 0.01) {
    layer(
      c,
      shade,
      (g) => {
        g.fillStyle = SHADE;
        herd.forEach((b, i) => {
          const p = placed[i];
          if (p.wet > 0.5) return;
          castShadow(g, poseOf(b, p, v), lens, p.x, p.y, p.a, b.size * size);
        });
      },
      2,
    );
  }

  // the leaders' light on the ground, under them
  const spot = (p: Placed) => (lens ? lens.at(p.x, p.y) : { x: p.x, y: p.y, s: 1 });
  if (lit > 0) {
    for (let i = 0; i < Math.min(LEADERS, herd.length); i++) {
      const q = spot(placed[i]);
      glow(c, q.x, q.y, 34 * size * q.s, C.sun, 0.42 * lit);
    }
  }
  if ((v.first ?? 0) > 0) {
    const q = spot(placed[0]);
    glow(c, q.x, q.y, 70 * size * q.s, C.sun, 0.7 * (v.first ?? 0));
  }

  // from above: every back of one colour is one path
  if (top > 0.01) {
    const backs = COATS.map(() => new Path2D());
    const lights = COATS.map(() => new Path2D());
    const horns = new Path2D();
    const gold = { back: new Path2D(), light: new Path2D(), horns: new Path2D() };
    const wetOnes: number[] = [];
    // (the light sits towards the sun: on the screen, wherever the lens puts that)
    herd.forEach((b, i) => {
      const p = placed[i];
      if (p.wet > 0) return void wetOnes.push(i);
      const s = b.size * size;
      const m = onGround(lens, p.x, p.y, p.a, s);
      const leader = i < LEADERS && lit > 0;
      const coat = coatOf(b.tone);
      const graze = (v.graze ?? 0) * (0.5 + 0.5 * Math.sin(v.life * 0.8 + b.ph));
      const nod = 6.6 - 1.8 * graze + 0.25 * Math.sin(v.life * 1.7 + b.ph);
      const at = (dx: number): M6 => [m[0], m[1], m[2], m[3], m[4] + m[0] * dx, m[5] + m[1] * dx];
      const sun = onGround(lens, p.x + SUN_DIR[0] * LIT_OFF * s, p.y + SUN_DIR[1] * LIT_OFF * s, p.a, s);
      const headAt = at(nod);
      (leader ? gold.back : backs[coat]).addPath(TOP.body, init(m));
      (leader ? gold.back : backs[coat]).addPath(TOP.head, init(headAt));
      (leader ? gold.light : lights[coat]).addPath(TOP.lit, init(sun));
      (leader ? gold.horns : horns).addPath(TOP.horns, init(headAt));
    });
    c.save();
    c.globalAlpha *= top;
    COATS.forEach(([back, light], k) => {
      c.fillStyle = back;
      c.fill(backs[k]);
      c.fillStyle = light;
      c.fill(lights[k]);
    });
    const unit = lens ? lens.at(placed[0].x, placed[0].y).s : 1;
    c.lineCap = 'round';
    c.lineWidth = 0.95 * size * unit;
    c.strokeStyle = rgba('#D9C4A8', 0.9);
    c.stroke(horns);
    if (lit > 0) {
      c.fillStyle = mixHex(COATS[2][0], C.sun, lit);
      c.fill(gold.back);
      c.fillStyle = mixHex(COATS[2][1], C.hot, lit);
      c.fill(gold.light);
      c.strokeStyle = mixHex(C.horn, '#FFFFFF', lit);
      c.stroke(gold.horns);
    }
    for (const i of wetOnes) {
      const b = herd[i];
      const p = placed[i];
      const leader = i < LEADERS && lit > 0;
      const tone = COATS[coatOf(b.tone)][1];
      beast(c, p.x, p.y, p.a, b.size * size, leader ? mixHex(tone, C.hot, lit) : tone, C.horn, p.wet);
    }
    c.restore();
  }

  // from low down: each animal stands up as its side view, the far ones first
  if (lens && side > 0.01) {
    const far = herd.map((_, i) => i).sort((i, j) => placed[i].y - placed[j].y);
    c.save();
    c.globalAlpha *= side;
    far.forEach((i, n) => {
      const b = herd[i];
      const p = placed[i];
      const q = lens.at(p.x, p.y);
      // dust hangs between the rows, lit from behind: a thin veil of it every so often
      if (n % 60 === 59) haze(c, q.x * 0.3 + W * 0.36, q.y - 12 * q.s * lens.tall, 900, 30 * lens.tall + 6, C.amber, 0.11);
      if (q.x < -120 || q.x > W + 120) return;
      const s = q.s * FIG * SIDE_SCALE * b.size * size;
      const cs = Math.cos(p.a);
      const leader = i < LEADERS && lit > 0;
      // the further off, the more dust there is between: paler, warmer, softer
      const depth = clamp((q.z - lens.near) / (lens.far - lens.near));
      const fill = leader ? mixHex('#1A0C12', C.amber, 0.5 * lit) : mixHex('#0E0610', '#5A2A22', 0.75 * depth);
      // a horn is as dark as the animal until it catches the sun: a glint, here and there, never all at once
      const glint = clamp(v.glint?.(q.x, b) ?? Math.sin(v.life * 0.6 + b.ph * 7) ** 16);
      c.save();
      c.translate(q.x, q.y);
      // facing left or right, and narrower when it faces the camera or away
      c.scale(lerp(0.55, 1, Math.abs(cs)), 1);
      drawFigure(c, poseOf(b, p, v), 0, 0, s, {
        fill,
        rim: C.sun,
        rimA: (0.5 - 0.22 * depth) * (0.6 + 0.4 * Math.sin(b.ph * 9)),
        rimW: 1.05,
        horn: hexMix(hexMix('#1C0D14', '#6E3F2C', depth * 0.8, 4), C.horn, glint, 6),
        glint: 0.9 * glint,
        flip: cs < 0,
        tall: lerp(1, 0.75, 1 - lens.tall),
      });
      c.restore();
    });
    c.restore();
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

/** Where each of the twelve waits around the gathered herd, as an angle round it and how far out (1: its edge). */
const HOLD: [number, number][] = [
  [-0.5, 1.2], [0.42, 1.2], [-1.15, 1.26], [1.2, 1.24], [-1.95, 1.24], [1.85, 1.26], [-2.55, 1.22], [2.45, 1.22], [2.95, 1.16], [-3.0, 1.3], [0, 1.3], [-1.57, 1.75],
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
  let x = p.x - p.ty * across;
  let y = p.y + p.tx * across;
  let a = Math.atan2(p.ty, p.tx);
  let go = 1;
  const i = CREW.indexOf(r);
  if (v.mass && i >= 0) {
    const k = clamp(v.mass.k(clamp(r.lag)));
    if (k > 0) {
      // holding the herd: walking slowly to and fro along its edge
      const [ang, far] = HOLD[i];
      const at = ang + Math.sin(v.life * 0.11 + i * 2.1) * 0.07;
      const e = ease.io(k);
      x = lerp(x, v.mass.x + Math.cos(at) * MASS.rx * far, e);
      y = lerp(y, v.mass.y + Math.sin(at) * MASS.ry * far * 1.12, e);
      a = turn(a, Math.cos(v.life * 0.11 + i * 2.1) * Math.sin(ang) > 0 ? 0.15 : Math.PI - 0.15, e);
      go = 1 - 0.6 * k;
    }
  }
  return { x, y, a, wet: 0, go };
}

/** A rider from above: a dark horse, its long shadow, and a point of warm light: the hat. `lit` brightens it. */
export function rider(c: Ctx, x: number, y: number, a: number, lit = 0.5, s = 1, color = C.rider, lens?: Lens, life = 0) {
  const top = lens ? lens.top : 1;
  const side = lens ? lens.side : 0;
  const q = lens ? lens.at(x, y) : { x, y, s: 1, z: 0 };
  const fig = mountedPose({ walk: 1, step: life * 3.4 + x * 0.05 });
  // its shadow
  c.save();
  c.globalAlpha *= 0.55;
  c.fillStyle = SHADE;
  c.transform(...asShadow(lens, x, y, a, s * 1.12));
  c.fill(fig.body);
  c.restore();
  if (top > 0.01) {
    c.save();
    c.globalAlpha *= top;
    glow(c, q.x, q.y, 30 * s * q.s, color, 0.22 + 0.5 * lit);
    const m = onGround(lens, x, y, a, s);
    c.save();
    c.transform(...m);
    c.fillStyle = '#2B1820';
    c.fill(TOP_RIDER.horse);
    c.restore();
    c.save();
    c.transform(...onGround(lens, x + SUN_DIR[0] * 0.5 * s, y + SUN_DIR[1] * 0.5 * s, a, s));
    c.fillStyle = '#4E2E2E';
    c.fill(TOP_RIDER.lit);
    c.restore();
    c.save();
    c.transform(...m);
    c.fillStyle = '#1C0F16';
    c.fill(TOP_RIDER.man);
    // the hat: a brim, and the crown catching the light
    c.fillStyle = mixHex(mixHex('#C9A06E', color, 0.6), C.hot, 0.5 * lit);
    c.beginPath();
    c.arc(0.3, 0, 2.75, 0, TAU);
    c.fill();
    c.fillStyle = mixHex(color, '#FFFFFF', 0.3 + 0.6 * lit);
    c.beginPath();
    c.arc(0.3 + SUN_DIR[0] * 0.5, SUN_DIR[1] * 0.5, 1.45, 0, TAU);
    c.fill();
    c.restore();
    glow(c, q.x, q.y, 8 * s * q.s, C.hot, 0.15 + 0.45 * lit);
    c.restore();
  }
  if (lens && side > 0.01) {
    c.save();
    c.globalAlpha *= side;
    const k = q.s * FIG * 1.12 * s;
    const cs = Math.cos(a);
    c.translate(q.x, q.y);
    c.scale(lerp(0.6, 1, Math.abs(cs)), 1);
    drawFigure(c, fig, 0, 0, k, { fill: '#120912', rim: C.dust, rimA: 0.8, flip: cs < 0, tall: lerp(1, 0.75, 1 - lens.tall) });
    c.restore();
    // the rider's light: one small point at the hat, so the eye can find twelve of them
    const hy = q.y - 86 * k * lerp(1, 0.75, 1 - lens.tall);
    spark(c, q.x, hy, 0.1 + 0.1 * lit, { skirt: C.amber, body: color, hot: C.hot }, (0.45 + 0.55 * lit) * side);
  }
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
      rider(c, p.x, p.y, p.a, opts.lit?.(r, i) ?? 0.4, opts.size ?? 1, C.rider, v.lens, v.life * (0.4 + 0.6 * (p.go ?? 1)));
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

export const mainView = (life: number, extra: Partial<HerdView> = {}): HerdView => ({ trail: MAIN, head: MAIN_HEAD, length: 1050, width: 46, life, ...extra });
