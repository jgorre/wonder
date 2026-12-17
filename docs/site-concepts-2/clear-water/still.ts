/**
 * "Clear water": looking down into a clear, sunlit pool. The net of light on its floor is not
 * drawn, it is worked out: millions of rays fall on a moving surface, bend, and land where they
 * land. The cards are thick slabs of glass hanging in that water, each with its scene inside, so
 * the sun shines through them and throws their colours onto the floor.
 */
import { TAU, clamp, lerp, prng } from '../../../src/engine/draw';
import { DISPLAY, DPR, HALF, SANS, canvas, el, hand, px } from '../kit/page';
import { HZ, NOTE, QUESTIONS, scene, type SceneName } from '../kit/scenes';

interface Slab {
  name: SceneName;
  x: number;
  y: number;
  w: number;
  h: number;
  s: number;
  /** The picture: which x of it is at `at` (0..1 across the card), and how far down its horizon is. */
  fx: number;
  at: number;
  hy: number;
  size: number;
  lines: string;
  live?: number;
  /** How far above the floor it hangs: where its light falls, and how soft. */
  lift?: number;
  words?: number;
  /** Going down into the water, out of the way: 0..1. */
  sunk?: number;
}

const RIM = 6;
const R = 20;
const W = 1600 * DPR;
const H = 900 * DPR;

const picture = (c: CanvasRenderingContext2D, a: Slab, x: number, y: number) =>
  c.drawImage(scene(a.name, Math.min(2, Math.max(1, a.s * 2)), a.live ?? 0), x + a.w * a.at - a.fx * a.s, y + a.hy - HZ * a.s, 1600 * a.s, 900 * a.s);

/** What the glass lets through, seen from the floor: each card's picture, where the sun throws it. */
function thrown(cards: Slab[]): ImageData {
  const cv = document.createElement('canvas');
  cv.width = 1600;
  cv.height = 900;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  for (const a of cards) {
    const lift = a.lift ?? 1;
    const one = document.createElement('canvas');
    one.width = 1600;
    one.height = 900;
    const q = one.getContext('2d')!;
    q.beginPath();
    q.roundRect(a.x, a.y, a.w, a.h, R);
    q.clip();
    q.fillStyle = '#000';
    q.fillRect(0, 0, 1600, 900);
    picture(q, a, a.x, a.y);
    c.save();
    c.filter = `blur(${6 * lift}px) saturate(1.5) brightness(1.5)`;
    c.drawImage(one, 30 * lift, 38 * lift);
    c.restore();
  }
  return c.getImageData(0, 0, 1600, 900);
}

