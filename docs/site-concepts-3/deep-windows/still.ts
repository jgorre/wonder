/**
 * "Deep windows": the cards are not on the wall, they are openings in it. The wall is thick, the worlds are
 * behind it, and their light comes through, lights the sides of each opening, and falls in long pools on a dark floor.
 */
import { DISPLAY, canvas, el, hand, px } from '../../site-concepts-2/kit/page';
import { clipTo, frame, picture, wall, type Card, type Light } from '../kit/wall';

const SILL = 606;
const FLOOR = 652;
const R = 18;
const tall = (name: Card['name'], lines: string, s: number, hy: number, more: Partial<Card> = {}): Card => ({ name, x: 0, y: 150, w: 166, h: SILL - 150, s, at: 0.5, hy, size: 24.5, lines, ...more });
const CARDS: Card[] = [
  tall('chip', 'How are\nAI chips\nmade?', 0.56, 290),
  tall('sea', 'What lives\nin the\ndeep sea?', 0.62, 262),
  { name: 'cattle', x: 0, y: 92, w: 434, h: SILL - 92, s: 0.62, fx: 985, at: 0.5, hy: 276, size: 54, lines: 'How did a cattle\ndrive work?' },
  tall('honey', 'How do\nbees make\nhoney?', 0.6, 268),
  tall('aurora', 'What are\nthe northern\nlights?', 0.6, 296),
  tall('volcano', 'Why do\nvolcanoes\nerupt?', 0.6, 294),
];
/** Where you stand: everything behind the wall shrinks towards this point. */
const EYE = [800, 400];
const DEPTH = 0.968;

function place(cards: Card[]): Card[] {
  const gap = (1424 - cards.reduce((s, a) => s + a.w, 0)) / (cards.length - 1);
  let x = 88;
  return cards.map((a) => {
    const b = { ...a, x };
    x += a.w + gap;
    return b;
  });
}
/** The scene's own rectangle, seen through the thickness of the wall. */
const behind = (a: Card): Card => ({ ...a, x: EYE[0] + (a.x - EYE[0]) * DEPTH, y: EYE[1] + (a.y - EYE[1]) * DEPTH, w: a.w * DEPTH, h: a.h * DEPTH, s: a.s * DEPTH, hy: a.hy * DEPTH });

/** Light through the window, lying on the floor: its foot nearest the wall, its head farthest out. */
function pool(a: Card) {
  const one = document.createElement('canvas');
  one.width = Math.round(a.w);
  one.height = Math.round(a.h);
  const q = one.getContext('2d')!;
  clipTo(q, 0, 0, a.w, a.h, R);
  picture(q, a, 0, 0);
  const reach = (a.live ? 1.25 : 1) * (a.h > 480 ? 250 : 222);
  return (c: CanvasRenderingContext2D) => {
    for (let i = 0; i < reach; i += 2) {
      const v = i / reach;
      // the near part of the floor is seen more steeply: the picture stretches as it comes
      const sy = (1 - v ** 0.85) * 0.7 * one.height;
      const k = 1 + v * 0.34;
      const cx = a.x + a.w / 2 + (a.x + a.w / 2 - 800) * v * 0.1;
      c.globalAlpha = (1 - v) ** 1.1 * Math.min(1, i / 8 + 0.3);
      c.drawImage(one, 0, Math.max(0, sy - 3), one.width, 4, cx - (a.w * k) / 2, FLOOR + i, a.w * k, 2.4);
    }
  };
}
function light(a: Card): Light[] {
  const g = a.gain ?? 1;
  const open = (c: CanvasRenderingContext2D) => {
    clipTo(c, a.x, a.y, a.w, a.h, R);
    picture(c, a);
  };
  const p = pool(a);
  return [
    { name: a.name, paint: p, gain: 1.25 * g, mix: [0.85, 0.3, 0.14, 0.06] },
    { name: a.name, paint: open, gain: 0.5 * g, mix: [0, 0.3, 0.6, 0.28] },
  ];
}

