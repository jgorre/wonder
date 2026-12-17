/**
 * "Paper ground": a landscape of cut paper, sheet under sheet, going down from warm white to the
 * blue of deep evening. The cards are what raises it: every topic stands on its own high ground,
 * and between them the land falls away. Each card is a paper theatre: a box with the living scene
 * at the back of it, hills of paper in front, and the question printed on the nearest one.
 */
import { TAU, clamp, ease, hexMix, lerp, prng } from '../../../src/engine/draw';
import { DISPLAY, DPR, HALF, SANS, canvas, el, hand, px } from '../kit/page';
import { HZ, NOTE, QUESTIONS, scene, type SceneName } from '../kit/scenes';

interface Box {
  name: SceneName;
  x: number;
  y: number;
  w: number;
  h: number;
  s: number;
  fx: number;
  /** How far down the card the horizon is, and where the nearest sheet begins. */
  hy: number;
  lip: number;
  size: number;
  lines: string;
  live?: number;
  /** How far the theatre has opened: the near sheets go past you first. */
  open?: number;
  words?: number;
}

type Rect = [x: number, y: number, w: number, h: number];
/** Each topic's paper: the sheet the question is printed on, the two behind it, and the ink. */
const PAPER: Record<SceneName, [sheet: string, mid: string, far: string, ink: string]> = {
  cattle: ['#ffcf94', '#e8743f', '#97304a', '#34102a'],
  chip: ['#d3c9ff', '#8470ee', '#3f2aa8', '#1b0f55'],
  bank: ['#c4e6c9', '#4aa17c', '#14594a', '#06301f'],
  ranch: ['#f2e3a6', '#b5a351', '#5c6533', '#2a2a10'],
  after: ['#b3e6e0', '#3fa3a3', '#0f5560', '#05303a'],
  sky: ['#cbe6ff', '#68aef5', '#2566c4', '#0b2b60'],
};
const LAND = ['#fbf6ea', '#f4eedd', '#e6e8d8', '#d0dfd5', '#b3d2d0', '#92c0c8', '#70a9bb', '#518eab', '#3a7298', '#2a5782', '#1f3f69', '#182c50'];

const W = 1600 * DPR;
const H = 900 * DPR;

let tooth: HTMLCanvasElement | null = null;
/** The tooth of the paper: fine fibres and grain. */
function paper(c: CanvasRenderingContext2D) {
  if (!tooth) {
    tooth = document.createElement('canvas');
    tooth.width = W;
    tooth.height = H;
    const q = tooth.getContext('2d')!;
    const im = q.createImageData(W, H);
    const r = prng(5);
    let last = 0;
    for (let i = 0; i < im.data.length; i += 4) {
      last = last * 0.55 + (r() - 0.5);
      im.data[i] = im.data[i + 1] = im.data[i + 2] = last > 0 ? 255 : 40;
      im.data[i + 3] = Math.abs(last) * 20;
    }
    q.putImageData(im, 0, 0);
  }
  c.globalAlpha = 0.6;
  c.drawImage(tooth, 0, 0, 1600, 900);
  c.globalAlpha = 1;
}

