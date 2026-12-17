/**
 * Round four: Eclipse's card, in two layouts. Every card is the featured card, only scaled:
 * a dark face, the question large on the left, the scene coming up out of the dark on the right.
 * The wall is lit by nothing but the cards: a soft ring round each, and a pool falling below it.
 * Throwaway, for stills.
 */
import { circle, prng } from '../../src/engine/draw';
import { glow, haze } from '../../src/engine/house';
import { DISPLAY, canvas, el, hand, px } from '../site-concepts-2/kit/page';
import { HZ, scene as before, type SceneName as Before } from '../site-concepts-3/kit/scenes';
import { clipTo, frame } from '../site-concepts-3/kit/wall';

type Name = Before | 'stars';
interface Look { lines: string; face: string; lit: string; ring: string; s: number; hy: number }
/** `s` and `hy` (the scene's scale, and its horizon from the card's top) are for a small card 208 high. */
export const LOOK: Record<Name, Look> = {
  cattle: { lines: '', face: '#0c0610', lit: '#ffae70', ring: '#ff7430', s: 0.62, hy: 0 },
  chip: { lines: 'How are\nAI chips\nmade?', face: '#080516', lit: '#b09dff', ring: '#6a44ff', s: 0.36, hy: 158 },
  sea: { lines: 'What lives\nin the\ndeep sea?', face: '#030a14', lit: '#7fd6ff', ring: '#1590ff', s: 0.4, hy: 160 },
  aurora: { lines: 'What are\nthe northern\nlights?', face: '#040d0c', lit: '#7df0b8', ring: '#12d083', s: 0.38, hy: 160 },
  honey: { lines: 'How do\nbees make\nhoney?', face: '#100803', lit: '#ffc95e', ring: '#ffa310', s: 0.4, hy: 157 },
  volcano: { lines: 'Why do\nvolcanoes\nerupt?', face: '#100409', lit: '#ff9488', ring: '#ff2440', s: 0.4, hy: 156 },
  stars: { lines: 'How are\nstars\nborn?', face: '#0f0412', lit: '#ff9fdc', ring: '#f02fb4', s: 0.4, hy: 156 },
};

/** A pink cloud of gas, dark dust in it, and one new star. */
let born: HTMLCanvasElement[] = [];
function stars(live: number) {
  if (born[live]) return born[live];
  const cv = document.createElement('canvas');
  cv.width = 3200;
  cv.height = 1800;
  const c = cv.getContext('2d')!;
  c.scale(2, 2);
  c.fillStyle = '#12041a';
  c.fillRect(0, 0, 1600, 900);
  const r = prng(23);
  haze(c, 800, 400, 760, 520, '#b01890', 0.75 + 0.2 * live);
  for (let i = 0; i < 60; i++) {
    const [a, d] = [r() * 6.28, 90 + r() * 420];
    haze(c, 800 + Math.cos(a) * d * 1.2, 400 + Math.sin(a) * d * 0.8, 60 + r() * 150, 40 + r() * 100, ['#ff3fae', '#c020a0', '#7a2ad0', '#ff6a9a'][i % 4], 0.16 + 0.06 * live);
  }
  // dust: soft dark lanes curling round the star
  c.save();
  c.filter = 'blur(34px)';
  c.strokeStyle = 'rgba(26,3,32,0.5)';
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    c.lineWidth = 40 + r() * 60;
    c.beginPath();
    const [a, d] = [i * 0.72, 150 + r() * 160];
    for (let k = 0; k <= 14; k++) {
      const [t, q] = [a + k * 0.075, d + k * 9 + Math.sin(k * 0.9 + i) * 12];
      c.lineTo(800 + Math.cos(t) * q * 1.15, 400 + Math.sin(t) * q * 0.85);
    }
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 150 + 120 * live; i++) {
    const [x, y, q] = [r() * 1600, r() * 900, r()];
    c.fillStyle = `rgba(255,232,250,${0.3 + q * 0.6})`;
    circle(c, x, y, 0.8 + q * q * 2.4);
    c.fill();
    if (q > 0.86) glow(c, x, y, 34, '#ff9ae0', 0.8);
  }
  glow(c, 800, 400, 420 + 110 * live, '#ff5fc0', 1);
  glow(c, 800, 400, 200 + 50 * live, '#ffe6f6', 1);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const ray = 150 + 60 * live;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const g = c.createLinearGradient(800 - dx * ray, 400 - dy * ray, 800 + dx * ray, 400 + dy * ray);
    for (const [u, a] of [[0, 0], [0.5, 0.9], [1, 0]]) g.addColorStop(u, `rgba(255,236,250,${a})`);
    c.fillStyle = g;
    c.fillRect(800 - (dx ? ray : 2), 400 - (dy ? ray : 2), dx ? ray * 2 : 4, dy ? ray * 2 : 4);
  }
  c.restore();
  c.fillStyle = '#fff';
  circle(c, 800, 400, 19);
  c.fill();
  return (born[live] = cv);
}
const scene = (n: Name, live: number) => (n === 'stars' ? stars(live) : before(n, live));

