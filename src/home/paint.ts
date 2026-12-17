/** What the cards' scenes are painted with. Everything in a scene stands on one horizon, with its subject near x = 800. */
import { clamp, rgba, type Ctx } from '../engine/draw';

/** Where that horizon is, down the 1600×900 scene. */
export const HZ = 530;

export const smooth = (u: number) => u * u * (3 - 2 * u);
export const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---- soft lights: house.ts's glow and haze, on sprites of their own (a herd keeps the engine's cache busy) ----
const sprites = new Map<string, HTMLCanvasElement>();
export function sprite(key: string, w: number, h: number, draw: (g: Ctx) => void) {
  let cv = sprites.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    [cv.width, cv.height] = [w, h];
    draw(cv.getContext('2d')!);
    sprites.set(key, cv);
  }
  return cv;
}
export const radial = (g: Ctx, stops: [number, string][]) => {
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [u, col] of stops) grad.addColorStop(u, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
};
export function add(c: Ctx, cv: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) {
  if (a <= 0.003) return;
  const [was, op] = [c.globalAlpha, c.globalCompositeOperation];
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = was * clamp(a);
  c.drawImage(cv, x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = was;
  c.globalCompositeOperation = op;
}
export const GLOW = [[0, 1], [0.06, 0.82], [0.14, 0.52], [0.26, 0.28], [0.42, 0.13], [0.6, 0.05], [0.8, 0.014], [1, 0]];
export const glow = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) =>
  add(c, sprite('g' + col, 256, 256, (g) => radial(g, GLOW.map(([u, q]) => [u, rgba(col, q)]))), x, y, r, r, a);
export const haze = (c: Ctx, x: number, y: number, rx: number, ry: number, col: string, a = 1) =>
  add(c, sprite('h' + col, 256, 256, (g) => radial(g, Array.from({ length: 13 }, (_, i) => [i / 12, rgba(col, (1 - (i / 12) ** 2) ** 2)]))), x, y, rx, ry, a);

export function fill(c: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [u, col] of stops) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fillRect(0, y0, 1600, y1 - y0);
}
