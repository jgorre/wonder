/**
 * bank: the produced look. The film is a banknote come alive: fine, luminous line-work engraved
 * in greens on dark paper, the way a note's rosettes and borders are cut. Two kinds of thing are
 * drawn, and they never share a colour:
 *
 *   cash      the only money that was ever printed. Warm green-gold, engraved, solid.
 *   promises  a balance, a number in an account. Cool mint light, hair-thin, weightless.
 *
 * Everything is painted on a canvas as a function of one clock that never stops (a shot's motion
 * runs on while the viewer waits on the arrow), and the air behind it (the watermark, the dust)
 * runs on the film's clock, so it is unbroken from one shot into the next.
 */
import '@fontsource-variable/newsreader/wght-italic.css';
import '../../src/engine/house';
import './look.css';
import type { Frame } from '../../src/engine/canvas';
import { clamp, ease, lerp, rgba, rr, seg, TAU, type Ctx } from '../../src/engine/draw';
import type { Scene, SceneContext, ShotContent } from '../../src/engine/types';
import { splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

export { clamp, ease, lerp, rgba, rr, seg, TAU, type Ctx, type Frame };

// ---------------------------------------------------------------- the palette

/** The paper: almost black, with green in it. */
export const BG = '#030a07';
export const DEEP = '#07170f';
export const MOSS = '#0e3524';
export const EMER = '#1c9a68';
export const JADE = '#3fdc9c';
/** Promises and numbers: cool light. */
export const MINT = '#9dfad0';
export const PALE = '#e9fff4';
/** Cash: warm green-gold. */
export const CASH = '#f3e7a0';
export const CASH_DEEP = '#b7a04a';

export const SERIF = '"Newsreader Variable", "Iowan Old Style", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

/** Made-up example amounts, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;

// (text painted on a canvas does not ask for its font the way a page does: ask once, here)
let fontEpoch = 0;
if (typeof document !== 'undefined' && document.fonts) {
  const faces = [`460 40px ${SERIF}`, `italic 460 40px ${SERIF}`, `600 20px ${SANS}`];
  void Promise.all(faces.map((f) => document.fonts.load(f))).then(() => fontEpoch++);
}

// ---------------------------------------------------------------- the clock

const clips = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;

export interface Pace {
  /** The moment the last sentence has been said. */
  total: number;
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  at(k: number, f?: number): number;
}

/** The shot's sentences, timed to the narrator's clips: one after another, with a breath between. */
function pace(ctx: SceneContext): Pace {
  const from: number[] = [];
  const to: number[] = [];
  let t = 0.5;
  splitSentences(ctx.shot.words).forEach((s, k) => {
    const seconds = clips[ctx.shot.id]?.[k]?.seconds ?? 0.4 + s.split(/\s+/).length / 2.6;
    ctx.cue(k, t);
    from.push(t);
    to.push(t + seconds);
    t += seconds + 0.45;
  });
  return {
    total: to[to.length - 1],
    at: (k, f = 0) => {
      if (k >= from.length) throw new Error(`${ctx.shot.id} has no sentence ${k + 1}`);
      return lerp(from[k], to[k], f);
    },
  };
}

/** Backing-store pixels per stage unit, this frame: how sharp a cached sprite has to be. */
let K = 1;
/** The film's clock, this frame: what the air moves on. */
let AIR = 0;
export const air = () => AIR;

export type Draw = (c: Ctx, t: number, P: Pace, f: Frame) => void;
export interface Air {
  /** Where the great watermark sits behind the picture, and how large. */
  seal?: [x: number, y: number, r: number];
}

/**
 * A shot. `draw` paints the picture at time t, between the paper behind it and the bloom, the
 * vignette and the grain in front. t follows the shot's timeline to the end of its motion, then
 * runs on in real time for as long as the viewer waits.
 */
export const shot = (draw: Draw, o: Air = {}): Scene => shotWith(() => draw, o);
/** The same, for a shot that sets something up first (a touch moment). */
export function shotWith(make: (ctx: SceneContext) => Draw, o: Air = {}): Scene {
  return (ctx) => {
    ctx.look('house');
    const P = pace(ctx);
    const draw = make(ctx);
    const seconds = P.total + 1;
    let held = -1;
    const clock = (f: Frame) => {
      if (f.t < seconds - 0.001) {
        held = -1;
        return f.t;
      }
      if (!f.live) return seconds;
      if (held < 0 || held > f.life) held = f.life;
      return seconds + f.life - held;
    };
    ctx.ownLoop();
    ctx.paint(
      (c, f) => {
        K = f.k;
        AIR = f.film;
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        paper(c, o);
        draw(c, clock(f), P, f);
        finish(c);
        c.restore();
      },
      { seconds, ambient: true },
    );
  };
}

/** The parts of the shot's Label line. */
export const labels = (s: ShotContent): string[] => (s.label ? s.label.split(' · ') : []);

// ---------------------------------------------------------------- motion

/** 0 → 1 from a, over d seconds, eased. */
export const rise = (t: number, a: number, d = 0.7) => seg(t, a, a + d, ease.io);
/** Where t is in a cycle, 0..1. */
export const cyc = (t: number, period: number, off = 0) => (((t / period + off) % 1) + 1) % 1;
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
/**
 * Things that set off one after another, for ever: number k leaves at t0 + k * every and takes
 * `lasts` seconds. It starts from nothing and has no end, so it has no restart to see.
 */