/** The land: how deep it is at every point, cut into sheets. `high` are the places that raise it. */
function land(c: CanvasRenderingContext2D, high: Rect[], fall = 150, zoom = 1, at: [number, number] = [800, 450]) {
  const rand = prng(31);
  const waves = Array.from({ length: 9 }, (_, i) => {
    const k = TAU / (260 + i * 95);
    const dir = rand() * TAU;
    return [Math.cos(dir) * k, Math.sin(dir) * k, rand() * TAU, 0.6 + i * 0.12] as const;
  });
  const total = waves.reduce((a, w) => a + w[3], 0);
  const depth = new Float32Array(W * H);
  const N = LAND.length;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = at[0] + (i / DPR - at[0]) / zoom;
      const y = at[1] + (j / DPR - at[1]) / zoom;
      let n = 0;
      for (const [kx, ky, ph, a] of waves) n += Math.sin(kx * x + ky * y + ph) * a;
      n = (n / total) * 1.9;
      // the distance to the nearest high ground, rounded where two of them meet
      let sum = 0;
      for (const [rx, ry, rw, rh] of high) {
        const dx = Math.max(rx - x, 0, x - rx - rw);
        const dy = Math.max(ry - y, 0, y - ry - rh);
        sum += Math.exp(-Math.hypot(dx, dy) / 10);
      }
      const d = Math.max(0, -10 * Math.log(Math.min(1, sum)) - 5);
      const t = N * (1 - Math.exp(-d / fall)) * (1.12 + n * 0.75 * ease.sine(clamp((d - 14) / 150)));
      depth[j * W + i] = t * Math.min(1, d / 10);
    }
  const sheet = document.createElement('canvas');
  sheet.width = W;
  sheet.height = H;
  const q = sheet.getContext('2d')!;
  c.fillStyle = LAND[N - 1];
  c.fillRect(0, 0, 1600, 900);
  for (let l = N - 2; l >= 0; l--) {
    const im = q.createImageData(W, H);
    const n = parseInt(LAND[l].slice(1), 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    for (let j = 1; j < H - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        const p = j * W + i;
        const over = l + 0.9 - depth[p];
        if (over < -0.5) continue;
        const gx = (depth[p + 1] - depth[p - 1]) / 2;
        const gy = (depth[p + W] - depth[p - W]) / 2;
        const g = Math.hypot(gx, gy) + 1e-5;
        const far = over / g;
        const a = clamp(far + 0.5);
        if (a <= 0) continue;
        // the cut edge: it catches the light on the side that faces it
        const edge = far < 2.6 ? clamp(1 - far / 2.6) * ((gx + gy * 1.3) / g) : 0;
        const e = edge < 0 ? -edge * 46 : -edge * 20;
        im.data[p * 4] = rgb[0] + e;
        im.data[p * 4 + 1] = rgb[1] + e;
        im.data[p * 4 + 2] = rgb[2] + e;
        im.data[p * 4 + 3] = a * 255;
      }
    // (the outermost pixels have no neighbours: they copy them)
    q.putImageData(im, 0, 0);
    c.save();
    const dark = l < 5 ? '40,52,72' : '6,16,48';
    c.shadowColor = `rgba(${dark},0.34)`;
    c.shadowBlur = 15 * DPR;
    c.shadowOffsetX = 5 * DPR;
    c.shadowOffsetY = 8 * DPR;
    c.drawImage(sheet, -1, -1, 1602, 902);
    c.shadowColor = `rgba(${dark},0.3)`;
    c.shadowBlur = 3 * DPR;
    c.shadowOffsetX = 1 * DPR;
    c.shadowOffsetY = 1.6 * DPR;
    c.drawImage(sheet, -1, -1, 1602, 902);
    c.restore();
  }
}

/** One sheet's shade on what is behind it. */
function cast(c: CanvasRenderingContext2D, a: number, blur: number, y: number, x = 0) {
  c.shadowColor = `rgba(28,8,30,${a})`;
  c.shadowBlur = blur * DPR;
  c.shadowOffsetX = x * DPR;
  c.shadowOffsetY = y * DPR;
}