/** The floor of the pool: where the light of the sun lands after the surface has bent it. */
function pool(cards: Slab[], time: number): HTMLCanvasElement {
  const rand = prng(23);
  const waves = Array.from({ length: 26 }, (_, i) => {
    const len = 95 + 420 * (i / 25) ** 1.6;
    const dir = rand() * TAU;
    const k = TAU / len;
    // (steeper for the longer ones; each a little different)
    const amp = (len / 300) ** 1.12 * (0.7 + rand() * 0.6);
    return { kx: Math.cos(dir) * k, ky: Math.sin(dir) * k, amp, ph: rand() * TAU + time * Math.sqrt(k) * 4 };
  });
  const step = 0.5;
  const nx = Math.ceil((1600 + 240) / step);
  const ny = Math.ceil((900 + 240) / step);
  const n = waves.length;
  const [sx, cx, sy, cy] = [0, 1, 2, 3].map((i) => new Float32Array(n * (i < 2 ? nx : ny)));
  waves.forEach((w, i) => {
    for (let a = 0; a < nx; a++) {
      const u = w.kx * (a * step - 120) + w.ph;
      sx[a * n + i] = Math.sin(u);
      cx[a * n + i] = Math.cos(u);
    }
    for (let b = 0; b < ny; b++) {
      const v = w.ky * (b * step - 120);
      sy[b * n + i] = Math.sin(v);
      cy[b * n + i] = Math.cos(v);
    }
  });
  const gx = Float32Array.from(waves, (w) => w.kx * w.amp);
  const gy = Float32Array.from(waves, (w) => w.ky * w.amp);
  const T = thrown(cards).data;
  const white = [0, 1, 2].map(() => new Float32Array(W * H));
  const tinted = [0, 1, 2].map(() => new Float32Array(W * H));
  const splat = (to: Float32Array, x: number, y: number, v: number) => {
    x *= DPR;
    y *= DPR;
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return;
    const [u, w] = [x - i, y - j];
    const p = j * W + i;
    to[p] += v * (1 - u) * (1 - w);
    to[p + 1] += v * u * (1 - w);
    to[p + W] += v * (1 - u) * w;
    to[p + W + 1] += v * u * w;
  };
  const each = (step * DPR) ** 2;
  // red bends least, violet most: the faint colours at the edge of every line of light
  const bend = [0.975, 1, 1.025];
  for (let b = 0; b < ny; b++) {
    const y = b * step - 120;
    for (let a = 0; a < nx; a++) {
      const x = a * step - 120;
      let dx = 0;
      let dy = 0;
      for (let i = 0; i < n; i++) {
        const cos = cx[a * n + i] * cy[b * n + i] - sx[a * n + i] * sy[b * n + i];
        dx += gx[i] * cos;
        dy += gy[i] * cos;
      }
      // the floor falls away towards the far corner
      const deep = 150 + 0.03 * x + 0.055 * y;
      const t = x >= 0 && y >= 0 && x < 1600 && y < 900 ? (Math.floor(y) * 1600 + Math.floor(x)) * 4 : -1;
      const through = t < 0 ? 0 : T[t + 3] / 255;
      for (let q = 0; q < 3; q++) {
        const [X, Y] = [x - dx * deep * bend[q], y - dy * deep * bend[q]];
        if (through < 1) splat(white[q], X, Y, each * (1 - through));
        if (through > 0) splat(tinted[q], X, Y, (each * through * T[t + q]) / 255);
      }
    }
  }
  // the sun is a disc, not a point: every line of light is a little soft
  const soft = new Float32Array(W * H);
  for (const f of [...white, ...tinted])
    for (let pass = 0; pass < 2; pass++) {
      for (let p = 2; p < f.length - 2; p++) soft[p] = (f[p - 2] + f[p - 1] + f[p] + f[p + 1] + f[p + 2]) / 5;
      for (let p = 2 * W; p < f.length - 2 * W; p++) f[p] = (soft[p - 2 * W] + soft[p - W] + soft[p] + soft[p + W] + soft[p + 2 * W]) / 5;
    }
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  const im = c.createImageData(W, H);
  const grain = prng(3);
  // the colour of the water over the floor, from the shallow corner to the deep one
  const water = [[0, [118, 205, 204]], [0.3, [52, 164, 184]], [0.65, [18, 108, 152]], [1, [8, 62, 112]]] as const;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const p = j * W + i;
      const u = clamp((i / W) * 0.42 + (j / H) * 0.62 - 0.02);
      let m = 0;
      while (m < water.length - 2 && u > water[m + 1][0]) m++;
      const f = clamp((u - water[m][0]) / (water[m + 1][0] - water[m][0]));
      const g = (grain() - 0.5) * 5;
      for (let q = 0; q < 3; q++) {
        const base = lerp(water[m][1][q], water[m + 1][1][q], f);
        const L = white[q][p];
        const over = Math.max(0, L - 1);
        // lit floor, and where the light gathers it goes towards the sun's own white
        const net = (1 - Math.exp(-over * 0.36)) * lerp(150, 92, u) * [0.94, 1, 0.94][q];
        const C = tinted[q][p];
        const colour = 255 * (1 - Math.exp(-C * 1.2)) * 0.86;
        im.data[p * 4 + q] = base * (0.57 + 0.4 * Math.min(L, 1.2)) + net + colour + g;
      }
      im.data[p * 4 + 3] = 255;
    }
  c.putImageData(im, 0, 0);
  // (the softening stops short of the first and last rows)
  c.drawImage(cv, 0, 8, W, H - 16, 0, 0, W, H);
  return cv;
}

