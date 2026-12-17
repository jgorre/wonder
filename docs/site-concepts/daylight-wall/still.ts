/**
 * "The daylight wall": a real wall. Pale plaster in morning light, a hand's breadth thick, with
 * windows cut through it; behind each, a film already running. The questions are lettered on the
 * plaster, as a museum letters its walls. Opening a topic is walking through its window.
 *
 * Everything is placed in one space and seen by one camera, so the still of the walk is a true one.
 */
import { prng } from '../../../src/engine/draw';
import { DISPLAY, DPR, HALF, SANS, canvas, el, px } from '../kit/page';
import { NOTE, QUESTIONS, lerp, scene, type SceneName } from '../kit/scenes';

const INK = '#2a1f1a';
const F = 1600;
/** How thick the wall is. */
const THICK = 118;

interface Cam {
  x: number;
  y: number;
  z: number;
}
interface Window {
  name: SceneName;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where in its picture it looks: the middle, and how much of the picture's height it takes. */
  look?: [x: number, y: number, h: number];
  size: number;
  text: [x: number, y: number, w: number, align?: string];
  /** The question with other line breaks than its own. */
  lines?: string;
}
type Box = [x0: number, y0: number, x1: number, y1: number];

const see = (cam: Cam, x: number, y: number, z: number): [number, number] => {
  const s = F / (F + z - cam.z);
  return [800 + (x - cam.x) * s, 450 + (y - cam.y) * s];
};

let plaster: HTMLCanvasElement | null = null;
/** Plaster: the long, faint marks of a float, and a fine grain. Laid over the wall's light. */
function texture() {
  if (plaster) return plaster;
  plaster = document.createElement('canvas');
  plaster.width = 3200;
  plaster.height = 1800;
  const c = plaster.getContext('2d')!;
  const rand = prng(17);
  for (let i = 0; i < 900; i++) {
    const [x, y, r] = [rand() * 3200, rand() * 1800, 60 + rand() * 240];
    const up = rand() < 0.5;
    c.save();
    c.translate(x, y);
    c.rotate((rand() - 0.5) * 2.4);
    c.scale(1, 0.1 + rand() * 0.2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, up ? 'rgba(255,251,242,0.07)' : 'rgba(110,86,70,0.018)');
    g.addColorStop(1, up ? 'rgba(255,251,242,0)' : 'rgba(110,86,70,0)');
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
  const grain = document.createElement('canvas');
  grain.width = 3200;
  grain.height = 1800;
  const q = grain.getContext('2d')!;
  const im = q.createImageData(3200, 1800);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = rand() - 0.5;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = n > 0 ? 255 : 60;
    im.data[i + 3] = Math.abs(n) * 22;
  }
  q.putImageData(im, 0, 0);
  c.drawImage(grain, 0, 0);
  return plaster;
}

