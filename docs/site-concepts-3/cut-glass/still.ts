/**
 * "Cut glass": each card is a heavy pane with a wide bevel ground into its edge, as in a stained-glass
 * window. The pane stands off the wall, so its picture falls through it onto the plaster, low and to the right.
 * The bevel is worked out, not drawn: every point of it looks back into the scene at an angle.
 */
import { DISPLAY, canvas, el, hand, px } from '../../site-concepts-2/kit/page';
import type { SceneName } from '../kit/scenes';
import { clipTo, frame, grown, picture, wall, type Card, type Light } from '../kit/wall';

const CARDS: Card[] = [
  { name: 'cattle', x: 88, y: 104, w: 864, h: 462, s: 0.56, at: 0.5, hy: 286, size: 78, lines: 'How did a cattle\ndrive work?' },
  { name: 'chip', x: 1020, y: 104, w: 492, h: 197, s: 0.43, at: 0.69, hy: 138, size: 35, lines: 'How are\nAI chips made?' },
  { name: 'sea', x: 1020, y: 369, w: 492, h: 197, s: 0.475, at: 0.76, hy: 184, size: 35, lines: 'What lives in\nthe deep sea?' },
  { name: 'honey', x: 88, y: 634, w: 398, h: 190, s: 0.42, at: 0.76, hy: 150, size: 32, lines: 'How do\nbees make\nhoney?' },
  { name: 'aurora', x: 554, y: 634, w: 398, h: 190, s: 0.42, at: 0.74, hy: 150, size: 32, lines: 'What are\nthe northern\nlights?' },
  { name: 'volcano', x: 1020, y: 634, w: 492, h: 190, s: 0.46, at: 0.73, hy: 158, size: 35, lines: 'Why do\nvolcanoes erupt?' },
];
const TONE: Record<SceneName, string> = { cattle: '20,7,32', chip: '10,5,42', sea: '1,16,38', aurora: '2,22,20', honey: '26,11,1', volcano: '26,3,12' };

const R = 22;
const bevel = (a: Card) => (a.w > 700 ? 15 : 11);
const lift = (a: Card) => (a.live ? 1.9 : 1);

function light(a: Card): Light[] {
  const g = a.gain ?? 1;
  const k = lift(a);
  const throwIt = (dx: number, dy: number, grow: number) => (c: CanvasRenderingContext2D) => {
    const b = grown(a, grow);
    clipTo(c, b.x + dx * k, b.y + dy * k, b.w, b.h, R);
    picture(c, b, b.x + dx * k, b.y + dy * k);
  };
  return [
    // the picture itself, soft, on the plaster behind
    { name: a.name, paint: throwIt(20, 30, 1.0), gain: 0.8 * g, mix: k > 1 ? [0.2, 0.8, 0.3, 0] : [0.7, 0.35, 0.1, 0] },
    // and the colour it leaves in the air around
    { name: a.name, paint: throwIt(8, 12, 1.0), gain: 0.7 * g, mix: [0, 0.2, 0.6, 0.3] },
  ];
}