export interface Card { name: Name; x: number; y: number; w: number; h: number; s: number; at: number; hy: number; size: number; lines: string; pad: number; r: number; live: number; gain: number; /** How much further right the dark face reaches under the words. */ dark?: number }
export const small = (name: Name, x: number, y: number, w: number, h: number, size: number): Card => {
  const l = LOOK[name];
  return { name, x, y, w, h, s: l.s * (h / 208), at: 0.755, hy: (l.hy * h) / 208, size, lines: l.lines, pad: 30, r: 22, live: 0, gain: 1 };
};
const grown = (a: Card, g: number, dy: number): Card => ({ ...a, x: a.x - (a.w * (g - 1)) / 2, y: a.y - (a.h * (g - 1)) / 2 + dy, w: a.w * g, h: a.h * g, s: a.s * g, hy: a.hy * g, size: a.size * g, pad: a.pad * g, r: a.r * g });
export const picture = (c: CanvasRenderingContext2D, a: Card, x = a.x, y = a.y) => c.drawImage(scene(a.name, a.live), x + a.w * a.at - 800 * a.s, y + a.hy - HZ * a.s, 1600 * a.s, 900 * a.s);

// ---- the light on the wall, at half size and in linear light ----
const [W, H] = [1600, 900];
const [w, h] = [W / 2, H / 2];
function blur(f: Float32Array, sigma: number) {
  const r = Math.max(1, Math.round(sigma * 0.94));
  const t = new Float32Array(f.length);
  for (let pass = 0; pass < 3; pass++)
    for (const [src, dst, n, m, step, line] of [[f, t, w, h, 1, w], [t, f, h, w, w, 1]] as const)
      for (let j = 0; j < m; j++) {
        let sum = 0;
        for (let i = -r; i < n + r; i++) {
          if (i + r < n) sum += src[j * line + (i + r) * step];
          if (i - r - 1 >= 0) sum -= src[j * line + (i - r - 1) * step];
          if (i >= 0 && i < n) dst[j * line + i * step] = sum / (2 * r + 1);
        }
      }
}
const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function lit(cards: Card[]): HTMLCanvasElement {
  const L = [0, 1, 2].map(() => new Float32Array(w * h));
  for (const a of cards) {
    const tint = linear(LOOK[a.name].ring);
    const mean = (tint[0] + tint[1] + tint[2]) / 3;
    const add = (f: Float32Array, sigma: number, k: number) => {
      blur(f, sigma);
      for (let p = 0; p < f.length; p++) for (let q = 0; q < 3; q++) L[q][p] += (f[p] * k * a.gain * tint[q]) / mean;
    };
    // how bright the scene is across the card: the pool is strongest under the scene, and still there under the words
    const along = (x: number) => {
      const u = (x - a.x) / a.w;
      return 0.3 + 0.7 * Math.exp(-(((u - a.at + 0.06) / 0.34) ** 2));
    };
    // the ring: light escaping all the way round
    const ring = () => {
      const f = new Float32Array(w * h);
      const e = 5 + 5 * a.live;
      for (let y = Math.floor((a.y - e) / 2); y < (a.y + a.h + e) / 2; y++)
        for (let x = Math.floor((a.x - e) / 2); x < (a.x + a.w + e) / 2; x++) if (x >= 0 && x < w && y >= 0 && y < h) f[y * w + x] = 0.55 + 0.45 * along(x * 2);
      return f;
    };
    add(ring(), 7, 0.055);
    add(ring(), 24, 0.075);
    // the pool: it leaves the card's lower edge, falls, and opens out a little as it goes
    const f = new Float32Array(w * h);
    const reach = 170 + 50 * a.live;
    const foot = a.y + a.h;
    for (let y = Math.floor((foot - 40) / 2); y < Math.min(h, (foot + reach) / 2); y++) {
      const v = Math.max(0, (y * 2 - foot) / reach);
      const out = -14 + 46 * v;
      for (let x = Math.max(0, Math.floor((a.x - out) / 2)); x < Math.min(w, (a.x + a.w + out) / 2); x++) {
        // no hard sides: the pool fades out towards its ends
        const side = Math.min(1, Math.min(x * 2 - (a.x - out), a.x + a.w + out - x * 2) / 70);
        f[y * w + x] = along(x * 2) * (1 - v) ** 2.6 * side;
      }
    }
    add(f, 15, 0.21);
  }
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const o = out.getContext('2d')!;
  const im = o.createImageData(W, H);
  const r = prng(5);
  const base = [0.0021, 0.0018, 0.0042];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [u, v] = [Math.min(w - 1.001, x / 2), Math.min(h - 1.001, y / 2)];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b, p] = [u - i, v - j, j * w + i];
      const g = (r() + r() - 1) * 1.2;
      for (let q = 0; q < 3; q++) {
        const f = L[q];
        const s = (f[p] * (1 - a) + f[p + 1] * a) * (1 - b) + (f[p + w] * (1 - a) + f[p + w + 1] * a) * b;
        im.data[(y * W + x) * 4 + q] = 255 * (1 - Math.exp(-(s + base[q]))) ** (1 / 2.2) + g;
      }
      im.data[(y * W + x) * 4 + 3] = 255;
    }
  o.putImageData(im, 0, 0);
  return out;
}