function slab(host: HTMLElement, c: CanvasRenderingContext2D, floor: HTMLCanvasElement, a: Slab) {
  const live = a.live ?? 0;
  const k = a.lift ?? 1;
  const rim = RIM * (a.w > 600 ? 1.25 : 1) * Math.sqrt(k);
  const r = R * (a.w > 600 ? 1.15 : 1);
  const body = (grow: number) => {
    c.beginPath();
    c.roundRect(a.x - grow, a.y - grow, a.w + grow * 2, a.h + grow * 2, r + grow);
  };
  c.save();
  if (a.sunk) c.filter = `blur(${a.sunk * 7}px)`;
  // its thickness: polished glass bends the floor behind it, and carries the scene's light in its edge
  c.save();
  body(rim);
  c.clip();
  c.drawImage(floor, 0, 0, W, H, a.x - rim - (a.x - rim) * 1.24 - 30, a.y - rim - (a.y - rim) * 1.24 - 30, 1600 * 1.24, 900 * 1.24);
  c.globalAlpha = 0.62;
  c.filter = 'blur(6px) saturate(1.6) brightness(1.7)';
  picture(c, { ...a, s: a.s * 1.04 }, a.x, a.y);
  c.filter = 'none';
  c.globalAlpha = 1;
  const g = c.createLinearGradient(a.x, a.y, a.x + a.w * 0.5, a.y + a.h);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.1)');
  g.addColorStop(0.72, 'rgba(6,30,60,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0.2)');
  c.fillStyle = g;
  c.fillRect(a.x - 40, a.y - 40, a.w + 80, a.h + 80);
  c.restore();
  // the scene, set into the glass
  c.save();
  body(0);
  c.clip();
  c.fillStyle = '#060510';
  c.fillRect(a.x, a.y, a.w, a.h);
  picture(c, a, a.x, a.y);
  // the glass is toned where the words are, the way a photographer's graduated filter is
  const words = a.words ?? 1;
  const TONE: Record<SceneName, string> = { cattle: '22,8,34', chip: '12,6,48', bank: '2,24,20', ranch: '30,36,20', after: '2,18,28', sky: '8,44,128' };
  const thin = a.name === 'sky' ? 0.5 : 1;
  const f = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.w * (a.w > 600 ? 0.64 : 0.78));
  f.addColorStop(0, `rgba(${TONE[a.name]},${0.78 * words * thin})`);
  f.addColorStop(0.55, `rgba(${TONE[a.name]},${0.5 * words * thin})`);
  f.addColorStop(1, `rgba(${TONE[a.name]},0)`);
  c.fillStyle = f;
  c.fillRect(a.x, a.y, a.w, a.h);
  c.restore();
  // the two edges of the glass catch the sun
  const edge = (grow: number, w: number, hi: number, lo: number) => {
    const e = c.createLinearGradient(a.x, a.y, a.x + a.w * 0.6, a.y + a.h);
    e.addColorStop(0, `rgba(255,255,255,${hi})`);
    e.addColorStop(0.45, `rgba(255,255,255,${lo})`);
    e.addColorStop(1, `rgba(255,255,255,${hi * 0.6})`);
    c.strokeStyle = e;
    c.lineWidth = w;
    body(grow);
    c.stroke();
  };
  edge(rim - 0.5, 1.4 + live * 0.6, 1, 0.3);
  edge(0, 1, 0.6, 0.12);
  if (a.sunk) {
    c.filter = 'none';
    c.fillStyle = `rgba(6,58,98,${a.sunk * 0.62})`;
    c.filter = 'blur(6px)';
    body(rim + 6);
    c.fill();
  }
  c.restore();
  if (words > 0.01) {
    const big = a.size > 40;
    const pad = big ? a.size * 0.62 : 26;
    el(
      host,
      {
        left: px(a.x + pad),
        top: px(a.y + pad * (big ? 0.82 : 0.86)),
        font: `${big ? 420 : 480} ${a.size}px/${big ? 1.0 : 1.08} ${DISPLAY}`,
        letterSpacing: big ? '-0.026em' : '-0.012em',
        color: '#fffaf0',
        whiteSpace: 'pre-line',
        opacity: String(words),
      },
      a.lines ?? QUESTIONS[a.name],
    );
  }
}

