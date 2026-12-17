/**
 * The wall all three treatments hang on: dark, hand-finished, and lit by nothing but the cards.
 *
 * Each card hands over the light it gives as a small picture. The light is added up in linear light,
 * spread at four distances (close and coloured, far and faint), and only then turned back into screen
 * colours, so where two cards' light meets it mixes the way light does.
 */
import { prng } from '../../../src/engine/draw';
import { DISPLAY, SANS, el, px } from '../../site-concepts-2/kit/page';
import { HZ, scene, type SceneName } from './scenes';

export const QUESTION: Record<SceneName, string> = {
  cattle: 'How did a cattle drive work?',
  chip: 'How are AI chips made?',
  sea: 'What lives in the deep sea?',
  aurora: 'What are the northern lights?',
  honey: 'How do bees make honey?',
  volcano: 'Why do volcanoes erupt?',
};
export const NOTE = 'Free. No ads. No accounts. Made to make you curious.';

/** The colour each world throws: its whites and dim yellows lean towards this on the wall, so they never land as grey or olive. */
export const RING: Record<SceneName, string> = { cattle: '#ff7a3c', chip: '#6a4cff', sea: '#1a9cff', honey: '#ff9a1c', aurora: '#1ed08a', volcano: '#ff2c48' };

export interface Card {
  name: SceneName;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The picture in it: its scale, which x of the scene is at `at` (0..1 across the card), how far down its horizon is. */
  s: number;
  fx?: number;
  at: number;
  hy: number;
  size: number;
  lines: string;
  live?: number;
  /** How much light it gives: 1 at rest. */
  gain?: number;
}

export const picture = (c: CanvasRenderingContext2D, a: Card, x = a.x, y = a.y, k = 1) => {
  const s = a.s * k;
  c.drawImage(scene(a.name, a.live ?? 0), x + a.w * k * a.at - (a.fx ?? 800) * s, y + a.hy * k - HZ * s, 1600 * s, 900 * s);
};
/** The same card grown about its centre. */
export const grown = (a: Card, g: number, dy = 0): Card => ({ ...a, x: a.x - (a.w * (g - 1)) / 2, y: a.y - (a.h * (g - 1)) / 2 + dy, w: a.w * g, h: a.h * g, s: a.s * g, hy: a.hy * g, size: a.size * g });

const W = 1600;
const H = 900;
const w = W / 2;
const h = H / 2;

export interface Light {
  /** Paints what gives the light, in stage units, on black. */
  paint: (c: CanvasRenderingContext2D) => void;
  gain: number;
  name: SceneName;
  /** How much goes to each of the four spreads. */
  mix: [number, number, number, number];
  /** Even out bright and dark scenes (so each card gives a similar amount of light). */
  even?: boolean;
}
const SPREAD = [5, 17, 46, 120];

function blur(f: Float32Array, sigma: number) {
  const r = Math.max(1, Math.round(Math.sqrt(sigma * sigma + 0.25) * 0.94));
  const n = 2 * r + 1;
  const t = new Float32Array(f.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let x = -r; x < w + r; x++) {
        if (x + r < w) sum += f[y * w + x + r];
        if (x - r - 1 >= 0) sum -= f[y * w + x - r - 1];
        if (x >= 0 && x < w) t[y * w + x] = sum / n;
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y < h + r; y++) {
        if (y + r < h) sum += t[(y + r) * w + x];
        if (y - r - 1 >= 0) sum -= t[(y - r - 1) * w + x];
        if (y >= 0 && y < h) f[y * w + x] = sum / n;
      }
    }
  }
}

/** The wall's surface: long, shallow strokes of plaster, as a height. Only grazing light shows it. */
export function relief(): Float32Array {
  const f = new Float32Array(W * H);
  const r = prng(77);
  const layer = (cx: number, cy: number, a: number) => {
    const nx = Math.ceil((W + H * 0.25) / cx) + 3;
    const g = Float32Array.from({ length: nx * (Math.ceil(H / cy) + 3) }, () => r());
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        // the strokes lean a little
        const [u, v] = [(x + y * 0.25) / cx, y / cy];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [p, q] = [u - Math.floor(u), v - j].map((t) => t * t * (3 - 2 * t));
        f[y * W + x] += a * ((g[j * nx + i] * (1 - p) + g[j * nx + i + 1] * p) * (1 - q) + (g[(j + 1) * nx + i] * (1 - p) + g[(j + 1) * nx + i + 1] * p) * q);
      }
  };
  layer(130, 60, 12);
  layer(46, 20, 3.4);
  layer(17, 7, 0.8);
  return f;
}