export function stream(t: number, t0: number, every: number, lasts: number, each: (u: number, k: number) => void) {
  if (t < t0) return;
  for (let k = Math.max(0, Math.ceil((t - t0 - lasts) / every)); k <= Math.floor((t - t0) / every); k++) each(clamp((t - t0 - k * every) / lasts), k);
}
/** A fixed scatter: the same number for the same n, every time. */
export const noise = (n: number) => {
  let h = Math.imul(Math.round(n) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Draw at an opacity; nothing at all when it is invisible. */
export function fade(c: Ctx, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  draw();
  c.restore();
}
/** Draw moved, turned and scaled about a point. */
export function about(c: Ctx, x: number, y: number, o: { dx?: number; dy?: number; turn?: number; s?: number }, draw: () => void) {
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate(o.turn ?? 0);
  c.scale(Math.max(o.s ?? 1, 0.0001), Math.max(o.s ?? 1, 0.0001));
  c.translate(-x, -y);
  draw();
  c.restore();
}

// ---------------------------------------------------------------- sprites

const store = new Map<string, HTMLCanvasElement>();
/** Something drawn once and kept: `w` by `h` stage units, at `q` pixels to the unit. */
function sprite(key: string, w: number, h: number, q: number, draw: (g: Ctx) => void): HTMLCanvasElement {
  const id = `${key}@${q}`;
  let cv = store.get(id);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * q));
    cv.height = Math.max(1, Math.ceil(h * q));
    const g = cv.getContext('2d')!;
    g.scale(q, q);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw(g);
    store.set(id, cv);
    if (store.size > 140) store.delete(store.keys().next().value!);
  }
  return cv;
}
/** How sharp a sprite must be to be drawn `scale` times its own size: a step of two, so few are ever made. */
const sharp = (scale: number) => Math.min(8, 2 ** Math.ceil(Math.log2(Math.max(0.5, scale * K))));

/** A whole number as it is written in an account: 2,000. (Plain arithmetic: the browser's own formatter stalls a frame the first time it is asked.) */
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

/** A soft round light, added to what is there. `ry` makes it an ellipse. */
export function glow(c: Ctx, x: number, y: number, r: number, col: string, a = 1, ry = r) {
  if (a <= 0.003 || r <= 0.3) return;
  const s = sprite(`glow-${col}`, 128, 128, 1, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 16; i++) grad.addColorStop(i / 16, rgba(col, (1 - i / 16) ** 2.4));
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.drawImage(s, x - r, y - ry, r * 2, ry * 2);
  c.restore();
}
/** The opposite: a soft pool of the paper's own dark, so what is drawn on it stands clear. */
export function pool(c: Ctx, x: number, y: number, r: number, a = 1, ry = r) {
  if (a <= 0.003) return;
  const s = sprite('pool', 128, 128, 1, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++) grad.addColorStop(i / 12, rgba(BG, Math.min(1, 1.5 * (1 - (i / 12) ** 2) ** 2)));
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  c.save();
  c.globalAlpha *= clamp(a);
  c.drawImage(s, x - r, y - ry, r * 2, ry * 2);
  c.restore();
}

// ---------------------------------------------------------------- the engraving

/** One woven band of a rosette: k strands, each a circle that swells and narrows n times. */
export interface Ring {
  /** Its middle radius and how far the strands swing either side of it, as shares of the rosette's radius. */
  r: number;
  a: number;
  n: number;
  k: number;
  /** A second, finer swing laid over the first. */
  a2?: number;
  m?: number;
}
function ringPath(g: Ctx, cx: number, cy: number, R: number, ring: Ring, phase = 0) {
  const N = Math.max(150, ring.n * 16);
  for (let s = 0; s < ring.k; s++) {
    const ph = phase + (s * TAU) / ring.k;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * TAU;
      const rad = R * (ring.r + ring.a * Math.cos(ring.n * th + ph) + (ring.a2 ?? 0) * Math.cos((ring.m ?? 0) * th - 2 * ph));
      const x = cx + rad * Math.cos(th);
      const y = cy + rad * Math.sin(th);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
  }
}
/** A woven band, drawn afresh: for one that is changing shape (a weave going slack). */
export function braid(c: Ctx, cx: number, cy: number, R: number, ring: Ring, o: { phase?: number; col?: string; a?: number; lw?: number } = {}) {
  if ((o.a ?? 1) <= 0.004) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba(o.col ?? MINT, clamp(o.a ?? 1));
  c.lineWidth = o.lw ?? 1;
  c.beginPath();
  ringPath(c, cx, cy, R, ring, o.phase ?? 0);
  c.stroke();
  c.restore();
}

/** The rosettes the film is cut with. */
const SEALS = {
  /** The great watermark behind every shot. */
  water: [
    { r: 0.86, a: 0.12, n: 18, k: 12, a2: 0.02, m: 54 },
    { r: 0.6, a: 0.13, n: 12, k: 12 },
    { r: 0.36, a: 0.1, n: 9, k: 9 },
    { r: 0.17, a: 0.08, n: 6, k: 8 },
    { r: 0.075, a: 0.035, n: 4, k: 5 },
  ],
  /** A small medal: behind a number, round a question. */
  coin: [
    { r: 0.8, a: 0.17, n: 10, k: 8 },
    { r: 0.42, a: 0.17, n: 7, k: 7 },
  ],
  /** A thin wreath, open in the middle. */
  wreath: [{ r: 0.84, a: 0.12, n: 12, k: 5 }],
  /** A tight boss. */
  boss: [
    { r: 0.66, a: 0.3, n: 8, k: 8 },
    { r: 0.3, a: 0.2, n: 5, k: 5 },
  ],
} satisfies Record<string, Ring[]>;