function theatre(host: HTMLElement, c: CanvasRenderingContext2D, a: Box) {
  const [sheet, mid, far, ink] = PAPER[a.name];
  const live = a.live ?? 0;
  const open = a.open ?? 0;
  const big = a.size > 40;
  const u = big ? 1.5 : 1;
  const round = 20 * u;
  const { x, y, w, h } = a;
  // the box itself, standing on its ground
  c.save();
  cast(c, 0.3 + live * 0.06, 26 + live * 26, 16 + live * 16, 9 + live * 7);
  c.fillStyle = sheet;
  c.beginPath();
  c.roundRect(x, y, w, h, round);
  c.fill();
  cast(c, 0.34, 4, 2, 1);
  c.fill();
  c.restore();

  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, round);
  c.clip();
  // the frame's sheets, each cut a little smaller than the one in front, down to the scene
  const step = (7 + live * 2) * u * (1 + open * 0.6);
  const first = 11 * u * (1 - open * 0.4);
  const cut = (i: number) => {
    const m = first + step * i;
    c.beginPath();
    c.roundRect(x + m, y + m, w - 2 * m, h - 2 * m, Math.max(3, round - m * 0.62));
  };
  const sheets = [mid, far];
  sheets.forEach((col, i) => {
    cut(i);
    c.fillStyle = col;
    c.fill();
  });
  c.save();
  cut(2);
  c.clip();
  const pic = scene(a.name, Math.min(2, Math.max(1, a.s * 2)), live);
  c.drawImage(pic, x + w / 2 - a.fx * a.s, y + a.hy - HZ * a.s, 1600 * a.s, 900 * a.s);
  c.restore();
  // what each of them throws on the one behind: the dark just inside every cut
  for (let i = 2; i >= 0; i--) {
    c.save();
    cut(i);
    c.clip();
    cast(c, i === 2 ? 0.75 : 0.5, (i === 2 ? 13 : 8) * u, 5 * u, 3 * u);
    const m = first + step * i;
    c.fillStyle = i === 0 ? sheet : sheets[i - 1];
    c.beginPath();
    c.rect(x - 90, y - 90, w + 180, h + 180);
    c.roundRect(x + m, y + m, w - 2 * m, h - 2 * m, Math.max(3, round - m * 0.62));
    c.fill('evenodd');
    c.restore();
  }
  // the hills in front of it; the nearest carries the question
  const seed = a.name.length * 1.7 + a.name.charCodeAt(0);
  const hill = (top: number, amp: number, ph: number, col: string, inset: number, shade: number) => {
    c.save();
    c.beginPath();
    c.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(3, round - inset * 0.62));
    c.clip();
    c.beginPath();
    c.moveTo(x - 20, y + h + 40);
    for (let i = 0; i <= 80; i++) {
      const q = i / 80;
      c.lineTo(x - 20 + (w + 40) * q, y + top + Math.sin(q * 4.1 + ph) * amp + Math.sin(q * 8.7 + ph * 2.3) * amp * 0.3);
    }
    c.lineTo(x + w + 20, y + h + 40);
    c.closePath();
    cast(c, shade, 11 * u, -5 * u, 2);
    c.fillStyle = col;
    c.fill();
    cast(c, shade * 0.7, 2, -1);
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 1.1;
    c.stroke();
    c.restore();
  };
  const drop = open * h * 0.62 + live * 7;
  hill(a.lip - 21 * u + drop * 0.62, 7 * u, seed, far, first + step * 1.4, 0.45);
  hill(a.lip - 10 * u + drop * 0.8, 7 * u, seed + 1.9, hexMix(mid, sheet, 0.12), first + step * 0.6, 0.42);
  hill(a.lip + drop, 6 * u, seed + 4, sheet, 0, 0.4);
  c.restore();
  // the outer edge of the box catches the light
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 1.1;
  c.beginPath();
  c.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, round);
  c.stroke();

  // (the words go wherever their sheet goes, and no further than the box)
  const within = el(host, { left: px(x), top: px(y), width: px(w), height: px(h), overflow: 'hidden', borderRadius: px(round) });
  el(
    within,
    {
      left: px(26 * u),
      top: px(a.lip + 19 * u + drop),
      font: `${big ? 560 : 600} ${a.size}px/${big ? 0.98 : 1.04} ${DISPLAY}`,
      letterSpacing: big ? '-0.03em' : '-0.016em',
      color: ink,
      whiteSpace: 'pre',
      opacity: String(a.words ?? 1),
    },
    a.lines ?? QUESTIONS[a.name],
  );
}

