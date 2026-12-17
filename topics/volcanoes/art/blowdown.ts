/**
 * volcanoes: afterwards. A forest lying flat under ash, every trunk pointing the same way:
 * away from the mountain. The mountain is far off, low, and steaming. A little ash still falls.
 */
import { cached, clamp, offscreen, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { sky } from '../look';
import { column } from './column';
import { standing } from './slice';

const GREY = ['#7b7d86', '#8d8f96', '#a2a3a7', '#b6b5b5'];
const VENT = { name: 'vent', lit: '#eeeeef', mid: '#c0c1c6', dark: '#9a9ca5', sun: [-0.7, -0.55] as [number, number] };
/** Where the mountain stands on the skyline: the trees fell away from here. */
const FROM: [number, number] = [470, 352];

interface Hill {
  line: (x: number) => number;
  top: string;
  foot: string;
  /** How many trunks, how long and how thick. */
  n: number;
  long: number;
  thick: number;
  wood: string;
  seed: number;
}
const HILLS: Hill[] = [
  { line: (x) => 372 + Math.sin(x * 0.004 + 1) * 10 + Math.sin(x * 0.011) * 4, top: '#9c9da2', foot: '#8f9096', n: 900, long: 13, thick: 1.1, wood: '#c9c9c9', seed: 3 },
  { line: (x) => 420 + Math.sin(x * 0.0031 + 4) * 18 + Math.sin(x * 0.009 + 1) * 6, top: '#8a8b92', foot: '#7c7e86', n: 760, long: 30, thick: 2.0, wood: '#d6d4d0', seed: 5 },
  { line: (x) => 500 + Math.sin(x * 0.0024 + 2.2) * 24 + Math.sin(x * 0.008 + 3) * 7, top: '#74767e', foot: '#666870', n: 520, long: 66, thick: 3.6, wood: '#e2dfd9', seed: 7 },
  { line: (x) => 610 + Math.sin(x * 0.002 + 0.6) * 22 + Math.sin(x * 0.007 + 5) * 8, top: '#5e6069', foot: '#4c4e58', n: 230, long: 150, thick: 7.5, wood: '#ebe8e1', seed: 9 },
];

const ground = () =>
  cached('vol-blowdown', () => {
    const [cv, g] = offscreen(1700, 960);
    g.translate(50, 30);
    sky(g, GREY, 380);
    g.fillStyle = '#a5a5a8';
    g.fillRect(-50, 380, 1700, 600);
    // the mountain, far off in the ash: a grey shape
    g.save();
    g.globalAlpha = 0.55;
    g.filter = 'grayscale(1) contrast(0.55) brightness(1.1)';
    const s = 0.16;
    g.drawImage(standing(true), FROM[0] - 800 * s, FROM[1] + 22 - 612 * s, 1600 * s, 900 * s);
    g.restore();
    HILLS.forEach((h, i) => {
      const next = HILLS[i + 1];
      g.beginPath();
      g.moveTo(-50, 960);
      for (let x = -50; x <= 1650; x += 10) g.lineTo(x, h.line(x));
      g.lineTo(1650, 960);
      g.closePath();
      const fill = g.createLinearGradient(0, h.line(800) - 20, 0, (next ? next.line(800) : 900) + 30);
      fill.addColorStop(0, h.top);
      fill.addColorStop(1, h.foot);
      g.fillStyle = fill;
      g.fill();
      // the trees, down: each lies along the line from the mountain through where it stood
      const r = prng(h.seed);
      g.lineCap = 'round';
      for (let k = 0; k < h.n; k++) {
        const x = -40 + r() * 1680;
        const y0 = h.line(x), y1 = next ? next.line(x) + 14 : 930;
        const y = y0 + 4 + r() * (y1 - y0);
        const depth = clamp((y - y0) / Math.max(40, y1 - y0));
        const dx = x - FROM[0], dy = (y - FROM[1]) * 2.6, l = Math.hypot(dx, dy) || 1;
        // (seen along the ground, a trunk pointing at us is short, and one lying across is long)
        const ux = dx / l, uy = dy / l / 2.6;
        const len = h.long * (0.55 + 0.9 * r()) * (0.8 + 0.5 * depth);
        const turn = (r() - 0.5) * 0.16;
        const ex = (ux * Math.cos(turn) - uy * Math.sin(turn)) * len, ey = (ux * Math.sin(turn) + uy * Math.cos(turn)) * len;
        const w = h.thick * (0.7 + 0.6 * r()) * (0.8 + 0.4 * depth);
        g.strokeStyle = rgba('#15161d', 0.5);
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x + 1, y + w * 0.7);
        g.lineTo(x + ex + 1, y + ey + w * 0.7);
        g.stroke();
        g.strokeStyle = h.wood;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ex, y + ey);
        g.stroke();
        if (w > 3) {
          g.strokeStyle = rgba('#f1eee8', 0.5);
          g.lineWidth = w * 0.3;
          g.beginPath();
          g.moveTo(x, y - w * 0.22);
          g.lineTo(x + ex, y + ey - w * 0.22);
          g.stroke();
        }
      }
    });
    return cv;
  });

/** The flattened forest. `t` is the film's clock. */
export function blowdown(c: Ctx, t: number) {
  c.drawImage(ground(), -50, -30);
  // the mountain is still steaming
  column(c, { vent: [FROM[0] + 2, FROM[1] - 10], since: 40 + t, height: 64, climb: 16, width: 2, spread: 0.08, rate: 4, small: 3, large: 17, wind: 54, tone: VENT, seed: 2, alpha: 0.4 });
  // ash, still coming down
  const r = prng(31);
  c.save();
  c.strokeStyle = '#f2f1ee';
  c.lineCap = 'round';
  for (let i = 0; i < 190; i++) {
    const x0 = r() * 1700 - 50, ph = r(), near = r(), sway = r() * 6.28;
    const fall = 26 + 44 * near;
    const y = ((ph * 960 + t * fall) % 960) - 30;
    const lean = Math.cos(sway + t * 0.5) * (4 + 7 * near) * 0.5 + 5 * near;
    const x = ((x0 + Math.sin(sway + t * 0.5) * (8 + 14 * near) + t * 5 * near) % 1700 + 1700) % 1700 - 50;
    // (a flake is a short stroke along the way it is falling, so it is not taken for a star)
    c.globalAlpha = (0.22 + 0.4 * near) * Math.min(1, y / 80);
    c.lineWidth = 1.4 + 2 * near;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - lean * 0.09, y - (3 + 5 * near));
    c.stroke();
  }
  c.restore();
}
