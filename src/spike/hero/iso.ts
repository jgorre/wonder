/**
 * The diorama lens: a small orthographic camera and a lit, shaded drawing vocabulary.
 *
 * Everything is placed in world units (metres: x runs down-right on screen, y down-left,
 * z up) and shaded from the mood's one key light and its two-tone ambient (sky from above,
 * bounce from below), so a face's colour is always "what it is made of" times "the light
 * that reaches it". Nothing here knows about banks.
 */
import { TAU, type Ctx } from '../canvas';
import type { Mood } from './moods';

export type V3 = readonly [number, number, number];
export type RGB = readonly [number, number, number];

export const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const to8 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
export const css = (c: RGB, a = 1): string => (a >= 1 ? `rgb(${to8(c[0])},${to8(c[1])},${to8(c[2])})` : `rgba(${to8(c[0])},${to8(c[1])},${to8(c[2])},${a})`);
export const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mulc = (a: RGB, b: RGB): RGB => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export const scl = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const addc = (a: RGB, b: RGB): RGB => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const WHITE: RGB = [1, 1, 1];
export const BLACK: RGB = [0, 0, 0];

export const UP: V3 = [0, 0, 1];
export const XP: V3 = [1, 0, 0];
export const YP: V3 = [0, 1, 0];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** Screen = origin + ax·x + bx·y (across), ay·x + by·y + zy·z (down). */
export interface Cam {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  zy: number;
  ox: number;
  oy: number;
  zoom: number;
  /** Unit vector from the scene towards the camera. */
  eye: V3;
}

/** An orthographic camera looking at `target`, which lands on screen at (cx, cy). */
export function camera(yawDeg: number, elevDeg: number, zoom: number, target: V3, cx: number, cy: number): Cam {
  const y = (yawDeg * Math.PI) / 180;
  const e = (elevDeg * Math.PI) / 180;
  const ax = zoom * Math.cos(y);
  const bx = -zoom * Math.sin(y);
  const ay = zoom * Math.sin(y) * Math.sin(e);
  const by = zoom * Math.cos(y) * Math.sin(e);
  const zy = -zoom * Math.cos(e);
  return {
    ax,
    ay,
    bx,
    by,
    zy,
    zoom,
    ox: cx - (ax * target[0] + bx * target[1]),
    oy: cy - (ay * target[0] + by * target[1] + zy * target[2]),
    eye: [Math.sin(y) * Math.cos(e), Math.cos(y) * Math.cos(e), Math.sin(e)],
  };
}

const shoulder = (x: number) => (x <= 0.72 ? x : 0.72 + 0.28 * (1 - Math.exp(-(x - 0.72) / 0.28)));

export interface FaceCols {
  t?: RGB;
  x?: RGB;
  y?: RGB;
}

export class Iso {
  /** 0..1: how far into the haze the thing being drawn is. */
  fog = 0;
  /** Inside the bank the ambient is the room's own (lamps, and what sky gets in). */
  inside = false;
  /** Towards the key light, on screen (unit). */
  readonly lx: number;
  readonly ly: number;

  constructor(
    public g: Ctx,
    readonly cam: Cam,
    readonly m: Mood,
  ) {
    const kx = cam.ax * m.key[0] + cam.bx * m.key[1];
    const ky = cam.ay * m.key[0] + cam.by * m.key[1] + cam.zy * m.key[2];
    const l = Math.hypot(kx, ky) || 1;
    this.lx = kx / l;
    this.ly = ky / l;
  }

  sx(x: number, y: number) {
    return this.cam.ox + this.cam.ax * x + this.cam.bx * y;
  }
  sy(x: number, y: number, z: number) {
    return this.cam.oy + this.cam.ay * x + this.cam.by * y + this.cam.zy * z;
  }
  /** Pixels per metre of height. */
  get up() {
    return -this.cam.zy;
  }
  /** Depth for painter's order: larger is nearer the camera. */
  depth(x: number, y: number) {
    return x * this.cam.ay + y * this.cam.by;
  }

  /** Draw on another surface for a while (a soft shadow buffer, say) with the same camera. */
  on(g: Ctx, draw: () => void) {
    const keep = this.g;
    this.g = g;
    draw();
    this.g = keep;
  }

  // ---------------------------------------------------------------- light