function opening(host: HTMLElement, c: CanvasRenderingContext2D, a: Card) {
  const b = behind(a);
  c.save();
  clipTo(c, a.x, a.y, a.w, a.h, R);
  // the sides of the opening: stone, lit by the scene beside it
  c.fillStyle = '#0b0912';
  c.fillRect(a.x, a.y, a.w, a.h);
  c.save();
  c.filter = 'blur(9px) saturate(1.25) brightness(1.15)';
  c.globalAlpha = 0.8;
  const wide = { ...b, x: b.x - 26, w: b.w + 52 };
  picture(c, { ...wide, s: b.s * 1.12, hy: b.hy });
  c.restore();
  const side = (x0: number, x1: number) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(6,4,12,0.72)');
    g.addColorStop(1, 'rgba(6,4,12,0.12)');
    c.fillStyle = g;
    c.fillRect(Math.min(x0, x1), a.y, Math.abs(x1 - x0), a.h);
  };
  if (b.x > a.x) side(a.x, b.x);
  if (b.x + b.w < a.x + a.w) side(a.x + a.w, b.x + b.w);
  // the sill catches the most light
  const sg = c.createLinearGradient(0, b.y + b.h, 0, a.y + a.h);
  sg.addColorStop(0, 'rgba(255,240,225,0.22)');
  sg.addColorStop(1, 'rgba(255,240,225,0.05)');
  c.fillStyle = sg;
  c.fillRect(a.x, b.y + b.h, a.w, 30);
  // the world behind
  c.save();
  clipTo(c, b.x, b.y, b.w, b.h, R * 0.9);
  c.fillStyle = '#05030a';
  c.fillRect(b.x, b.y, b.w, b.h);
  picture(c, b);
  // the scene's ground goes down into the dark, and the words stand there
  const top = b.y + b.h * (a.w > 300 ? 0.6 : 0.62);
  const f = c.createLinearGradient(0, top, 0, b.y + b.h);
  f.addColorStop(0, 'rgba(5,3,10,0)');
  f.addColorStop(0.34, 'rgba(5,3,10,0.78)');
  f.addColorStop(1, 'rgba(5,3,10,0.94)');
  c.fillStyle = f;
  c.fillRect(b.x, top, b.w, b.h);
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,0.5)';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(b.x, b.y, b.w, b.h, R * 0.9);
  c.stroke();
  c.restore();
  // the worn edge of the wall
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a.live ? 0.9 : 0.55;
  c.filter = 'blur(0.4px) saturate(1.2) brightness(1.3)';
  const ring = document.createElement('canvas');
  ring.width = 3200;
  ring.height = 1800;
  const q = ring.getContext('2d')!;
  q.scale(2, 2);
  q.lineWidth = 1.6;
  q.beginPath();
  q.roundRect(a.x, a.y, a.w, a.h, R);
  q.stroke();
  q.globalCompositeOperation = 'source-in';
  q.filter = 'blur(14px)';
  picture(q, a);
  c.drawImage(ring, 0, 0, 1600, 900);
  c.restore();
  const big = a.w > 300;
  const x0 = Math.max(a.x, b.x);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  el(
    host,
    { left: px(x0), width: px(x1 - x0), bottom: px(900 - (b.y + b.h) + (big ? 34 : 22)), textAlign: 'center', font: `${big ? 430 : 500} ${a.size}px/${big ? 1.02 : 1.1} ${DISPLAY}`, letterSpacing: big ? '-0.022em' : '-0.012em', color: '#fff8ec', whiteSpace: 'pre' },
    a.lines,
  );
}

function build(host: HTMLElement, cards: Card[]) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  const placed = place(cards);
  c.drawImage(wall(placed.flatMap(light), FLOOR), 0, 0, 1600, 900);
  for (const a of placed) opening(host, c, a);
  frame(host);
}
export const six = (host: HTMLElement) => build(host, CARDS);
/** A window cannot come towards you, so it opens wider, and the others make room. */
export function hover(host: HTMLElement) {
  build(host, CARDS.map((a) => (a.name === 'aurora' ? { ...a, y: 126, h: SILL - 126, hy: 318, w: 252, size: 32, live: 1, gain: 1.7 } : { ...a, w: a.w > 300 ? a.w - 48 : a.w - 10, size: a.w > 300 ? 48 : 24, gain: 0.78 })));
  hand(host, 1270, 372);
}