const ONE: Slab = { name: 'cattle', x: 270, y: 124, w: 1060, h: 620, s: 0.73, fx: 815, at: 0.5, hy: 372, size: 92, lines: 'How did a cattle\ndrive work?' };
const FEATURE: Slab = { name: 'cattle', x: 88, y: 112, w: 880, h: 474, s: 0.57, fx: 800, at: 0.5, hy: 290, size: 76, lines: 'How did a cattle\ndrive work?' };
const REST: Slab[] = [
  { name: 'chip', x: 1018, y: 112, w: 494, h: 212, s: 0.43, fx: 800, at: 0.69, hy: 150, size: 33, lines: 'How are\nAI chips made?' },
  { name: 'bank', x: 1018, y: 374, w: 494, h: 212, s: 0.5, fx: 808, at: 0.74, hy: 160, size: 33, lines: 'How does\na bank work?' },
  { name: 'sky', x: 1018, y: 636, w: 494, h: 190, s: 0.42, fx: 752, at: 0.635, hy: 172, size: 33, lines: 'Why is\nthe sky blue?' },
  { name: 'ranch', x: 88, y: 636, w: 415, h: 190, s: 0.4, fx: 850, at: 0.76, hy: 152, size: 30, lines: 'How does\na ranch make\nmoney?' },
  { name: 'after', x: 553, y: 636, w: 415, h: 190, s: 0.4, fx: 800, at: 0.77, hy: 152, size: 30, lines: 'Where do\nchips go after\nthe factory?' },
];

function frame(host: HTMLElement, alone: boolean) {
  const x = alone ? 270 : 88;
  el(host, { left: px(x), top: '42px', font: `560 28px/1 ${DISPLAY}`, color: '#fffdf6', letterSpacing: '-0.01em', textShadow: '0 0 14px rgba(4,70,96,.75)' }, 'iWonder');
  el(host, { left: px(x), top: '857px', font: `500 14px/1 ${SANS}`, color: '#e2f6f8', textShadow: '0 0 10px rgba(3,50,84,.9), 0 0 4px rgba(3,50,84,.7)' }, NOTE);
}

function wall(host: HTMLElement, cards: Slab[], time = 0) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  const floor = pool(cards, time);
  c.drawImage(floor, 0, 0, 1600, 900);
  for (const a of cards) slab(host, c, floor, a);
  frame(host, cards.length === 1);
}

export const one = (host: HTMLElement) => wall(host, [ONE]);
export const six = (host: HTMLElement) => wall(host, [FEATURE, ...REST]);
export function hover(host: HTMLElement) {
  const g = 1.035;
  const up = (a: Slab): Slab => ({ ...a, x: a.x - (a.w * (g - 1)) / 2, y: a.y - (a.h * (g - 1)) / 2 - 5, w: a.w * g, h: a.h * g, s: a.s * g, hy: a.hy * g, size: a.size * g, live: 1, lift: 1.7 });
  wall(host, [FEATURE, ...REST.map((a) => (a.name === 'chip' ? up(a) : a))], 0.4);
  hand(host, 1440, 276);
}

/** Half way up: the slab has risen out of the water towards you; the others are going down. */
export function expand(host: HTMLElement) {
  const u = HALF;
  const a = FEATURE;
  const left = lerp(a.x + a.w * a.at - a.fx * a.s, 0, u);
  const top = lerp(a.y + a.hy - HZ * a.s, 0, u);
  const s = lerp(a.s, 1, u);
  const [x, y, w, h] = [lerp(a.x, 0, u), lerp(a.y, 0, u), lerp(a.w, 1600, u), lerp(a.h, 900, u)];
  const risen: Slab = { ...a, x, y, w, h, s, at: 0.5, fx: (x + w / 2 - left) / s, hy: top + HZ * s - y, size: 104, words: 0.3, live: 0.5, lift: 3.2 };
  const [, c] = canvas(host, 0, 0, 1600, 900);
  const sink = (r: Slab): Slab => ({ ...r, x: r.x + r.w * 0.06 + 70, y: r.y + r.h * 0.06 + 26, w: r.w * 0.88, h: r.h * 0.88, s: r.s * 0.88, hy: r.hy * 0.88, words: 0, sunk: 0.7, lift: 0.5 });
  const rest = REST.map(sink);
  const floor = pool([...rest, risen], 0.8);
  c.drawImage(floor, 0, 0, 1600, 900);
  for (const r of rest) slab(host, c, floor, r);
  slab(host, c, floor, risen);
}