/** The ground edge: each point looks back into the picture, mirrored and squeezed. */
function edge(c: CanvasRenderingContext2D, a: Card) {
  const K = 2;
  const B = bevel(a) * (a.live ? 1.12 : 1);
  const [W, H] = [Math.ceil(a.w * K), Math.ceil(a.h * K)];
  const src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  const s = src.getContext('2d', { willReadFrequently: true })!;
  s.scale(K, K);
  s.filter = 'blur(1.5px)';
  picture(s, a, 0, 0);
  const from = s.getImageData(0, 0, W, H);
  const out = s.createImageData(W, H);
  const r = R * K;
  const b = B * K;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (x > b + r && x < W - b - r && y > b + r && y < H - b - r) continue;
      const [px_, py_] = [x + 0.5 - W / 2, y + 0.5 - H / 2];
      const [qx, qy] = [Math.abs(px_) - W / 2 + r, Math.abs(py_) - H / 2 + r];
      const round = qx > 0 && qy > 0;
      const m = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const d = r - (round ? m : Math.max(qx, qy)); // in from the edge
      if (d < -1 || d > b) continue;
      const nx = (round ? qx / m : qx > qy ? 1 : 0) * Math.sign(px_);
      const ny = (round ? qy / m : qx > qy ? 0 : 1) * Math.sign(py_);
      const u = Math.max(0, d / b);
      // how deep into the scene this point of the edge sees
      const reach = 10 * K + (1 - u) * Math.min(W, H) * 0.5;
      const to = [0, 0, 0];
      for (let q = 0; q < 3; q++) {
        const e = reach * (0.94 + q * 0.06);
        const i = Math.min(W - 1, Math.max(0, Math.round(x - nx * e)));
        const j = Math.min(H - 1, Math.max(0, Math.round(y - ny * e)));
        to[q] = from.data[(j * W + i) * 4 + q];
      }
      // light from the upper left
      const face = -(nx * 0.5 + ny * 0.86);
      const shine = face > 0 ? face * 46 : 0;
      const dark = face > 0 ? 1.45 : 1.15 + face * 0.25;
      const o = (y * W + x) * 4;
      for (let q = 0; q < 3; q++) out.data[o + q] = to[q] * dark + shine + 14;
      out.data[o + 3] = 255 * Math.min(1, d + 1);
    }
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.filter = 'none';
  s.putImageData(out, 0, 0);
  c.drawImage(src, a.x, a.y, W / K, H / K);
  // the two arrises
  const line = (inset: number, rr: number, w: number, hi: number, lo: number) => {
    const g = c.createLinearGradient(a.x, a.y, a.x + a.w * 0.5, a.y + a.h);
    g.addColorStop(0, `rgba(255,255,255,${hi})`);
    g.addColorStop(0.45, `rgba(255,255,255,${lo})`);
    g.addColorStop(1, `rgba(255,255,255,${hi * 0.55})`);
    c.strokeStyle = g;
    c.lineWidth = w;
    c.beginPath();
    c.roundRect(a.x + inset, a.y + inset, a.w - inset * 2, a.h - inset * 2, rr);
    c.stroke();
  };
  line(0.6, R - 0.6, 1.2, 0.85, 0.22);
  line(B, R - B, 1, 0.5, 0.12);
}

function pane(host: HTMLElement, c: CanvasRenderingContext2D, a: Card) {
  c.save();
  clipTo(c, a.x, a.y, a.w, a.h, R);
  picture(c, a);
  // the glass is toned where the words stand
  const f = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.w * 0.72);
  f.addColorStop(0, `rgba(${TONE[a.name]},0.86)`);
  f.addColorStop(0.5, `rgba(${TONE[a.name]},0.62)`);
  f.addColorStop(1, `rgba(${TONE[a.name]},0)`);
  c.fillStyle = f;
  c.fillRect(a.x, a.y, a.w, a.h);
  c.restore();
  edge(c, a);
  const big = a.w > 700;
  el(
    host,
    { left: px(a.x + (big ? 54 : 34)), top: px(a.y + (big ? 44 : 28)), font: `${big ? 430 : 490} ${a.size}px/${big ? 1.0 : 1.08} ${DISPLAY}`, letterSpacing: big ? '-0.026em' : '-0.012em', color: '#fffaf0', whiteSpace: 'pre' },
    a.lines,
  );
}

function build(host: HTMLElement, cards: Card[]) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  c.drawImage(wall(cards.flatMap(light)), 0, 0, 1600, 900);
  for (const a of cards) pane(host, c, a);
  frame(host);
}
export const six = (host: HTMLElement) => build(host, CARDS);
export function hover(host: HTMLElement) {
  build(host, CARDS.map((a) => (a.name === 'sea' ? { ...grown(a, 1.04, -6), live: 1, gain: 1.7 } : { ...a, gain: 0.8 })));
  hand(host, 1420, 500);
}
