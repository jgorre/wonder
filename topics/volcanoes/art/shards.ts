/**
 * volcanoes: how magma becomes ash. Bubbles swell in it until only thin walls are left between
 * them; the walls snap; and what flies apart, and cools, is the glass that was between the
 * bubbles: curved, three-cornered splinters.
 */
import { clamp, lerp, mixHex, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light } from '../look';
import { mottle } from './bottle';

interface Dot { x: number; y: number; r: number }
interface Piece {
  /** The three bubbles it was between. */
  a: Dot;
  b: Dot;
  c: Dot;
  gx: number;
  gy: number;
  /** Which way it flies, how far, how it turns, and how late it lets go. */
  dx: number;
  dy: number;
  far: number;
  spin: number;
  late: number;
  seed: number;
}

const STEP = 132;
const dots: Dot[][] = [];
const pieces: Piece[] = [];
(() => {
  const r = prng(88);
  const rowH = STEP * 0.866;
  for (let j = -1; j <= 8; j++) {
    const row: Dot[] = [];
    for (let i = -1; i <= 13; i++) row.push({ x: i * STEP + (j % 2 ? STEP / 2 : 0) + (r() - 0.5) * 34, y: 40 + j * rowH + (r() - 0.5) * 34, r: STEP * (0.44 + 0.07 * r()) });
    dots.push(row);
  }
  const tri = (a: Dot, b: Dot, c: Dot) => {
    const gx = (a.x + b.x + c.x) / 3, gy = (a.y + b.y + c.y) / 3;
    const ox = gx - 800, oy = gy - 400, l = Math.hypot(ox, oy) || 1;
    const turn = (r() - 0.5) * 0.9;
    const dx = (ox / l) * Math.cos(turn) - (oy / l) * Math.sin(turn), dy = (ox / l) * Math.sin(turn) + (oy / l) * Math.cos(turn);
    pieces.push({ a, b, c, gx, gy, dx, dy, far: (0.5 + r()) * (0.4 + l / 700), spin: (r() - 0.5) * 2.4, late: r() * 0.12 + (l / 900) * 0.1, seed: r() });
  };
  for (let j = 0; j < dots.length - 1; j++)
    for (let i = 0; i < dots[j].length - 1; i++) {
      const odd = j % 2 === 0;
      const [p, q, s, u] = [dots[j][i], dots[j][i + 1], dots[j + 1][i], dots[j + 1][i + 1]];
      // (the rows are staggered, so which way a square splits depends on the row)
      if (odd) {
        tri(p, q, u);
        tri(p, u, s);
      } else {
        tri(p, q, s);
        tri(q, u, s);
      }
    }
})();

/** The splinter between three bubbles, about its own middle (0, 0): three sides, each bowed in by a bubble. */
function splinter(c: Ctx, p: Piece, k: number) {
  const { a, b, c: d } = p;
  const mid = (u: Dot, v: Dot): [number, number] => {
    const f = u.r / (u.r + v.r);
    return [lerp(u.x, v.x, f) - p.gx, lerp(u.y, v.y, f) - p.gy];
  };
  const around = (u: Dot, to: [number, number], from: [number, number]) => {
    const vx = p.gx - u.x, vy = p.gy - u.y, l = Math.hypot(vx, vy) || 1;
    const reach = Math.min(u.r * k, l * 0.92);
    const px = u.x + (vx / l) * reach - p.gx, py = u.y + (vy / l) * reach - p.gy;
    c.quadraticCurveTo(2 * px - (from[0] + to[0]) / 2, 2 * py - (from[1] + to[1]) / 2, to[0], to[1]);
  };
  const ab = mid(a, b), bc = mid(b, d), ca = mid(d, a);
  c.beginPath();
  c.moveTo(ab[0], ab[1]);
  around(b, bc, ab);
  around(d, ca, bc);
  around(a, ab, ca);
  c.closePath();
}

export interface Tear {
  /** How far the bubbles have swelled: 0 small, 1 only walls left between them. */
  swell: number;
  /** Seconds since the walls snapped (negative before). */
  since: number;
  /** How far the pieces have cooled: 0 glowing, 1 grey glass. */
  cool: number;
  /** A glint along the glass, 0..1. */
  glint?: number;
  life: number;
}

export function tear(c: Ctx, o: Tear) {
  const snapped = clamp(o.since / 0.3);
  // what is behind, once there is a behind: cold air, and ash far off in it
  c.fillStyle = '#070d1b';
  c.fillRect(0, 0, 1600, 900);
  light(c, 800, 380, 900, '#3c5a8c', 0.2 * snapped);
  if (snapped < 1) {
    // the magma, whole, with its bubbles in it
    c.save();
    c.globalAlpha = 1 - snapped;
    const g = c.createLinearGradient(0, 0, 0, 900);
    g.addColorStop(0, '#ffa040');
    g.addColorStop(1, '#e45f18');
    c.fillStyle = g;
    c.fillRect(0, 0, 1600, 900);
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = 0.55 * (1 - snapped);
    for (let x = 0; x < 1600; x += 512) for (let y = 0; y < 900; y += 512) c.drawImage(mottle(), x, y, 512, 512);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1 - snapped;
    const k = lerp(0.2, 1, o.swell);
    for (const row of dots)
      for (const d of row) {
        c.beginPath();
        c.arc(d.x, d.y, d.r * k, 0, Math.PI * 2);
        const bg = c.createRadialGradient(d.x - d.r * k * 0.3, d.y - d.r * k * 0.3, 1, d.x, d.y, d.r * k);
        bg.addColorStop(0, rgba('#fff6e2', 0.78));
        bg.addColorStop(1, rgba('#ffe2b2', 0.52));
        c.fillStyle = bg;
        c.fill();
        c.strokeStyle = rgba('#fff8ea', 0.9);
        c.lineWidth = 2.5;
        c.stroke();
      }
    c.restore();
  }
  if (o.since <= 0) return;
  // the pieces
  const body = o.cool < 0.5 ? mixHex(C.fire, '#8a2c10', o.cool * 2) : mixHex('#8a2c10', '#77808f', o.cool * 2 - 1);
  const edge = mixHex('#ffd9a0', '#e3ebf7', o.cool);
  for (const p of pieces) {
    const s = o.since - p.late;
    const out = s <= 0 ? 0 : 1 - Math.exp(-s / 0.7);
    const reach = p.far * (150 * out + 7 * Math.max(0, s));
    const x = p.gx + p.dx * reach, y = p.gy + p.dy * reach;
    if (x < -160 || x > 1760 || y < -160 || y > 1060) continue;
    c.save();
    c.translate(x, y);
    c.rotate(p.spin * (out * 0.9 + Math.max(0, s) * 0.035));
    const size = lerp(1, 0.84, out);
    c.scale(size, size);
    splinter(c, p, 1);
    c.globalAlpha = clamp(o.since / 0.25);
    c.fillStyle = body;
    c.fill();
    // glass: a light along its edge, and now and then a glint off its face
    c.strokeStyle = rgba(edge, 0.35 + 0.5 * o.cool);
    c.lineWidth = 1.6;
    c.stroke();
    const gl = (o.glint ?? 0) * Math.max(0, Math.sin(o.life * 1.1 + p.seed * 40)) ** 6;
    if (gl > 0.01) {
      c.fillStyle = rgba('#eef4ff', 0.5 * gl);
      c.fill();
    }
    c.restore();
  }
  // the flash as it goes
  const flash = Math.exp(-o.since / 0.35);
  if (flash > 0.01) {
    c.fillStyle = rgba('#fff2d0', 0.5 * flash);
    c.fillRect(0, 0, 1600, 900);
  }
}
