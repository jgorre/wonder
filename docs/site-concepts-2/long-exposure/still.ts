/**
 * "The long exposure": the night sky turning, as a camera left open all night sees it. The shutter
 * opens when you arrive: the stars start as points, and draw their arcs for as long as you stay.
 * The cards are arches, and the pole everything turns round is the centre of the newest one.
 */
import { TAU, lerp, prng } from '../../../src/engine/draw';
import { DISPLAY, HALF, SANS, canvas, el, hand, px } from '../kit/page';
import { HZ, NOTE, QUESTIONS, grain, scene, type SceneName } from '../kit/scenes';

interface Arch {
  name: SceneName;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The picture inside: its scale, the x it is centred on, and how far down the card its horizon is. */
  s: number;
  fx: number;
  hy: number;
  size: number;
  /** The question, with the break it looks best with. */
  lines: string;
  live?: number;
  /** How round its head still is: 1 an arch, 0 a screen. */
  round?: number;
  words?: number;
}

const CREAM = '#fdf3e2';
const GLOW: Record<SceneName, string> = { cattle: '#ff8a4a', chip: '#7d62ff', bank: '#2fae86', ranch: '#d8bb62', after: '#3cc4bd', sky: '#4a9cff' };

function shape(c: CanvasRenderingContext2D, a: Arch, grow = 0) {
  const [x, y, w, h] = [a.x - grow, a.y - grow, a.w + grow * 2, a.h + grow * 2];
  const r = Math.max(0.01, (w / 2) * (a.round ?? 1));
  const b = 16 + grow;
  c.beginPath();
  c.roundRect(x, y, w, h, [r, r, b, b]);
}

/** The sky over one long exposure, turning round `pole`. `open` is how long the shutter has been open, in turns. */
function night(c: CanvasRenderingContext2D, pole: [number, number], open: number, rush = 0) {
  const g = c.createLinearGradient(0, 0, 0, 900);
  for (const [u, col] of [[0, '#040612'], [0.45, '#080d22'], [0.8, '#0f1a38'], [1, '#172747']] as const) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fillRect(0, 0, 1600, 900);
  // the Milky Way, smeared by the turning into a broad faint band
  const rand = prng(77);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [r, w, a] of [[620, 260, 0.11], [760, 150, 0.1], [1100, 300, 0.07]] as const) {
    const m = c.createRadialGradient(pole[0], pole[1], r - w, pole[0], pole[1], r + w);
    m.addColorStop(0, 'rgba(70,96,190,0)');
    m.addColorStop(0.5, `rgba(84,104,190,${a})`);
    m.addColorStop(1, 'rgba(70,96,190,0)');
    c.fillStyle = m;
    c.fillRect(0, 0, 1600, 900);
  }
  const TINT = ['214,228,255', '214,228,255', '176,204,255', '255,244,226', '255,214,168', '255,188,140'];
  const R = 1500;
  for (let i = 0; i < 2300; i++) {
    const r = Math.sqrt(rand()) * R + 3;
    const a0 = rand() * TAU;
    const bright = rand() ** 5;
    const sweep = open * TAU;
    const tint = TINT[Math.floor(rand() * TINT.length)];
    const alpha = 0.1 + bright * 0.6 + rand() * 0.1;
    const k = c.createConicGradient(a0, pole[0], pole[1]);
    k.addColorStop(0, `rgba(${tint},0)`);
    k.addColorStop(open * 0.3, `rgba(${tint},${alpha * 0.75})`);
    k.addColorStop(open, `rgba(${tint},${alpha})`);
    k.addColorStop(Math.min(1, open + 0.001), `rgba(${tint},${alpha})`);
    c.strokeStyle = k;
    c.lineWidth = 0.55 + bright * 1.5 + rand() * 0.25;
    c.beginPath();
    c.arc(pole[0], pole[1], r * (1 + rush), a0, a0 + sweep);
    c.stroke();
    if (bright > 0.3) {
      // where the star is now
      const [x, y] = [pole[0] + Math.cos(a0 + sweep) * r * (1 + rush), pole[1] + Math.sin(a0 + sweep) * r * (1 + rush)];
      const q = 1.6 + bright * 2.6;
      const s = c.createRadialGradient(x, y, 0, x, y, q);
      s.addColorStop(0, `rgba(255,255,255,${0.5 + bright * 0.5})`);
      s.addColorStop(0.25, `rgba(${tint},${0.4 * bright + 0.1})`);
      s.addColorStop(1, `rgba(${tint},0)`);
      c.fillStyle = s;
      c.fillRect(x - q, y - q, q * 2, q * 2);
    }
  }
  c.restore();
}

