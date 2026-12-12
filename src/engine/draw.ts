/**
 * Drawing helpers for canvas scenes. Nothing here belongs to a visual style: it is easing,
 * colour maths, cached sprites, true cross-fades and the nested-zoom camera. A style's own
 * vocabulary (how it draws a glow, a model, a label) is built on top of this, in its kit.
 *
 * Everything is written for painters that are pure functions of time: `paint(ctx, frame)`
 * draws one frame from nothing (see canvas.ts).
 */
import { STAGE_H, STAGE_W } from './types';
import { clamp, lerp, prng, unlerp } from './util';

export { clamp, lerp, prng, unlerp };

/** Logical stage size: painters draw in these coordinates. */
export const W = STAGE_W;
export const H = STAGE_H;
export const TAU = Math.PI * 2;

export type Ctx = CanvasRenderingContext2D;
export type Ease = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  sine: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2,
  quadOut: (t: number) => 1 - (1 - t) * (1 - t),
  quadIn: (t: number) => t * t,
  back: (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  elastic: (t: number) => (t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
};

/** Progress of `t` through the span a..b, clamped to 0..1 and eased. */
export const seg = (t: number, a: number, b: number, e: Ease = ease.linear) => e(clamp((t - a) / (b - a)));

/** A bump: 0 before a, up to 1 at peak, back to 0 at b. */
export const bump = (t: number, a: number, peak: number, b: number) =>
  t <= a || t >= b ? 0 : t < peak ? ease.quadOut((t - a) / (peak - a)) : 1 - ease.quadIn((t - peak) / (b - peak));

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgba = (hex: string, a = 1) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  const c = x.map((v, i) => Math.round(lerp(v, y[i], clamp(t))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/**
 * Mix two hex colours and get a hex colour back, so the result can go on being mixed, toned
 * or handed to `rgba`. `steps` snaps the mix to that many values: use it for colours that
 * key a cached sprite, so a slow fade does not fill the cache with a sprite per frame.
 */
export function hexMix(a: string, b: string, t: number, steps = 0): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  let k = clamp(t);
  if (steps > 0) k = Math.round(k * steps) / steps;
  const ch = (shift: number) => Math.round(((x >> shift) & 255) + (((y >> shift) & 255) - ((x >> shift) & 255)) * k);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

export function offscreen(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  return [cv, cv.getContext('2d')!];
}

const cache = new Map<string, HTMLCanvasElement>();
/** Build something expensive once (a glow, a grain tile, a backdrop) and reuse it. */
export function cached(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
  let cv = cache.get(key);
  if (!cv) {
    cv = make();
    cache.set(key, cv);
    // Backdrops are keyed by resolution; a resized window should not pile them up for ever.
    if (cache.size > 80) cache.delete(cache.keys().next().value!);
  }
  return cv;
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)));
}
export function circle(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
}
export function poly(c: Ctx, pts: number[][]) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

// ------------------------------------------------------------------ zoom through nested levels

/** Where the next level's 16:9 frame sits inside this level's 1600x900 frame. */
export interface Portal {
  x: number;
  y: number;
  w: number;
}
export interface Affine {
  s: number;
  x: number;
  y: number;
}
const after = (a: Affine, b: Affine): Affine => ({ s: a.s * b.s, x: a.s * b.x + a.x, y: a.s * b.y + a.y });

/**
 * The camera for a stack of nested levels (the same maths as the engine's zoom kit).
 * `z` = 0 shows level 0 full frame, 1 shows level 1 full frame, 1.5 is halfway into level 2.
 * Returns the stage transform of every level, the level the camera is inside (`j`) and how
 * far it is towards the next one (`f`).
 */
export function zoomCamera(portals: Portal[], z: number) {
  const n = portals.length + 1;
  z = clamp(z, 0, n - 1);
  const j = Math.min(Math.floor(z), n - 2);
  const f = z - j;
  const into = portals.map((p) => ({ s: p.w / W, x: p.x, y: p.y }));
  const outOf = into.map((t) => ({ s: 1 / t.s, x: -t.x / t.s, y: -t.y / t.s }));
  const t = into[j];
  const S = t.s ** -f;
  const fx = t.x / (1 - t.s);
  const fy = t.y / (1 - t.s);
  const m: Affine[] = [];
  m[j] = { s: S, x: -fx * (S - 1), y: -fy * (S - 1) };
  for (let i = j + 1; i < n; i++) m[i] = after(m[i - 1], into[i - 1]);
  for (let i = j - 1; i >= 0; i--) m[i] = after(m[i + 1], outOf[i]);
  return { j, f, m };
}

/** Run `draw` with the stage transformed by `a`. */
export function withAffine(c: Ctx, a: Affine, draw: () => void) {
  c.save();
  c.translate(a.x, a.y);
  c.scale(a.s, a.s);
  draw();
  c.restore();
}

/**
 * A font size, in stage units, that is still readable on this screen. The stage shrinks to
 * fit small screens, and painted text shrinks with it: a 22-unit label is 5 pixels tall on a
 * phone held upright. This returns `size`, or more if `size` would come out under `min` CSS
 * pixels. Lay labels out so they have room to grow.
 */
export const legible = (size: number, frame: { scale: number }, min = 11) => Math.max(size, min / frame.scale);

/** Wrap text into lines of at most `maxW`, with the context's current font. */
export function wrapLines(c: Ctx, str: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of str.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && c.measureText(next).width > maxW) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

// ------------------------------------------------------------------ layers

const scratch: HTMLCanvasElement[] = [];
/**
 * Draw a group of things as one layer with one opacity (a true cross-fade: overlapping
 * shapes inside the group do not show through each other). `depth` picks a scratch canvas,
 * so a layer can be drawn inside another layer.
 */
export function layer(c: Ctx, alpha: number, draw: (g: Ctx) => void, depth = 0) {
  if (alpha <= 0.004) return;
  if (alpha >= 0.996) {
    draw(c);
    return;
  }
  const cv = (scratch[depth] ??= document.createElement('canvas'));
  if (cv.width !== c.canvas.width || cv.height !== c.canvas.height) {
    cv.width = c.canvas.width;
    cv.height = c.canvas.height;
  }
  const g = cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(c.getTransform());
  draw(g);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = alpha;
  c.drawImage(cv, 0, 0);
  c.restore();
}