const ONE: Box = { name: 'cattle', x: 440, y: 118, w: 720, h: 640, s: 0.62, fx: 930, hy: 326, lip: 456, size: 78, lines: 'How did a cattle\ndrive work?' };
const FEATURE: Box = { name: 'cattle', x: 515, y: 104, w: 570, h: 494, s: 0.46, fx: 930, hy: 238, lip: 346, size: 58, lines: 'How did a cattle\ndrive work?' };
const SIDE = { w: 346, h: 334, size: 32, lip: 224 };
const REST: Box[] = [
  { ...SIDE, name: 'chip', x: 88, y: 112, s: 0.34, fx: 800, hy: 152, lines: 'How are\nAI chips made?' },
  { ...SIDE, name: 'bank', x: 88, y: 500, s: 0.5, fx: 806, hy: 180, lines: 'How does\na bank work?' },
  { ...SIDE, name: 'sky', x: 1166, y: 112, s: 0.38, fx: 760, hy: 186, lines: 'Why is\nthe sky blue?' },
  { ...SIDE, name: 'ranch', x: 1166, y: 500, s: 0.4, fx: 850, hy: 180, lines: 'How does a ranch\nmake money?' },
  { name: 'after', x: 515, y: 648, w: 570, h: 186, s: 0.35, fx: 800, hy: 122, lip: 122, size: 32, lines: 'Where do chips go after the factory?' },
];
const rect = (b: Box, m = 0): Rect => [b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m];

function frame(host: HTMLElement, alone: boolean) {
  el(host, { left: '0', width: '1600px', textAlign: 'center', top: alone ? '44px' : '38px', font: `600 28px/1 ${DISPLAY}`, color: '#1c2b48', letterSpacing: '-0.012em' }, 'iWonder');
  el(host, { left: '0', width: '1600px', textAlign: 'center', top: '861px', font: `500 14px/1 ${SANS}`, color: '#33476a' }, NOTE);
}
/** The name and the small print stand on high ground too. */
const PRINT: Rect[] = [
  [735, 30, 130, 44],
  [615, 856, 370, 24],
];

function wall(host: HTMLElement, cards: Box[]) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  land(c, [...cards.map((b) => rect(b, b.live ? 2 : 0)), ...PRINT], cards.length === 1 ? 150 : 90);
  for (const b of cards) theatre(host, c, b);
  paper(c);
  frame(host, cards.length === 1);
}

export const one = (host: HTMLElement) => wall(host, [ONE]);
export const six = (host: HTMLElement) => wall(host, [FEATURE, ...REST]);
export function hover(host: HTMLElement) {
  const g = 1.04;
  const up = (b: Box): Box => ({ ...b, x: b.x - (b.w * (g - 1)) / 2, y: b.y - (b.h * (g - 1)) / 2 - 6, w: b.w * g, h: b.h * g, s: b.s * g, hy: b.hy * g, lip: b.lip * g, size: b.size * g, live: 1 });
  wall(host, [FEATURE, ...REST.map((b) => (b.name === 'ranch' ? up(b) : b))]);
  hand(host, 1430, 668);
}

/** Half way in: the near sheets have gone past, the box's frame is leaving the screen, the scene is arriving. */
export function expand(host: HTMLElement) {
  const t = HALF;
  const a = FEATURE;
  const left = lerp(a.x + a.w / 2 - a.fx * a.s, 0, t);
  const top = lerp(a.y + a.hy - HZ * a.s, 0, t);
  const s = lerp(a.s, 1, t);
  const [x, y, w, h] = [lerp(a.x, -60, t), lerp(a.y, -60, t), lerp(a.w, 1720, t), lerp(a.h, 1020, t)];
  const [, c] = canvas(host, 0, 0, 1600, 900);
  const zoom = 1.5;
  const at: [number, number] = [800, 320];
  const out = (b: Box): Box => ({ ...b, x: at[0] + (b.x - at[0]) * zoom, y: at[1] + (b.y - at[1]) * zoom, w: b.w * zoom, h: b.h * zoom, s: b.s * zoom, hy: b.hy * zoom, lip: b.lip * zoom, size: b.size * zoom, words: 0.3 });
  land(c, [FEATURE, ...REST].map((b) => rect(b)), 90, zoom, at);
  for (const b of REST) theatre(host, c, out(b));
  paper(c);
  // and the light goes down on everything but this
  c.fillStyle = 'rgba(14,12,36,0.62)';
  c.fillRect(0, 0, 1600, 900);
  theatre(host, c, { ...a, x, y, w, h, s, fx: (x + w / 2 - left) / s, hy: top + HZ * s - y, lip: h * 0.63, size: 92, open: 0.36, words: 0.75 });
}