  /** The colour of a surface: albedo × (ambient for its tilt + key light it faces), then haze. */
  shade(alb: RGB, n: V3, vis = 1, extra?: RGB): RGB {
    const m = this.m;
    const sky = this.inside ? m.inSky : m.sky;
    const bounce = this.inside ? m.inBounce : m.bounce;
    const h = 0.5 + 0.5 * n[2];
    const d = Math.max(0, n[0] * m.key[0] + n[1] * m.key[1] + n[2] * m.key[2]) * vis;
    let r = alb[0] * (bounce[0] + (sky[0] - bounce[0]) * h + m.keyCol[0] * d + (extra ? extra[0] : 0));
    let g = alb[1] * (bounce[1] + (sky[1] - bounce[1]) * h + m.keyCol[1] * d + (extra ? extra[1] : 0));
    let b = alb[2] * (bounce[2] + (sky[2] - bounce[2]) * h + m.keyCol[2] * d + (extra ? extra[2] : 0));
    // a soft shoulder: very bright surfaces compress towards white instead of clipping flat
    r = shoulder(r);
    g = shoulder(g);
    b = shoulder(b);
    const f = this.fog;
    if (f > 0) {
      r += (m.haze[0] - r) * f;
      g += (m.haze[1] - g) * f;
      b += (m.haze[2] - b) * f;
    }
    return [r, g, b];
  }
  col(alb: RGB, n: V3, vis = 1, extra?: RGB, a = 1) {
    return css(this.shade(alb, n, vis, extra), a);
  }
  /** What a cast shadow multiplies a surface by: its unlit colour over its lit colour. */
  shadowTint(n: V3, strength = 1): RGB {
    const lit = this.shade(WHITE, n, 1);
    const dark = this.shade(WHITE, n, 0);
    return [0, 1, 2].map((i) => 1 - strength * (1 - dark[i] / Math.max(0.001, lit[i]))) as unknown as RGB;
  }

  // ---------------------------------------------------------------- shapes

