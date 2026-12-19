/**
 * volcanoes: what is under the ground. Flat shapes, lit by their own heat: solid rock in the
 * night's blue, melted rock as light, water as one cold blue.
 */
import { clamp, rgba, TAU, type Ctx } from '../../../src/engine/draw';
import { glow } from '../../../src/engine/house-kit';
import { COLD, heat, V } from '../look';

/** A smooth closed shape through points given as [angle, radius] about (x, y). */
function round(c: Ctx, x: number, y: number, r: (a: number) => number, n = 48) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const q = r(a);
    if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}

/**
 * Melted rock: a soft-edged body of light. `v` is how hot it is (0 a dull red, 1 gold with a
 * white heart); `wobble` (with `clock`) lets its edge breathe, as a liquid's does.
 */
export function melt(c: Ctx, x: number, y: number, rx: number, ry: number, v: number, a = 1, clock = 0, wobble = 0.06, seed = 0) {
  if (a <= 0.003 || rx <= 0.3) return;
  const edge = (k: number) => (ang: number) => {
    const w = 1 + wobble * (Math.sin(ang * 3 + clock * 0.9 + seed) * 0.6 + Math.sin(ang * 5 - clock * 0.6 + seed * 2.3) * 0.4);
    const ex = rx * k * w;
    const ey = ry * k * w;
    return (ex * ey) / Math.hypot(ey * Math.cos(ang), ex * Math.sin(ang));
  };
  glow(c, x, y, Math.max(rx, ry) * 2.6, V.halo, 0.42 * a * v);
  c.fillStyle = rgba(heat(0.3 + 0.38 * v), a);
  round(c, x, y, edge(1));
  c.fill();
  c.fillStyle = rgba(heat(0.5 + 0.36 * v), a * (0.4 + 0.6 * v));
  round(c, x, y, edge(0.7));
  c.fill();
  c.fillStyle = rgba(V.hot, 0.75 * a * clamp(v * 1.4 - 0.5));
  round(c, x, y, edge(0.36));
  c.fill();
}

/** A blob of melted rock on its way up: a round head, drawn out a little by its own rising, and the faint warmth it leaves below. `s` is its size. */
export function riser(c: Ctx, x: number, y: number, s: number, v: number, a = 1, clock = 0, seed = 0) {
  if (a <= 0.003 || s <= 0.3) return;
  // what it leaves behind it: warmth, fading
  const g = c.createLinearGradient(0, y, 0, y + s * 5);
  g.addColorStop(0, rgba(heat(0.5), 0.5 * a * v));
  g.addColorStop(1, rgba(heat(0.4), 0));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - s * 0.55, y);
  c.quadraticCurveTo(x - s * 0.2, y + s * 2.4, x, y + s * 5);
  c.quadraticCurveTo(x + s * 0.2, y + s * 2.4, x + s * 0.55, y);
  c.closePath();
  c.fill();
  melt(c, x, y, s, s * 1.22, v, a, clock, 0.07, seed);
}

/** One drop of water, lit blue. (x, y) is the middle of its round part; `s` its half-width. */
export function drop(c: Ctx, x: number, y: number, s: number, a = 1) {
  if (a <= 0.003 || s <= 0.2) return;
  glow(c, x, y, s * 5.5, COLD.deep, 0.5 * a);
  glow(c, x, y, s * 2.4, COLD.water, 0.35 * a);
  const g = c.createLinearGradient(0, y - s * 2, 0, y + s);
  g.addColorStop(0, rgba(COLD.snow, a));
  g.addColorStop(0.45, rgba(COLD.water, a));
  g.addColorStop(1, rgba(COLD.deep, a));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x, y - s * 2.1);
  c.bezierCurveTo(x + s * 0.25, y - s * 1.2, x + s, y - s * 0.6, x + s, y);
  c.arc(x, y, s, 0, Math.PI);
  c.bezierCurveTo(x - s, y - s * 0.6, x - s * 0.25, y - s * 1.2, x, y - s * 2.1);
  c.closePath();
  c.fill();
  // the light it catches
  c.strokeStyle = rgba(COLD.snow, 0.85 * a);
  c.lineWidth = Math.max(1.2, s * 0.09);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, s * 0.62, Math.PI * 1.08, Math.PI * 1.42);
  c.stroke();
}

/** A point of water: small, cold, no flare. */
export function wet(c: Ctx, x: number, y: number, r: number, a = 1) {
  if (a <= 0.003) return;
  glow(c, x, y, r * 5, COLD.water, 0.55 * a);
  c.fillStyle = rgba(COLD.snow, 0.95 * a);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/** Solid rock seen in section: level hairlines, faint, lost towards both ends. */
export function strata(c: Ctx, x0: number, x1: number, ys: number[], a = 1, px = 1) {
  if (a <= 0.003) return;
  c.save();
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, rgba(V.line, 0));
  g.addColorStop(0.25, rgba(V.line, 0.16 * a));
  g.addColorStop(0.75, rgba(V.line, 0.16 * a));
  g.addColorStop(1, rgba(V.line, 0));
  c.strokeStyle = g;
  c.lineWidth = 1 / px;
  for (const y of ys) {
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x1, y);
    c.stroke();
  }
  c.restore();
}