function card(host: HTMLElement, c: CanvasRenderingContext2D, a: Arch) {
  const live = a.live ?? 0;
  // a pool of plain night round it, and its own light on that night
  c.save();
  c.filter = 'blur(36px)';
  c.fillStyle = 'rgba(5,8,22,0.85)';
  shape(c, a, 20);
  c.fill();
  c.globalCompositeOperation = 'lighter';
  c.filter = `blur(${44 + live * 24}px)`;
  c.globalAlpha = 0.3 + live * 0.34;
  c.fillStyle = GLOW[a.name];
  shape(c, a, 2 + live * 10);
  c.fill();
  c.restore();

  c.save();
  shape(c, a);
  c.clip();
  const pic = scene(a.name, Math.min(2, Math.max(1, a.s * 2)), live);
  const left = a.x + a.w / 2 - a.fx * a.s;
  const top = a.y + a.hy - HZ * a.s;
  c.drawImage(pic, left, top, 1600 * a.s, 900 * a.s);
  if (top + 900 * a.s < a.y + a.h) {
    c.fillStyle = '#07060f';
    c.fillRect(a.x, top + 900 * a.s - 1, a.w, a.h);
  }
  // the scene's own ground goes down into the dark, and the words stand there
  const words = a.words ?? 1;
  const g = c.createLinearGradient(0, a.y + a.hy, 0, a.y + a.h);
  g.addColorStop(0, 'rgba(6,5,14,0)');
  g.addColorStop(0.42, `rgba(6,5,14,${0.62 * words})`);
  g.addColorStop(1, `rgba(6,5,14,${0.8 * words})`);
  c.fillStyle = g;
  c.fillRect(a.x, a.y + a.hy, a.w, a.h - a.hy);
  c.restore();

  // one fine line of light, and its echo: the same curves the stars are drawing
  const line = c.createLinearGradient(0, a.y, 0, a.y + a.h);
  line.addColorStop(0, `rgba(255,246,226,${0.85 + live * 0.15})`);
  line.addColorStop(0.55, 'rgba(255,246,226,0.42)');
  line.addColorStop(1, 'rgba(255,246,226,0.2)');
  c.strokeStyle = line;
  c.lineWidth = 1.4 + live * 0.8;
  shape(c, a, 0.5);
  c.stroke();
  c.globalAlpha = 0.34 + live * 0.5;
  c.lineWidth = 0.9;
  shape(c, a, 8 + live * 4);
  c.stroke();
  c.globalAlpha = 1;

  if (words > 0.01) {
    const size = a.size;
    const bottom = a.size > 40 ? a.h * 0.054 : 24;
    el(
      host,
      {
        left: px(a.x),
        width: px(a.w),
        bottom: px(900 - (a.y + a.h) + bottom),
        font: `italic ${size > 40 ? 400 : 460} ${size}px/${size > 40 ? 1.02 : 1.1} ${DISPLAY}`,
        letterSpacing: size > 40 ? '-0.018em' : '-0.004em',
        color: CREAM,
        textAlign: 'center',
        whiteSpace: 'pre-line',
        opacity: String(words),
        textShadow: '0 1px 14px rgba(5,4,12,.7)',
      },
      a.lines ?? QUESTIONS[a.name],
    );
  }
}

const centre = (a: Arch): [number, number] => [a.x + a.w / 2, a.y + a.w / 2];
const BIG = { name: 'cattle', s: 0.85, fx: 1030, lines: 'How did a cattle\ndrive work?' } as const;
const ONE: Arch = { ...BIG, x: 530, y: 98, w: 540, h: 724, hy: 396, size: 66 };
const FEATURE: Arch = { ...BIG, x: 88, y: 112, w: 478, h: 696, hy: 388, s: 0.8, size: 58 };
const SMALL = { w: 252, h: 326, hy: 186, size: 26 };
const REST: Arch[] = [
  { ...SMALL, name: 'chip', x: 660, y: 112, s: 0.4, fx: 800, lines: 'How are\nAI chips made?' },
  { ...SMALL, name: 'bank', x: 960, y: 112, s: 0.5, fx: 808, lines: 'How does\na bank work?' },
  { ...SMALL, name: 'ranch', x: 1260, y: 112, s: 0.46, fx: 850, lines: 'How does a ranch\nmake money?' },
  { ...SMALL, name: 'after', x: 810, y: 482, s: 0.43, fx: 800, lines: 'Where do chips go\nafter the factory?' },
  { ...SMALL, name: 'sky', x: 1110, y: 482, s: 0.42, fx: 770, lines: 'Why is\nthe sky blue?' },
];