/** A rosette, cut once and kept. `turn` spins it; two laid over each other, turning apart, shimmer. */
export function seal(c: Ctx, x: number, y: number, R: number, kind: keyof typeof SEALS, o: { turn?: number; a?: number; col?: string; melt?: boolean } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004 || R <= 0.5) return;
  const col = o.col ?? MINT;
  const q = o.melt ? 4 : sharp(R / 128);
  const s = sprite(`seal-${kind}-${col}-${!!o.melt}`, 264, 264, q, (g) => {
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(col, 0.5);
    g.lineWidth = o.melt ? 0.2 : Math.max(0.42, 1 / q);
    for (const ring of SEALS[kind]) {
      g.beginPath();
      ringPath(g, 132, 132, 128, ring);
      g.stroke();
    }
    if (!o.melt) return;
    // (a watermark has no edge: it thins away into the paper)
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createRadialGradient(132, 132, 20, 132, 132, 130);
    mask.addColorStop(0, 'rgba(0,0,0,0.75)');
    mask.addColorStop(0.45, 'rgba(0,0,0,1)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(0, 0, 264, 264);
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.rotate(o.turn ?? 0);
  const d = (R * 264) / 128;
  c.drawImage(s, -d / 2, -d / 2, d, d);
  c.restore();
}

// ---------------------------------------------------------------- the paper, and what lies over the picture

/** The dark paper every shot is drawn on: its fine ruled lines, its great watermark turning, its dust. */
function paper(c: Ctx, o: Air) {
  c.fillStyle = BG;
  c.fillRect(0, 0, 1600, 900);
  const [sx, sy, sr] = o.seal ?? [800, 320, 520];
  glow(c, sx, sy, sr * 1.7, MOSS, 0.5, sr * 1.1);
  const ruled = sprite('ruled', 1600, 900, 1, (g) => {
    g.strokeStyle = rgba(EMER, 0.07);
    g.lineWidth = 1;
    g.beginPath();
    for (let y = -4; y < 910; y += 7)
      for (let x = 0; x <= 1600; x += 10) {
        const yy = y + 3.4 * Math.sin(x * 0.011 + y * 0.021) + 1.8 * Math.sin(x * 0.029 - y * 0.05);
        if (x) g.lineTo(x, yy);
        else g.moveTo(x, yy);
      }
    g.stroke();
    // (the lines are strongest in the middle of the sheet and die away towards its edges)
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createRadialGradient(800, 400, 100, 800, 400, 1000);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(1, 'rgba(0,0,0,0.15)');
    g.fillStyle = mask;
    g.fillRect(0, 0, 1600, 900);
  });
  c.drawImage(ruled, 0, 0, 1600, 900);
  // the watermark: two cuts of one rosette, turning apart, so its weave never sits still
  seal(c, sx, sy, sr, 'water', { turn: AIR * 0.012, a: 0.34, col: JADE, melt: true });
  seal(c, sx, sy, sr * 1.03, 'water', { turn: -AIR * 0.009 + 0.3, a: 0.24, col: JADE, melt: true });
}

/** Dust in the air: slow, a few of them near and soft. Drawn over the picture, under the bloom. */
function dust(c: Ctx) {
  for (let i = 0; i < 44; i++) {
    const near = noise(i * 7 + 1);
    const x = noise(i * 7 + 2) * 1700 - 50 + Math.sin(AIR * (0.08 + near * 0.1) + i) * 26;
    const y = 900 - ((noise(i * 7 + 3) * 960 + AIR * (5 + near * 13)) % 960) + 30;
    const tw = 0.55 + 0.45 * Math.sin(AIR * (0.5 + noise(i * 7 + 4)) + i * 2.3);
    if (near > 0.82) glow(c, x, y, 11 + near * 12, JADE, 0.055 * tw);
    else glow(c, x, y, 2.2 + near * 3.4, MINT, (0.16 + near * 0.3) * tw);
  }
}

let small: HTMLCanvasElement | undefined;
let tiny: HTMLCanvasElement | undefined;
/** Bright things spill a little light, the way ink sits proud of a note and catches it. */
function bloom(c: Ctx) {
  const cv = c.canvas;
  small ??= document.createElement('canvas');
  tiny ??= document.createElement('canvas');
  const [w4, h4] = [Math.max(1, cv.width >> 2), Math.max(1, cv.height >> 2)];
  const [w16, h16] = [Math.max(1, cv.width >> 4), Math.max(1, cv.height >> 4)];
  if (small.width !== w4 || small.height !== h4) [small.width, small.height] = [w4, h4];
  if (tiny.width !== w16 || tiny.height !== h16) [tiny.width, tiny.height] = [w16, h16];
  const a = small.getContext('2d')!;
  a.globalCompositeOperation = 'copy';
  a.drawImage(cv, 0, 0, w4, h4);
  // (only what is bright spills: the copy is multiplied by itself, which leaves the dark paper dark)
  a.globalCompositeOperation = 'multiply';
  a.drawImage(small, 0, 0);
  const b = tiny.getContext('2d')!;
  b.globalCompositeOperation = 'copy';
  b.filter = 'blur(1.5px)';
  b.drawImage(small, 0, 0, w16, h16);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'lighter';
  // (plain smoothing: the finer kind costs the graphics card a frame when two shots dissolve)
  c.imageSmoothingQuality = 'low';
  c.globalAlpha = 0.7;
  c.drawImage(tiny, 0, 0, cv.width, cv.height);
  c.globalAlpha = 0.3;
  c.drawImage(small, 0, 0, cv.width, cv.height);
  c.restore();
}

const grains = new WeakMap<Ctx, CanvasPattern>();
function finish(c: Ctx) {
  dust(c);
  bloom(c);
  // the dark gathers at the edges of the sheet
  const edge = sprite('edge', 320, 180, 1, (g) => {
    const grad = g.createRadialGradient(160, 84, 40, 160, 84, 196);
    grad.addColorStop(0, 'rgba(1,4,3,0)');
    grad.addColorStop(0.62, 'rgba(1,4,3,0.05)');
    grad.addColorStop(1, 'rgba(1,4,3,0.72)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 320, 180);
  });
  c.drawImage(edge, 0, 0, 1600, 900);
  // the tooth of the paper
  let grain = grains.get(c);
  if (!grain) {
    const tile = sprite('grain', 192, 192, 1, (g) => {
      const img = g.createImageData(192, 192);
      for (let i = 0; i < 192 * 192; i++) {
        const v = noise(i * 3 + 11);
        img.data[i * 4] = 190;
        img.data[i * 4 + 1] = 255;
        img.data[i * 4 + 2] = 220;
        img.data[i * 4 + 3] = v > 0.6 ? (v - 0.6) * 2.5 * 15 : 0;
      }
      g.putImageData(img, 0, 0);
    });
    grain = c.createPattern(tile, 'repeat')!;
    grains.set(c, grain);
  }
  const step = Math.floor(AIR * 14);
  const [ox, oy] = [Math.floor(noise(step) * 192), Math.floor(noise(step + 77) * 192)];
  c.save();
  c.setTransform(1, 0, 0, 1, -ox, -oy);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = grain;
  c.fillRect(ox, oy, c.canvas.width, c.canvas.height);
  c.restore();
}

// ---------------------------------------------------------------- words in the picture

export interface Type {
  a?: number;
  col?: string;
  align?: CanvasTextAlign;
  weight?: number;
  /** Names of things are set in italic, the way a note is lettered. */
  italic?: boolean;
  /** A label inside an app: small capitals, spaced. */
  caps?: boolean;
}
export function txt(c: Ctx, str: string, x: number, y: number, size = 24, o: Type = {}) {
  if ((o.a ?? 1) <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(o.a ?? 1);
  c.font = o.caps ? `${o.weight ?? 600} ${size}px ${SANS}` : `${o.italic ? 'italic ' : ''}${o.weight ?? 460} ${size}px ${SERIF}`;
  if (o.caps) c.letterSpacing = `${size * 0.2}px`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.col ?? PALE;
  c.fillText(o.caps ? str.toUpperCase() : str, x + (o.caps && (o.align ?? 'center') === 'center' ? size * 0.1 : 0), y);
  c.restore();
}
/** A question, hanging in the air inside its own small rosette. */
export function ask(c: Ctx, x: number, y: number, size: number, t: number, a = 1, o: { halo?: number; col?: string } = {}) {
  if (a <= 0.004) return;
  const dy = Math.sin(t * 1.3 + x * 0.01) * size * 0.05;
  fade(c, a, () => {
    const halo = o.halo ?? 1;
    seal(c, x, y + dy, size * 0.92, 'wreath', { turn: t * 0.09 + x, a: 0.5 * halo, col: o.col ?? JADE });
    seal(c, x, y + dy, size * 0.92, 'wreath', { turn: -t * 0.06, a: 0.32 * halo, col: o.col ?? JADE });
    glow(c, x, y + dy, size * 0.9, o.col ?? EMER, 0.3);
    txt(c, '?', x + size * 0.02, y + dy + size * 0.04, size, { italic: true, weight: 520, col: PALE });
  });
}

// ---------------------------------------------------------------- lines of light

export type Quad = [x0: number, y0: number, qx: number, qy: number, x1: number, y1: number];
/** A point u of the way along a curve. */
export const along = ([x0, y0, qx, qy, x1, y1]: Quad, u: number): [number, number] => [
  (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * qx + u * u * x1,
  (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * qy + u * u * y1,
];
/**
 * A thread of light along a curve. `p` is how much of it has been drawn (its tip burns while it
 * grows); beads of light travel along it, the way it points, for as long as it is there.
 */
export function thread(c: Ctx, q: Quad, t: number, o: { p?: number; a?: number; col?: string; lw?: number; beads?: number; every?: number } = {}) {
  const p = clamp(o.p ?? 1);
  const a = o.a ?? 1;
  if (p <= 0.002 || a <= 0.004) return;
  const col = o.col ?? MINT;
  const [x0, y0, qx, qy] = q;
  const [ex, ey] = along(q, p);
  const trace = () => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(lerp(x0, qx, p), lerp(y0, qy, p), ex, ey);
  };
  c.save();
  c.globalCompositeOperation = 'lighter';
  trace();
  c.strokeStyle = rgba(col, 0.1 * a);
  c.lineWidth = (o.lw ?? 1.5) * 5;
  c.stroke();
  trace();
  c.strokeStyle = rgba(col, 0.8 * a);
  c.lineWidth = o.lw ?? 1.5;
  c.stroke();
  c.restore();
  if (p < 0.995) glow(c, ex, ey, 16, col, a);
  const n = o.beads ?? 3;
  for (let i = 0; i < n; i++) {
    const u = cyc(t, o.every ?? 2.6, i / n);
    if (u > p) continue;
    const [bx, by] = along(q, u);
    glow(c, bx, by, 9, PALE, a * env(u, 0.12));
  }
}

// ---------------------------------------------------------------- cash

/** A banknote: border, ruled ground, a medal in the middle. The only solid thing in the film. */
export function note(c: Ctx, x: number, y: number, w = 60, o: { a?: number; turn?: number; flip?: number; skew?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const s = sprite('note', 164, 84, sharp(w / 160), (g) => {
    g.translate(2, 2);
    const [W, H] = [160, 80];
    const body = g.createLinearGradient(0, 0, W, H);
    body.addColorStop(0, '#173a26');
    body.addColorStop(1, '#0a2115');
    rr(g, 0, 0, W, H, 5);
    g.fillStyle = body;
    g.fill();
    // the ruled ground
    g.save();
    rr(g, 6, 6, W - 12, H - 12, 3);
    g.clip();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(CASH, 0.3);
    g.lineWidth = 0.55;
    g.beginPath();
    for (let yy = 9; yy < H - 6; yy += 4.2)
      for (let xx = 6; xx <= W - 6; xx += 3) {
        const v = yy + 1.5 * Math.sin(xx * 0.13 + yy * 0.6);
        if (xx === 6) g.moveTo(xx, v);
        else g.lineTo(xx, v);
      }
    g.stroke();
    g.restore();
    // the medal
    g.beginPath();
    g.arc(W / 2, H / 2, 28, 0, TAU);
    g.fillStyle = '#0c2618';
    g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(CASH, 0.62);
    g.lineWidth = 0.55;
    g.beginPath();
    ringPath(g, W / 2, H / 2, 28, { r: 0.72, a: 0.2, n: 8, k: 7 });
    ringPath(g, W / 2, H / 2, 28, { r: 0.3, a: 0.2, n: 5, k: 5 });
    for (const [cx, cy] of [[20, 19], [W - 20, 19], [20, H - 19], [W - 20, H - 19]]) ringPath(g, cx, cy, 8.5, { r: 0.66, a: 0.3, n: 5, k: 4 });
    g.stroke();
    g.restore();
    g.strokeStyle = rgba(CASH, 0.9);
    g.lineWidth = 0.9;
    g.beginPath();
    g.arc(W / 2, H / 2, 28, 0, TAU);
    g.stroke();
    // the border, cut twice
    g.strokeStyle = rgba(CASH, 0.95);
    g.lineWidth = 1.5;
    rr(g, 0.75, 0.75, W - 1.5, H - 1.5, 5);
    g.stroke();
    g.strokeStyle = rgba(CASH, 0.5);
    g.lineWidth = 0.6;
    rr(g, 6, 6, W - 12, H - 12, 3);
    g.stroke();
  });
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.rotate(o.turn ?? 0);
  c.transform(1, 0, o.skew ?? 0, o.flip ?? 1, 0, 0);
  c.drawImage(s, (-w * 82) / 160, (-w * 42) / 160, (w * 164) / 160, (w * 84) / 160);
  c.restore();
}

/** How a note lies on a pile, seen from a little above and to one side. */
export const LIE = { skew: -0.34, flip: 0.46 };
/**
 * A bundle of notes, n of them thick, banded. (x, y) is the middle of its top face; it stands
 * down from there. As n falls to nothing the bundle is used up.
 */
export function bundle(c: Ctx, x: number, y: number, w: number, n: number, o: { a?: number } = {}) {
  const a = (o.a ?? 1) * clamp(n * 1.5);
  if (a <= 0.004) return;
  const H = n * w * 0.014;
  const hw = w / 2;
  const hh = (w / 4) * LIE.flip;
  const sx = (w / 4) * LIE.skew;
  // corners of the top face
  const [blx, brx, trx] = [x - hw + sx, x + hw + sx, x + hw - sx];
  const [by, ty] = [y + hh, y - hh];
  fade(c, a, () => {
    const quad = (pts: number[][], fill: string) => {
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    // the front and the side: the edges of the notes, one fine line each
    quad([[blx, by], [brx, by], [brx, by + H], [blx, by + H]], '#0f2b1c');
    quad([[brx, by], [trx, ty], [trx, ty + H], [brx, by + H]], '#081a11');
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 1; i <= Math.floor(n); i++) {
      const d = (i / Math.max(1, n)) * H;
      c.moveTo(blx, by + d);
      c.lineTo(brx, by + d);
      c.lineTo(trx, ty + d);
    }
    c.strokeStyle = rgba(CASH, 0.2);
    c.stroke();
    c.restore();
    note(c, x, y, w, LIE);
    // the band round its middle
    const bw = w * 0.06;
    quad([[x - bw - sx, ty], [x + bw - sx, ty], [x + bw + sx, by], [x - bw + sx, by]], '#e4dcae');
    quad([[x - bw + sx, by], [x + bw + sx, by], [x + bw + sx, by + H], [x - bw + sx, by + H]], '#a3965a');
  });
}

// ---------------------------------------------------------------- a promise

/** The flourish a promise is signed with: where the pen is, u of the way through it. */
const pen = (u: number): [number, number] => [lerp(-96, 92, u) + 15 * u * Math.sin(u * TAU * 1.5 + 0.4), 33 + 6 * Math.sin(u * TAU * 1.25 + 1.2) - 13 * u * u * Math.sin(u * TAU * 1.5 + 2)];
function slip(g: Ctx, sign: number, words: number) {
  rr(g, -150, -62, 300, 124, 12);
  g.fillStyle = rgba(MINT, 0.04);
  g.fill();
  g.strokeStyle = rgba(MINT, 0.78);
  g.lineWidth = 1.3;
  g.stroke();
  g.save();
  g.setLineDash([0.1, 6]);
  g.strokeStyle = rgba(MINT, 0.5);
  g.lineWidth = 1.5;
  rr(g, -140, -52, 280, 104, 7);
  g.stroke();
  g.restore();
  if (words > 0.004) txt(g, 'a promise', 0, -9, 43, { italic: true, a: words });
  if (sign > 0.004) {
    g.strokeStyle = rgba(MINT, 0.9);
    g.lineWidth = 1.5;
    g.beginPath();
    const N = Math.ceil(70 * clamp(sign));
    for (let i = 0; i <= N; i++) {
      const [px, py] = pen(i / 70);
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.stroke();
  }
}
/**
 * A promise: nothing but a hair-thin slip of light with two words on it, signed. `sign` draws
 * the flourish (0 → 1); `s` scales it. Small or many, it is drawn from a kept copy.
 */
export function promise(c: Ctx, x: number, y: number, o: { a?: number; s?: number; sign?: number; kept?: boolean; words?: number; lie?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const s = o.s ?? 1;
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.scale(s, s * (o.lie ?? 1));
  if (o.kept) {
    const plain = (o.words ?? 1) < 0.5;
    const cv = sprite(`slip-${plain}-${fontEpoch}`, 308, 132, sharp(s), (g) => {
      g.translate(154, 66);
      slip(g, 1, plain ? 0 : 1);
    });
    c.drawImage(cv, -154, -66, 308, 132);
  } else slip(c, o.sign ?? 1, o.words ?? 1);
  c.restore();
}

// ---------------------------------------------------------------- the phone, the bank, you

/** The viewer's phone: dark glass, lit by the number in the app. */
export function phone(c: Ctx, cx: number, cy: number, h: number, t: number, o: { amount?: number; a?: number; lit?: number; halo?: number; ink?: number } = {}) {
  fade(c, o.a ?? 1, () => {
    const w = h * 0.5;
    const [x, y, r] = [cx - w / 2, cy - h / 2, h * 0.074];
    const lit = o.lit ?? 1;
    const ny = cy - h * 0.045;
    glow(c, cx, cy, h * 1.05, EMER, 0.2 * lit);
    const body = c.createLinearGradient(x, y, x + w, y + h);
    body.addColorStop(0, '#11281c');
    body.addColorStop(0.5, '#07140d');
    body.addColorStop(1, '#040c08');
    rr(c, x, y, w, h, r);
    c.fillStyle = body;
    c.fill();
    // the screen
    const m = h * 0.024;
    c.save();
    rr(c, x + m, y + m, w - 2 * m, h - 2 * m, r - m);
    c.clip();
    c.fillStyle = '#04100a';
    c.fillRect(x, y, w, h);
    glow(c, cx, ny, h * 0.5, EMER, 0.5 * lit);
    seal(c, cx, ny, w * 0.6, 'coin', { turn: t * 0.07, a: 0.34 * lit, col: JADE });
    seal(c, cx, ny, w * 0.6, 'coin', { turn: -t * 0.05 + 1, a: 0.24 * lit, col: JADE });
    glow(c, cx, ny, h * 0.2, MINT, (0.25 + 0.5 * (o.halo ?? 0)) * lit, h * 0.09);
    txt(c, 'your account', cx, cy - h * 0.2, Math.max(11, h * 0.034), { caps: true, col: JADE, a: 0.95 });
    txt(c, num(o.amount ?? BALANCE), cx, ny, h * 0.15, { weight: 500, a: o.ink ?? 1 });
    // what came before: a few quiet lines
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = Math.max(1, h * 0.004);
    for (let i = 0; i < 3; i++) {
      const ly = cy + h * (0.16 + i * 0.085);
      c.strokeStyle = rgba(JADE, 0.34 - i * 0.07);
      c.beginPath();
      c.moveTo(cx - w * 0.3, ly);
      c.lineTo(cx + w * (i === 1 ? 0.06 : 0.2), ly);
      c.moveTo(cx + w * 0.26, ly);
      c.lineTo(cx + w * 0.32, ly);
      c.stroke();
    }
    c.restore();
    // a slant of light across the glass
    const sheen = c.createLinearGradient(x, y, x + w, y + h * 0.7);
    sheen.addColorStop(0.18, 'rgba(233,255,244,0)');
    sheen.addColorStop(0.3, 'rgba(233,255,244,0.07)');
    sheen.addColorStop(0.42, 'rgba(233,255,244,0)');
    c.fillStyle = sheen;
    c.fillRect(x, y, w, h);
    c.restore();
    rr(c, cx - w * 0.1, y + h * 0.045, w * 0.2, h * 0.012, h * 0.006);
    c.fillStyle = rgba(JADE, 0.4);
    c.fill();
    const rim = c.createLinearGradient(x, y, x + w, y + h);
    rim.addColorStop(0, rgba(PALE, 0.95));
    rim.addColorStop(0.4, rgba(JADE, 0.75));
    rim.addColorStop(1, rgba(EMER, 0.45));
    rr(c, x, y, w, h, r);
    c.strokeStyle = rim;
    c.lineWidth = Math.max(1.6, h * 0.005);
    c.stroke();
    rr(c, x + m, y + m, w - 2 * m, h - 2 * m, r - m);
    c.strokeStyle = rgba(JADE, 0.22);
    c.lineWidth = 1;
    c.stroke();
  });
}

/** A bank: steps, a row of fluted columns with a lit hall behind them, a pediment. `base` is the ground. */
export function bank(c: Ctx, cx: number, base: number, w: number, t: number, o: { a?: number; name?: string } = {}) {
  fade(c, o.a ?? 1, () => {
    const h = w * 0.66;
    const L = cx - w / 2;
    const step = h * 0.05;
    const top = base - h * 0.68;
    const foot = base - step * 3;
    const [inL, inW] = [cx - w * 0.42, w * 0.84];
    glow(c, cx, base - h * 0.3, w * 0.95, EMER, 0.2);
    // the lit hall
    const hall = c.createLinearGradient(0, top, 0, foot);
    hall.addColorStop(0, '#05120c');
    hall.addColorStop(0.5, '#0d4530');
    hall.addColorStop(1, '#35c98d');
    c.fillStyle = hall;
    c.fillRect(inL, top, inW, foot - top);
    c.save();
    c.beginPath();
    c.rect(inL, top, inW, foot - top);
    c.clip();
    glow(c, cx, foot, w * 0.36, PALE, 0.5 + 0.06 * Math.sin(t * 0.8), h * 0.34);
    c.restore();
    // the columns, fluted, lit from within
    const n = 6;
    const cw = w * 0.066;
    const cap = h * 0.035;
    for (let i = 0; i < n; i++) {
      const x = inL + cw * 0.8 + (i * (inW - cw * 1.6)) / (n - 1);
      const shaft = c.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0);
      shaft.addColorStop(0, '#0a2217');
      shaft.addColorStop(0.5, '#123625');
      shaft.addColorStop(1, '#06130d');
      c.fillStyle = shaft;
      c.fillRect(x - cw / 2, top + cap, cw, foot - top - cap * 2);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineWidth = Math.max(0.8, w * 0.0022);
      for (let k = 0; k <= 4; k++) {
        c.strokeStyle = rgba(MINT, [0.6, 0.2, 0.3, 0.2, 0.5][k]);
        c.beginPath();
        c.moveTo(x - cw / 2 + (cw * k) / 4, top + cap);
        c.lineTo(x - cw / 2 + (cw * k) / 4, foot - cap);
        c.stroke();
      }
      c.restore();
      for (const y of [top, foot - cap]) {
        c.fillStyle = '#0d2a1c';
        c.fillRect(x - cw * 0.72, y, cw * 1.44, cap);
        c.strokeStyle = rgba(JADE, 0.7);
        c.lineWidth = 1;
        c.strokeRect(x - cw * 0.72, y, cw * 1.44, cap);
      }
    }
    // the beam the columns carry
    const beam = h * 0.085;
    c.fillStyle = '#0a2116';
    c.fillRect(L + w * 0.03, top - beam, w * 0.94, beam);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(JADE, 0.55);
    c.lineWidth = 1;
    c.beginPath();
    for (let x = L + w * 0.05; x < L + w * 0.95; x += w * 0.022) {
      c.moveTo(x, top - beam * 0.38);
      c.lineTo(x, top - beam * 0.08);
    }
    c.stroke();
    c.restore();
    c.strokeStyle = rgba(MINT, 0.85);
    c.lineWidth = 1.4;
    c.strokeRect(L + w * 0.03, top - beam, w * 0.94, beam);
    // the pediment, with the bank's own rosette in it
    const [py, apex] = [top - beam, base - h];
    const tri = (inset: number) => {
      c.beginPath();
      c.moveTo(L + inset * 2.6, py - inset * 0.5);
      c.lineTo(cx, apex + inset * 1.25);
      c.lineTo(L + w - inset * 2.6, py - inset * 0.5);
      c.closePath();
    };
    tri(0);
    c.fillStyle = '#081b12';
    c.fill();
    c.save();
    tri(h * 0.03);
    c.clip();
    seal(c, cx, py - (py - apex) * 0.36, (py - apex) * 0.52, 'coin', { turn: t * 0.05, a: 0.75, col: JADE });
    c.restore();
    tri(0);
    c.strokeStyle = rgba(PALE, 0.9);
    c.lineWidth = 1.8;
    c.stroke();
    tri(h * 0.03);
    c.strokeStyle = rgba(JADE, 0.5);
    c.lineWidth = 1;
    c.stroke();
    // the steps, and the hall's light running down them
    for (let i = 0; i < 3; i++) {
      const [x, y, sw] = [L - (i + 1) * w * 0.02, foot + i * step, w + (i + 1) * w * 0.04];
      c.fillStyle = ['#0c261a', '#091d14', '#07170f'][i];
      c.fillRect(x, y, sw, step);
      c.strokeStyle = rgba(JADE, 0.75 - i * 0.18);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + sw, y);
      c.stroke();
    }
    glow(c, cx, foot + step * 1.5, w * 0.42, MINT, 0.3, step * 2.6);
    glow(c, cx, base + step, w * 0.7, EMER, 0.26, h * 0.12);
    if (o.name) txt(c, o.name, cx, base + 40, 26, { italic: true, col: MINT, a: 0.9 });
  });
}

/** A person: a head and shoulders, no more, lit from the side they are looking. `y` is where they stand. */
export function person(c: Ctx, x: number, y: number, s = 60, o: { a?: number; name?: string } = {}) {
  fade(c, o.a ?? 1, () => {
    const body = () => {
      c.beginPath();
      c.arc(x, y - s * 0.78, s * 0.2, 0, TAU);
      c.moveTo(x - s * 0.36, y);
      c.bezierCurveTo(x - s * 0.36, y - s * 0.62, x + s * 0.36, y - s * 0.62, x + s * 0.36, y);
      c.closePath();
    };
    const fill = c.createLinearGradient(x - s * 0.36, 0, x + s * 0.36, 0);
    fill.addColorStop(0, '#184a33');
    fill.addColorStop(0.6, '#0a2317');
    fill.addColorStop(1, '#05110b');
    body();
    c.fillStyle = fill;
    c.fill();
    // engraved the way a portrait is: fine lines following the form
    c.save();
    body();
    c.clip();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(MINT, 0.2);
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 1; i < 14; i++) {
      c.moveTo(x - s * 0.4, y - s * 1.05 + i * s * 0.082);
      c.quadraticCurveTo(x, y - s * 1.05 + i * s * 0.082 + s * 0.07, x + s * 0.4, y - s * 1.05 + i * s * 0.082);
    }
    c.stroke();
    c.restore();
    const rim = c.createLinearGradient(x - s * 0.36, 0, x + s * 0.36, 0);
    rim.addColorStop(0, rgba(PALE, 0.95));
    rim.addColorStop(1, rgba(EMER, 0.5));
    body();
    c.strokeStyle = rim;
    c.lineWidth = Math.max(1.5, s * 0.014);
    c.stroke();
    if (o.name) txt(c, o.name, x, y + 40, 26, { italic: true, col: MINT, a: 0.9 });
  });
}

// ---------------------------------------------------------------- the vault

/**
 * A vault door, cut like a medal: a wall plate, a bolted rim, woven bands, a wheel that turns.
 * `gone` takes it apart from the outside in: each band goes slack into plain rings, which widen
 * like ripples and are lost.
 */
export function vault(c: Ctx, cx: number, cy: number, R: number, t: number, o: { a?: number; gone?: number } = {}) {
  const gone = clamp(o.gone ?? 0);
  fade(c, o.a ?? 1, () => {
    /** How far part i of 6 has come apart, and what that does to it. */
    const part = (i: number) => {
      const u = seg(gone, i * 0.085, i * 0.085 + 0.56, ease.io);
      return { u, s: 1 + u * (0.5 - i * 0.045), a: (1 - u) ** 1.6, slack: 1 - clamp(u * 2.6) };
    };
    const solid = 1 - seg(gone, 0, 0.3, ease.io);
    glow(c, cx, cy, R * 1.7, EMER, 0.3 * solid);
    // the wall plate
    const p0 = part(0);
    fade(c, p0.a, () => {
      const S = R * 1.22 * p0.s;
      rr(c, cx - S, cy - S, S * 2, S * 2, R * 0.12);
      c.fillStyle = rgba(DEEP, 0.92 * solid);
      c.fill();
      c.strokeStyle = rgba(JADE, 0.7);
      c.lineWidth = 1.5;
      c.stroke();
      rr(c, cx - S + 9, cy - S + 9, S * 2 - 18, S * 2 - 18, R * 0.09);
      c.strokeStyle = rgba(JADE, 0.3);
      c.lineWidth = 1;
      c.stroke();
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) seal(c, cx + sx * (S - R * 0.19), cy + sy * (S - R * 0.19), R * 0.1, 'boss', { turn: t * 0.2 * sx, col: JADE, a: 0.9 });
    });
    // the door itself
    fade(c, solid, () => {
      const door = c.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      door.addColorStop(0, '#14382a');
      door.addColorStop(1, '#06140d');
      c.beginPath();
      c.arc(cx, cy, R, 0, TAU);
      c.fillStyle = door;
      c.fill();
    });
    const circle = (r: number, col: string, a: number, lw: number) => {
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.strokeStyle = rgba(col, a);
      c.lineWidth = lw;
      c.stroke();
    };
    // the rim and its bolts
    const p1 = part(1);
    fade(c, p1.a, () => {
      circle(R * p1.s, PALE, 0.95, 2.2);
      circle(R * 0.93 * p1.s, JADE, 0.6, 1);
      for (let i = 0; i < 24; i++) {
        const th = (i / 24) * TAU + t * 0.03 + p1.u * 0.5;
        glow(c, cx + Math.cos(th) * R * 0.965 * p1.s, cy + Math.sin(th) * R * 0.965 * p1.s, R * 0.03, PALE, 0.9);
      }
    });
    // three woven bands, each turning its own way
    const bands: [Ring, number, string][] = [
      [{ r: 0.82, a: 0.07, n: 32, k: 5 }, 0.05, MINT],
      [{ r: 0.63, a: 0.085, n: 20, k: 6, a2: 0.015, m: 60 }, -0.07, JADE],
      [{ r: 0.44, a: 0.075, n: 12, k: 6 }, 0.09, MINT],
    ];
    bands.forEach(([ring, spin, col], i) => {
      const p = part(i + 2);
      braid(c, cx, cy, R * p.s, { ...ring, a: ring.a * p.slack, a2: (ring.a2 ?? 0) * p.slack }, { phase: t * spin * 6, col, a: 0.62 * p.a, lw: 1.05 });
      fade(c, p.a, () => {
        circle(R * (ring.r + ring.a + 0.012) * p.s, JADE, 0.5, 1);
        circle(R * (ring.r - ring.a - 0.012) * p.s, JADE, 0.5, 1);
      });
    });
    // the wheel
    const p5 = part(5);
    fade(c, p5.a, () => {
      const turn = t * 0.45 + p5.u * 2.4;
      const r = R * 0.3 * p5.s;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(PALE, 0.9);
      c.lineWidth = 2.4;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const th = turn + (i / 5) * TAU;
        c.moveTo(cx + Math.cos(th) * r * 0.3, cy + Math.sin(th) * r * 0.3);
        c.lineTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r);
      }
      c.stroke();
      c.restore();
      circle(r * 0.78, PALE, 0.9, 2);
      circle(r * 0.3, PALE, 0.9, 1.6);
      seal(c, cx, cy, r * 0.27, 'boss', { turn: -turn, col: MINT });
      for (let i = 0; i < 5; i++) {
        const th = turn + (i / 5) * TAU;
        glow(c, cx + Math.cos(th) * r, cy + Math.sin(th) * r, R * 0.045, PALE, 1);
      }
    });
  });
}

// ---------------------------------------------------------------- the press

/**
 * A printing press, seen from the side: an engraved cylinder turning on a smaller one inside an
 * iron frame, and the bed that carries each note out between them. (cx, cy) is where they meet.
 */
export function press(c: Ctx, cx: number, cy: number, t: number, a = 1) {
  fade(c, a, () => {
    glow(c, cx, cy - 20, 170, CASH_DEEP, 0.2);
    const line = (lw: number, al: number) => {
      c.strokeStyle = rgba(CASH, al);
      c.lineWidth = lw;
      c.stroke();
    };
    // the frame: two uprights under an arch, standing on feet
    c.beginPath();
    c.moveTo(cx - 70, cy + 86);
    c.lineTo(cx - 70, cy - 72);
    c.quadraticCurveTo(cx - 70, cy - 122, cx, cy - 122);
    c.quadraticCurveTo(cx + 70, cy - 122, cx + 70, cy - 72);
    c.lineTo(cx + 70, cy + 86);
    c.lineTo(cx + 52, cy + 86);
    c.lineTo(cx + 52, cy - 70);
    c.quadraticCurveTo(cx + 52, cy - 106, cx, cy - 106);
    c.quadraticCurveTo(cx - 52, cy - 106, cx - 52, cy - 70);
    c.lineTo(cx - 52, cy + 86);
    c.closePath();
    c.fillStyle = '#10281a';
    c.fill();
    line(1.5, 0.9);
    for (const sx of [-1, 1]) {
      rr(c, cx + sx * 61 - 20, cy + 86, 40, 9, 2);
      c.fillStyle = '#10281a';
      c.fill();
      line(1.4, 0.9);
    }
    // the cylinders: the engraved one above, the one that presses below
    const roll = (y: number, r: number, turn: number) => {
      c.beginPath();
      c.arc(cx, y, r, 0, TAU);
      c.fillStyle = '#0b2116';
      c.fill();
      seal(c, cx, y, r * 0.92, 'coin', { turn, col: CASH, a: 0.95 });
      c.beginPath();
      c.arc(cx, y, r, 0, TAU);
      line(1.7, 0.95);
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const th = turn + (i / 4) * TAU;
        c.moveTo(cx + Math.cos(th) * r * 0.16, y + Math.sin(th) * r * 0.16);
        c.lineTo(cx + Math.cos(th) * r * 0.4, y + Math.sin(th) * r * 0.4);
      }
      line(1.4, 0.8);
      c.beginPath();
      c.arc(cx, y, r * 0.16, 0, TAU);
      line(1.4, 0.95);
    };
    roll(cy - 47, 44, t * 1.1);
    roll(cy + 30, 27, -t * 1.8);
    // the bed, and the light where the plate meets the paper
    c.beginPath();
    c.moveTo(cx - 84, cy + 1.5);
    c.lineTo(cx + 84, cy + 1.5);
    line(1.6, 0.95);
    glow(c, cx, cy, 40, CASH, 0.55 + 0.2 * Math.sin(t * 5), 9);
  });
}

// ---------------------------------------------------------------- all the money there is

/** All the money in a country, as a hundred slats of light: each one is one percent. */
export const FIELD = { x: 250, w: 1100, n: 100 };
/** What a slat is showing: how bright, and how far it has turned to cash (0: mint, 1: gold). */
export type Slat = number | [light: number, cash: number];
export function field(c: Ctx, y: number, h: number, light: (i: number) => Slat, o: { a?: number; from?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const pitch = FIELD.w / FIELD.n;
  const sw = pitch - 3;
  const make = (col: string, deep: string) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, col);
    g.addColorStop(0.5, deep);
    g.addColorStop(1, col);
    return g;
  };
  const mirror = (col: string) => {
    const g = c.createLinearGradient(0, y + h + 5, 0, y + h + 5 + h * 0.32);
    g.addColorStop(0, rgba(col, 0.2));
    g.addColorStop(1, rgba(col, 0));
    return g;
  };
  const [cool, warm, coolM, warmM] = [make(MINT, JADE), make(CASH, CASH_DEEP), mirror(JADE), mirror(CASH)];
  c.save();
  const base = c.globalAlpha * clamp(a);
  // (each slat brings its own dark ground, so the watermark does not show through the field)
  const lights = Array.from({ length: FIELD.n }, (_, i) => light(i));
  c.fillStyle = BG;
  for (let i = o.from ?? 0; i < FIELD.n; i++) {
    const v = lights[i];
    const b = typeof v === 'number' ? v : v[0];
    if (b <= 0.008) continue;
    c.globalAlpha = base * 0.86 * clamp(b * 5);
    c.fillRect(FIELD.x + i * pitch - 0.2, y - 5, pitch + 0.4, h + 10);
  }
  c.globalCompositeOperation = 'lighter';
  for (let i = o.from ?? 0; i < FIELD.n; i++) {
    const v = lights[i];
    const [b, k] = typeof v === 'number' ? [v, 0] : v;
    if (b <= 0.008) continue;
    const x = FIELD.x + i * pitch + 1.5;
    for (const [share, body, under] of [[1 - k, cool, coolM], [k, warm, warmM]] as const) {
      if (share <= 0.01) continue;
      c.globalAlpha = base * clamp(b) * share;
      c.fillStyle = body;
      c.fillRect(x, y, sw, h);
      c.fillStyle = under;
      c.fillRect(x, y + h + 5, sw, h * 0.32);
    }
  }
  c.restore();
}
