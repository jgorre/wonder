/** Concept 1, "Cold mountain, hot rock": a real mountain in cold light; the only warm thing in the world is the magma. */
import { rgba, type Ctx } from '../../../../src/engine/draw';
import { ridge } from '../../art/trees';
import { mountain, type Camera, type Light } from '../../art/mountain';

const DAWN: Light = { sun: [-0.86, 0.36, 0.42], key: '#ffdcb8', fill: '#6488c2', haze: '#7d9cc4', thick: 0.030, snow: '#eef3fb', rock: '#5d5552', forest: '#14282b', gain: 1.02 };
function sky(c: Ctx, top: string, mid: string, low: string, horizon = 420) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, 1600, 900);
}
function night(c: Ctx) {
  const g = c.createLinearGradient(0, 470, 0, 900);
  g.addColorStop(0, rgba('#050b18', 0)); g.addColorStop(0.5, rgba('#050b18', 0.72)); g.addColorStop(1, rgba('#050b18', 0.94));
  c.fillStyle = g; c.fillRect(0, 0, 1600, 900);
}
function mist(c: Ctx, y: number, h: number, a: number, col = '#9db4d0') { const g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.55, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, y - h, 1600, h * 2); }
export function hero(c: Ctx) {
  sky(c, '#0a1a3a', '#3b629b', '#c4d0da', 440);
  mountain(c, { cam: { eye: [6.6, 2.3, 12.4], look: [0.0, 0.62, 0], fov: 0.40 }, light: DAWN, res: 1.5, snowline: 0.62 });
  mist(c, 500, 90, 0.5);
  ridge(c, { key: 'h1', line: (x) => 560 + Math.sin(x * 0.0031 + 1) * 22 + Math.sin(x * 0.009) * 7, size: 40, gap: 6, color: '#2b4261', seed: 4 });
  mist(c, 610, 70, 0.42, '#6d8db3');
  ridge(c, { key: 'h2', line: (x) => 650 + Math.sin(x * 0.0024 + 4) * 34 + Math.sin(x * 0.011) * 6, size: 104, gap: 11, color: '#0f1d33', seed: 9 });
  night(c);
}
export function inside(c: Ctx) {
  sky(c, '#081531', '#2b4d80', '#8ea9c4');
  const cam: Camera = { eye: [0.3, 1.0, 13], look: [0.3, 0.92, 0], fov: 0.30 };
  mountain(c, { cam, light: DAWN, res: 1.5, cut: 0, bulge: 1, snowline: 0.5, magma: { full: 1, flow: 1 } });
  night(c);
}