/** Plain night under the small print, so no star runs through it. */
function quiet(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  c.save();
  c.filter = 'blur(14px)';
  c.fillStyle = 'rgba(8,13,34,0.78)';
  c.fillRect(x - 12, y - 12, w + 24, 24);
  c.restore();
}

function frame(host: HTMLElement, alone: boolean, ink = 1) {
  el(host, { left: px(alone ? 0 : 88), width: px(alone ? 1600 : 400), top: '40px', textAlign: alone ? 'center' : 'left', font: `500 27px/1 ${DISPLAY}`, color: CREAM, opacity: String(ink), letterSpacing: '-0.005em' }, 'iWonder');
  el(host, { left: px(alone ? 0 : 88), width: px(alone ? 1600 : 700), top: '850px', textAlign: alone ? 'center' : 'left', font: `450 14px/1 ${SANS}`, color: '#b3bddb', opacity: String(ink), textShadow: '0 0 8px #0a1124, 0 0 8px #0a1124' }, NOTE);
}

function wall(host: HTMLElement, cards: Arch[], pole: [number, number], open = 0.085) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  night(c, pole, open);
  grain(c);
  for (const a of cards) card(host, c, a);
  const alone = cards.length === 1;
  quiet(c, alone ? 750 : 88, 55, 100);
  quiet(c, alone ? 628 : 88, 857, 345);
  frame(host, alone);
}

export const one = (host: HTMLElement) => wall(host, [ONE], centre(ONE));
export const six = (host: HTMLElement) => wall(host, [FEATURE, ...REST], centre(FEATURE));
export function hover(host: HTMLElement) {
  const up = (a: Arch): Arch => ({ ...a, x: a.x - 7, y: a.y - 10, w: a.w + 14, h: a.h + 16, hy: a.hy + 8, s: a.s * 1.06, size: 27, live: 1 });
  wall(host, [FEATURE, ...REST.map((a) => (a.name === 'bank' ? up(a) : a))], centre(FEATURE), 0.1);
  hand(host, 1140, 320);
}

/** Half way in: the arch is opening into a screen, its picture on the way to exactly where shot 1.1 has it. */
export function expand(host: HTMLElement) {
  const u = HALF;
  const a = FEATURE;
  const [, c] = canvas(host, 0, 0, 1600, 900);
  // the opening goes to the edges of the screen; the picture inside to its own place
  const mid = lerp(a.x + a.w / 2, 800, u);
  const w = lerp(a.w, 1600, u);
  const y = lerp(a.y, 0, u);
  const h = lerp(a.h, 912, u);
  const s = lerp(a.s, 1, u);
  const left = lerp(a.x + a.w / 2 - a.fx * a.s, 0, u);
  const top = lerp(a.y + a.hy - HZ * a.s, 0, u);
  const open: Arch = { ...a, x: mid - w / 2, y, w, h, s, fx: (mid - left) / s, hy: top + HZ * s - y, round: 0.62, words: 0.28, live: 0.5, size: 66 };
  const pole: [number, number] = [mid, y + w / 2 * 0.62];
  night(c, pole, 0.17, 0.35);
  const nowhere = document.createElement('div');
  for (const r of REST) {
    // the others are carried outward with the stars, and go down into the night
    const k = 0.84;
    card(nowhere, c, { ...r, x: r.x + r.w * (1 - k) * 0.5 + 150, y: r.y + r.h * (1 - k) * 0.5, w: r.w * k, h: r.h * k, s: r.s * k, hy: r.hy * k, size: 22 });
  }
  c.fillStyle = 'rgba(5,8,24,0.66)';
  c.fillRect(0, 0, 1600, 900);
  grain(c);
  card(host, c, open);
}