function quad(c: CanvasRenderingContext2D, p: [number, number][]) {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

function wall(host: HTMLElement, windows: Window[], cam: Cam, dusk = 0) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  const wallS = F / (F - cam.z);
  // the wall, in light from the upper left
  const g = c.createLinearGradient(0, 0, 1600, 900);
  g.addColorStop(0, '#f6f0e5');
  g.addColorStop(0.45, '#ece3d5');
  g.addColorStop(1, '#d3c7b7');
  c.fillStyle = g;
  c.fillRect(0, 0, 1600, 900);
  const [tx, ty] = see(cam, 0, 0, 0);
  c.drawImage(texture(), tx, ty, 1600 * wallS, 900 * wallS);

  for (const w of windows) {
    const [x0, y0] = see(cam, w.x, w.y, 0);
    const [x1, y1] = see(cam, w.x + w.w, w.y + w.h, 0);
    const [X0, Y0] = see(cam, w.x, w.y, THICK);
    const [X1, Y1] = see(cam, w.x + w.w, w.y + w.h, THICK);
    if (x1 < -80 || x0 > 1680 || y1 < -80 || y0 > 980) continue;
    const front: Box = [x0, y0, x1, y1];
    const S = (X1 - X0) / 1600;
    const pic = scene(w.name, Math.min(DPR, Math.max(0.5, S * DPR * (w.look ? 900 / w.look[2] : 1))));
    const k = pic.width / 1600;
    // the part of the picture this window looks at, filling the opening
    const aspect = w.w / w.h;
    const [lx, ly, lh] = w.look ?? [800, 450, 900];
    const src: [number, number, number, number] = [(lx - (lh * aspect) / 2) * k, (ly - lh / 2) * k, lh * aspect * k, lh * k];

    // its light on the plaster round it: only a colour, the wall stays as bright as it was
    c.save();
    c.globalCompositeOperation = 'color';
    c.globalAlpha = 0.34;
    c.filter = `blur(${30 * DPR * wallS}px) saturate(1.3)`;
    c.drawImage(pic, ...src, x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
    c.restore();
    // and the soft shade where the wall turns in to it
    c.save();
    c.shadowColor = 'rgba(92,66,52,0.5)';
    c.shadowBlur = 16 * DPR * wallS;
    c.shadowOffsetY = 3 * DPR * wallS;
    c.fillStyle = '#8d7c6d';
    c.fillRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
    c.restore();

    c.save();
    c.beginPath();
    c.roundRect(front[0], front[1], front[2] - front[0], front[3] - front[1], 2.5);
    c.clip();
    // the cut through the wall: four faces, the sill lightest, the head darkest
    const faces: [string, string, [number, number][], [number, number, number, number]][] = [
      ['#b3a493', '#8d7c6d', [[x0, y0], [x1, y0], [X1, Y0], [X0, Y0]], [0, y0, 0, Y0]],
      ['#fbf5ea', '#dccdbb', [[x0, y1], [x1, y1], [X1, Y1], [X0, Y1]], [0, y1, 0, Y1]],
      ['#c9bbaa', '#a39281', [[x0, y0], [x0, y1], [X0, Y1], [X0, Y0]], [x0, 0, X0, 0]],
      ['#f1e8da', '#cdbdab', [[x1, y0], [x1, y1], [X1, Y1], [X1, Y0]], [x1, 0, X1, 0]],
    ];
    for (const [near, far, pts, dir] of faces) {
      const f = c.createLinearGradient(...dir);
      f.addColorStop(0, near);
      f.addColorStop(1, far);
      c.fillStyle = f;
      quad(c, pts);
      c.fill();
    }
    // the film's light lying on those faces, as it would on white plaster: its edge, drawn out to the front
    for (const [mode, alpha, sat] of [['color', 0.66, 1.1], ['multiply', 0.34, 1], ['soft-light', 0.5, 1.2]] as const) {
      c.save();
      c.globalCompositeOperation = mode;
      c.globalAlpha = alpha;
      c.filter = `blur(${(w.w < 300 ? 30 : 13) * DPR * wallS}px) saturate(${sat}) brightness(1.5)`;
      c.drawImage(pic, ...src, X0 - 44 * wallS, Y0 - 34 * wallS, X1 - X0 + 88 * wallS, Y1 - Y0 + 68 * wallS);
      c.restore();
    }
    // where two faces meet
    c.strokeStyle = 'rgba(60,38,34,0.22)';
    c.lineWidth = 1 * wallS;
    for (const [p, q, r, s] of [[x0, y0, X0, Y0], [x1, y0, X1, Y0], [x1, y1, X1, Y1], [x0, y1, X0, Y1]]) {
      c.beginPath();
      c.moveTo(p, q);
      c.lineTo(r, s);
      c.stroke();
    }
    // the picture
    c.drawImage(pic, ...src, X0, Y0, X1 - X0, Y1 - Y0);
    c.strokeStyle = 'rgba(20,10,14,0.55)';
    c.lineWidth = 1.2 * wallS;
    c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    c.restore();
    // the edge of the cut catches the morning
    c.strokeStyle = 'rgba(255,252,244,0.75)';
    c.lineWidth = 0.8 * wallS;
    c.beginPath();
    c.moveTo(x0 - 0.5, y1 + 0.8);
    c.lineTo(x1 + 0.8, y1 + 0.8);
    c.lineTo(x1 + 0.8, y0);
    c.stroke();
  }
  if (dusk > 0) {
    // the eye adapts to the film: the room goes down around it
    const w = windows[0];
    const [x0, y0] = see(cam, w.x, w.y, 0);
    const [x1, y1] = see(cam, w.x + w.w, w.y + w.h, 0);
    c.save();
    c.beginPath();
    c.rect(0, 0, 1600, 900);
    c.rect(x0, y0, x1 - x0, y1 - y0);
    c.clip('evenodd');
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = `rgba(62,34,48,${dusk})`;
    c.fillRect(0, 0, 1600, 900);
    c.restore();
  }
  for (const w of windows) {
    const [x, y, width, align] = w.text;
    const [sx, sy] = see(cam, x, y, 0);
    el(
      host,
      {
        left: px(sx),
        top: px(sy),
        width: px(width),
        transform: `scale(${wallS})`,
        transformOrigin: '0 0',
        font: `${w.size > 40 ? 400 : 440} ${w.size}px/${w.size > 40 ? 1.03 : 1.12} ${DISPLAY}`,
        letterSpacing: w.size > 40 ? '-0.022em' : '-0.01em',
        color: INK,
        textAlign: align ?? 'left',
        textWrap: 'balance',
        whiteSpace: 'pre-line',
      },
      w.lines ?? QUESTIONS[w.name],
    );
  }
  const at = (x: number, y: number, width: number, font: string, text: string, color: string, align = 'left') => {
    const [sx, sy] = see(cam, x, y, 0);
    el(host, { left: px(sx), top: px(sy), width: px(width), font, color, textAlign: align, transform: `scale(${wallS})`, transformOrigin: '0 0', letterSpacing: '-0.005em' }, text);
  };
  at(90, 46, 300, `500 28px/1 ${DISPLAY}`, 'iWonder', INK);
  const alone = windows.length === 1;
  at(alone ? 400 : 90, 846, alone ? 800 : 600, `450 14px/1 ${SANS}`, NOTE, '#7b6a5d', alone ? 'center' : 'left');
}

const STAND: Cam = { x: 800, y: 450, z: 0 };
const ONE: Window[] = [{ name: 'cattle', x: 368, y: 112, w: 864, h: 486, size: 64, text: [200, 640, 1200, 'center'], lines: 'How did a dozen riders walk\n3,000 half-wild cattle 800 miles?' }];
const SIX: Window[] = [
  { name: 'cattle', x: 90, y: 120, w: 752, h: 423, size: 68, text: [90, 578, 760] },
  { name: 'chip', x: 912, y: 120, w: 276, h: 318, look: [800, 400, 610], size: 28, text: [912, 456, 280] },
  { name: 'ranch', x: 912, y: 578, w: 276, h: 196, look: [850, 400, 480], size: 28, text: [912, 792, 280] },
  { name: 'sky', x: 1252, y: 120, w: 258, h: 150, look: [800, 340, 520], size: 28, text: [1252, 288, 262] },
  { name: 'bank', x: 1252, y: 352, w: 258, h: 150, look: [815, 425, 350], size: 28, text: [1252, 520, 262] },
  { name: 'after', x: 1252, y: 618, w: 258, h: 134, look: [800, 428, 420], size: 28, text: [1252, 769, 262], lines: 'What happens to\na chip after it\nleaves the factory?' },
];

export const one = (host: HTMLElement) => wall(host, ONE, STAND);
export const six = (host: HTMLElement) => wall(host, SIX, STAND);

/** Half way through the walk: the camera has moved to face the window, and is on its way to where the picture fills the screen. */
export function expand(host: HTMLElement) {
  const w = SIX[0];
  const end: Cam = { x: w.x + w.w / 2, y: w.y + w.h / 2, z: F + THICK - (F * w.w) / 1600 };
  // (even steps of size, not of distance)
  const size = (F / (F + THICK)) ** (1 - HALF) * (1600 / w.w) ** HALF;
  const z = F + THICK - F / size;
  wall(host, SIX, { x: lerp(800, end.x, 0.72), y: lerp(450, end.y, 0.72), z }, 0.6);
}