  path(pts: readonly V3[]) {
    const g = this.g;
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const x = this.sx(p[0], p[1]);
      const y = this.sy(p[0], p[1], p[2]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.closePath();
  }
  /** A filled face. It is also stroked hair-thin in its own colour, to close the seams between faces. */
  face(pts: readonly V3[], fill: string | CanvasGradient) {
    const g = this.g;
    this.path(pts);
    g.fillStyle = fill;
    g.fill();
    if (typeof fill === 'string') {
      g.strokeStyle = fill;
      g.lineWidth = 0.7;
      g.lineJoin = 'round';
      g.stroke();
    }
  }
  /** A gradient between two world points, for faces whose light changes across them. */
  grad(a: V3, b: V3, stops: [number, string][]) {
    const gr = this.g.createLinearGradient(this.sx(a[0], a[1]), this.sy(a[0], a[1], a[2]), this.sx(b[0], b[1]), this.sy(b[0], b[1], b[2]));
    for (const [at, c] of stops) gr.addColorStop(at, c);
    return gr;
  }

  /** A box: its three visible faces, each in its own light. `vis` is how much key light reaches it. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, alb: RGB | FaceCols, vis = 1, extra?: RGB) {
    const c = (Array.isArray(alb) ? { t: alb, x: alb, y: alb } : alb) as FaceCols;
    if (c.x) this.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], this.col(c.x, XP, vis, extra));
    if (c.y) this.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], this.col(c.y, YP, vis, extra));
    if (c.t) this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], this.col(c.t, UP, vis, extra));
  }

  /**
   * Draw on a plane of the world: inside `draw`, canvas units are metres along `u` and `v`
   * from `o`. This is how flat detail (windows, tiles, panelling, a dial) is put on a face,
   * and how one shape is reused as itself, as its shadow and as its reflection.
   */
  plane(o: V3, u: V3, v: V3, draw: (g: Ctx) => void) {
    const g = this.g;
    const c = this.cam;
    g.save();
    g.transform(c.ax * u[0] + c.bx * u[1], c.ay * u[0] + c.by * u[1] + c.zy * u[2], c.ax * v[0] + c.bx * v[1], c.ay * v[0] + c.by * v[1] + c.zy * v[2], this.sx(o[0], o[1]), this.sy(o[0], o[1], o[2]));
    draw(g);
    g.restore();
  }
  /** Clip to a shape drawn on a plane of the world, then draw (in stage units) inside it. */
  clipPlane(o: V3, u: V3, v: V3, path: (g: Ctx) => void, draw: () => void) {
    const g = this.g;
    g.save();
    this.plane(o, u, v, (g) => {
      g.beginPath();
      path(g);
    });
    g.clip();
    draw();
    g.restore();
  }
  /** The floor at height z: canvas x, y are world x, y. */
  ground(z: number, draw: (g: Ctx) => void) {
    this.plane([0, 0, z], XP, YP, draw);
  }

  /**
   * Where the key light throws a point of the plane (o, u, v) onto a receiver: the floor at
   * height `at` ('z'), or the wall planes x = at / y = at. Inside `draw`, canvas units are
   * the caster's own plane units, so the caster's outline is drawn exactly as on `plane`.
   */
  cast(o: V3, u: V3, v: V3, onto: 'x' | 'y' | 'z', at: number, draw: (g: Ctx) => void) {
    const k = this.m.key;
    const i = onto === 'x' ? 0 : onto === 'y' ? 1 : 2;
    if (Math.abs(k[i]) < 1e-4) return;
    const f = (p: V3, point: boolean): V3 => {
      const s = (p[i] - (point ? at : 0)) / k[i];
      return [p[0] - k[0] * s, p[1] - k[1] * s, p[2] - k[2] * s];
    };
    this.plane(f(o, true), f(u, false), f(v, false), draw);
  }

  /** An upright cylinder, shaded round. */
  cyl(x: number, y: number, z0: number, z1: number, r: number, alb: RGB, vis = 1, extra?: RGB, top: RGB | null = alb) {
    const g = this.g;
    const cx = this.sx(x, y);
    const yb = this.sy(x, y, z0);
    const yt = this.sy(x, y, z1);
    const rx = r * this.cam.zoom;
    const ry = rx * this.cam.eye[2];
    const e = this.cam.eye;
    // normals round the visible half, from screen-left to screen-right
    const el = Math.hypot(e[0], e[1]);
    const fx = e[0] / el;
    const fy = e[1] / el;
    const gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0);
    for (const a of [-90, -55, -20, 20, 55, 90]) {
      const s = Math.sin((a * Math.PI) / 180);
      const co = Math.cos((a * Math.PI) / 180);
      // right on screen is world (+x, -y)
      const n: V3 = [fx * co + fy * s, fy * co - fx * s, 0];
      gr.addColorStop((1 + s) / 2, this.col(alb, n, vis, extra));
    }
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(cx - rx, yt);
    g.lineTo(cx - rx, yb);
    g.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
    g.lineTo(cx + rx, yt);
    g.closePath();
    g.fill();
    if (top) {
      g.fillStyle = this.col(top, UP, vis, extra);
      g.beginPath();
      g.ellipse(cx, yt, rx, ry, 0, 0, TAU);
      g.fill();
    }
  }

  /** A ball, lit from the key's side. `r` in metres. */
  ball(x: number, y: number, z: number, r: number, alb: RGB, vis = 1, extra?: RGB) {
    const g = this.g;
    const cx = this.sx(x, y);
    const cy = this.sy(x, y, z);
    const R = r * this.cam.zoom;
    const lit = this.shade(alb, this.m.key, vis, extra);
    const mid = this.shade(alb, this.cam.eye, vis * 0.5, extra);
    const dark = this.shade(alb, [-this.m.key[0], -this.m.key[1], -0.2], 0, extra);
    const gr = g.createRadialGradient(cx + this.lx * R * 0.45, cy + this.ly * R * 0.45, R * 0.05, cx, cy, R);
    gr.addColorStop(0, css(lit));
    gr.addColorStop(0.55, css(mid));
    gr.addColorStop(1, css(dark));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.fill();
  }
}

/** A path for a window with a round head, in plane units: a across, b up. */
export function archPath(g: Ctx, a0: number, b0: number, a1: number, b1: number) {
  const r = (a1 - a0) / 2;
  g.moveTo(a0, b0);
  g.lineTo(a1, b0);
  g.lineTo(a1, b1 - r);
  g.arc(a0 + r, b1 - r, r, 0, Math.PI, false);
  g.closePath();
}