function tile(host: HTMLElement, c: CanvasRenderingContext2D, a: Card) {
  const look = LOOK[a.name];
  const one = document.createElement('canvas');
  one.width = a.w * 2;
  one.height = a.h * 2;
  const q = one.getContext('2d')!;
  q.scale(2, 2);
  picture(q, a, 0, 0);
  q.globalCompositeOperation = 'destination-in';
  const from = (a.live ? 0.3 : 0.36) + (a.dark ?? 0);
  const m = q.createLinearGradient(a.w * from, 0, a.w * (from + 0.3 + (a.dark ?? 0) / 2), 0);
  for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, `rgba(0,0,0,${(i / 8) ** 2 * (3 - (2 * i) / 8)})`);
  q.fillStyle = m;
  q.fillRect(0, 0, a.w, a.h);
  c.save();
  clipTo(c, a.x, a.y, a.w, a.h, a.r);
  c.fillStyle = look.face;
  c.fillRect(a.x, a.y, a.w, a.h);
  c.drawImage(one, a.x, a.y, a.w, a.h);
  c.restore();
  const two = a.lines.split('\n').length === 2;
  el(
    host,
    {
      left: px(a.x + a.pad),
      top: px(a.y + a.h / 2),
      transform: 'translateY(-46.5%)',
      padding: '0 6px 0.12em 0',
      font: `${a.size > 60 ? 500 : 550} ${a.size}px/1 ${DISPLAY}`,
      letterSpacing: a.size > 60 ? '-0.032em' : '-0.022em',
      whiteSpace: 'pre',
      color: 'transparent',
      backgroundImage: two ? `linear-gradient(166deg, #fffaf2 44%, ${look.lit} 80%)` : `linear-gradient(172deg, #fffaf2 48%, ${look.lit} 82%)`,
      backgroundClip: 'text',
      webkitBackgroundClip: 'text',
    },
    a.lines,
  );
}

/** `light`: what lights the wall (round five hangs the same cards on Eclipse's wall). */
export function build(host: HTMLElement, cards: Card[], over?: Name, light = lit) {
  const all = cards.map((a) => (!over ? a : a.name === over ? { ...grown(a, 1.045, -5), live: 1, gain: 1.75 } : { ...a, gain: 0.8 }));
  const [, c] = canvas(host, 0, 0, W, H);
  c.drawImage(light(all), 0, 0, W, H);
  for (const a of all) tile(host, c, a);
  frame(host);
  const t = all.find((a) => a.name === over);
  if (t) hand(host, t.x + t.w * 0.87, t.y + t.h * 0.74);
}