/** The wall, lit. `floorAt`: where it meets the floor, if this wall has one. */
export function wall(lights: Light[], floorAt?: number): HTMLCanvasElement {
  const L = [0, 1, 2].map(() => SPREAD.map(() => new Float32Array(w * h)));
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  for (const l of lights) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    c.save();
    l.paint(c);
    c.restore();
    const d = c.getImageData(0, 0, w, h).data;
    const tint = [1, 3, 5].map((i) => (parseInt(RING[l.name].slice(i, i + 2), 16) / 255) ** 2.2);
    const tone = (tint[0] + tint[1] + tint[2]) / 3;
    let sum = 0;
    let area = 0;
    const lin = new Float32Array(w * h * 3);
    for (let p = 0; p < w * h; p++) {
      const a = d[p * 4 + 3] / 255;
      if (!a) continue;
      area += a;
      const m = [0, 1, 2].map((q) => (d[p * 4 + q] / 255) ** 2.2 * a);
      // light thrown on a wall reads richer than the picture it comes from
      const grey = (m[0] + m[1] + m[2]) / 3;
      for (let q = 0; q < 3; q++) {
        lin[p * 3 + q] = Math.max(0, (grey + (m[q] - grey) * 1.45) * 0.5 + (grey * tint[q] * 0.5) / tone);
        sum += lin[p * 3 + q] / 3;
      }
    }
    const k = l.gain * (l.even === false ? 1 : (0.13 / (sum / Math.max(1, area) + 0.01)) ** 0.72);
    for (let p = 0; p < w * h; p++) for (let q = 0; q < 3; q++) if (lin[p * 3 + q]) for (let m = 0; m < 4; m++) L[q][m][p] += lin[p * 3 + q] * k * l.mix[m];
  }
  for (const q of L) q.forEach((f, m) => blur(f, SPREAD[m]));
  const sum = L.map((q) => Float32Array.from(q[0], (_, p) => q[0][p] + q[1][p] + q[2][p] + q[3][p]));
  // the direction light comes from, taken from the wide spreads only
  const dir = Float32Array.from(sum[0], (_, p) => L.reduce((s, q) => s + q[2][p] + q[3][p], 0));
  const z = relief();
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const o = out.getContext('2d')!;
  const im = o.createImageData(W, H);
  const r = prng(5);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [u, v] = [Math.min(w - 1.001, Math.max(0, x / 2 - 0.25)), Math.min(h - 1.001, Math.max(0, y / 2 - 0.25))];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [u - i, v - j];
      const p = j * w + i;
      const at = (f: Float32Array) => (f[p] * (1 - a) + f[p + 1] * a) * (1 - b) + (f[p + w] * (1 - a) + f[p + w + 1] * a) * b;
      const [I, J] = [Math.min(w - 5, Math.max(4, i)), Math.min(h - 5, Math.max(4, j))];
      const Q = J * w + I;
      let [gx, gy] = [dir[Q + 4] - dir[Q - 4], dir[Q + 4 * w] - dir[Q - 4 * w]];
      const len = Math.hypot(gx, gy) + dir[Q] * 0.05 + 1e-6;
      gx /= len;
      gy /= len;
      const P = y * W + x;
      const onFloor = floorAt !== undefined && y > floorAt;
      const zx = x < W - 2 && x > 1 ? z[P + 2] - z[P - 2] : 0;
      const zy = y < H - 2 && y > 1 ? z[P + 2 * W] - z[P - 2 * W] : 0;
      const lit = onFloor ? 1 - 0.1 * zy : 1 - (zx * gx + zy * gy) * 0.2;
      const deep = 1 - 0.35 * Math.hypot((x - 800) / 1000, (y - 420) / 620) ** 2;
      const g = (r() + r() - 1) * 1.1;
      const base = onFloor ? [0.0017, 0.0015, 0.0032] : [0.0024, 0.0021, 0.0046];
      for (let q = 0; q < 3; q++) {
        const e = 1 - Math.exp(-(at(sum[q]) * Math.max(0.3, lit) + base[q] * Math.max(0.2, deep)));
        im.data[P * 4 + q] = 255 * e ** (1 / 2.2) + g;
      }
      im.data[P * 4 + 3] = 255;
    }
  o.putImageData(im, 0, 0);
  return out;
}

/** The one-line header and the note at the foot. */
export function frame(host: HTMLElement, x = 88) {
  el(host, { left: px(x), top: '38px', font: `540 28px/1 ${DISPLAY}`, color: '#f7f0e6', letterSpacing: '-0.01em' }, 'iWonder');
  el(host, { left: px(x), top: '861px', font: `450 14px/1 ${SANS}`, color: 'rgba(240,234,226,0.74)' }, NOTE);
}
export const clipTo = (c: CanvasRenderingContext2D, x: number, y: number, ww: number, hh: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, ww, hh, r);
  c.clip();
};
