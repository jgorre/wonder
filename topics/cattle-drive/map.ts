/**
 * The map of Chapters 1 and 5: Texas, Kansas, between them the Native nations' land, the
 * railhead, the trail north, and the cities' lights. Simplified outlines in longitude and
 * latitude, drawn small in the middle of the stage. Animatic: placeholder shapes.
 */
import { circle, clamp, prng, rgba, type Ctx } from '../../src/engine/draw';
import { glow } from '../../src/engine/house';
import { C } from './look';

const LON0 = -107;
const LAT0 = 43;
const KX = 25;
const KY = 30;
/** Stage position of a longitude and latitude. */
export const P = (lon: number, lat: number): [number, number] => [540 + (lon - LON0) * KX, 22 + (LAT0 - lat) * KY];
const poly = (ll: [number, number][]) => ll.map(([lon, lat]) => P(lon, lat));

export const TEXAS = poly([
  [-106.6, 32.0], [-103.06, 32.0], [-103.04, 36.5], [-100.0, 36.5], [-100.0, 34.56], [-99.2, 34.4], [-98.1, 34.1], [-97.0, 33.8],
  [-95.2, 33.9], [-94.04, 33.55], [-94.04, 31.0], [-93.7, 29.7], [-94.7, 29.3], [-95.9, 28.6], [-97.2, 27.7], [-97.4, 26.0],
  [-99.1, 26.4], [-99.5, 27.5], [-100.3, 28.3], [-101.0, 29.6], [-102.4, 29.8], [-103.1, 29.0], [-104.5, 29.6], [-105.0, 30.7],
]);
export const KANSAS = poly([[-102.05, 40.0], [-95.3, 40.0], [-94.6, 39.1], [-94.6, 37.0], [-102.05, 37.0]]);
/** The land of the Native nations the trails crossed (the Indian Territory of the time), between Texas and Kansas. */
export const NATIVE = poly([[-100.0, 37.0], [-94.6, 37.0], [-94.43, 35.4], [-94.43, 33.64], [-96.0, 33.85], [-97.2, 33.75], [-98.5, 34.1], [-100.0, 34.56]]);

/** The end of the track in Kansas (Abilene), and the trail that reaches it from south Texas. */
export const RAILHEAD = P(-97.2, 38.9);
export const START = P(-98.5, 29.4);
export const TRAIL = poly([[-98.5, 29.4], [-97.7, 30.3], [-97.3, 32.75], [-97.9, 33.9], [-97.95, 35.5], [-97.6, 37.2], [-97.2, 38.9]]);
/** The other long trails north (5.5): unnamed placeholders, west and east of the first. */
export const OTHER_TRAILS = [
  poly([[-98.5, 29.4], [-99.2, 31.5], [-99.3, 33.5], [-99.6, 35.5], [-100.0, 37.75]]),
  poly([[-97.7, 30.3], [-96.8, 31.5], [-96.4, 33.6], [-95.4, 35.6], [-94.7, 37.0], [-93.2, 38.7]]),
];
export const CHICAGO = P(-87.6, 41.9);
/** The track east from the railhead, to the cities. */
export const TRACK = poly([[-97.2, 38.9], [-95.7, 39.05], [-94.6, 39.1], [-92.3, 38.9], [-90.2, 38.6], [-89.0, 40.0], [-87.6, 41.9]]);
/** Later lines, south into Texas (5.5). */
export const SOUTH_TRACKS = [
  poly([[-94.6, 39.1], [-95.4, 37.0], [-95.9, 35.0], [-96.6, 33.6], [-97.3, 32.75], [-97.7, 30.3], [-98.5, 29.4]]),
  poly([[-97.2, 38.9], [-97.4, 37.0], [-97.5, 35.5], [-97.9, 33.9], [-98.5, 33.0], [-101.8, 33.5]]),
  poly([[-94.6, 39.1], [-94.5, 36.0], [-94.1, 33.4], [-95.4, 32.3], [-95.4, 29.8]]),
];
/** The northern cities, hungry for beef. */
export const CITIES = [P(-87.6, 41.9), P(-90.2, 38.6), P(-94.6, 39.1)];

export function shape(c: Ctx, pts: [number, number][], fill: string, fa: number, stroke: string, sa: number) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fa > 0) {
    c.fillStyle = rgba(fill, fa);
    c.fill();
  }
  if (sa > 0) {
    c.strokeStyle = rgba(stroke, sa);
    c.lineWidth = 1.5;
    c.stroke();
  }
}

/** A polyline drawn up to `p` (0..1) of its length. `dash` for a dotted trail, `ties` for a railway. */
export function lineTo(c: Ctx, pts: [number, number][], p: number, color: string, a: number, width = 2, style: 'solid' | 'dash' | 'ties' = 'solid') {
  if (p <= 0 || a <= 0) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[lens.length - 1] * clamp(p);
  c.save();
  c.strokeStyle = rgba(color, a);
  c.lineWidth = width;
  c.lineCap = 'round';
  if (style === 'dash') c.setLineDash([2, 9]);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  let end = pts[0];
  for (let i = 1; i < pts.length; i++) {
    if (lens[i] <= total) {
      c.lineTo(pts[i][0], pts[i][1]);
      end = pts[i];
    } else {
      const u = (total - lens[i - 1]) / (lens[i] - lens[i - 1]);
      end = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
      c.lineTo(end[0], end[1]);
      break;
    }
  }
  c.stroke();
  if (style === 'ties') {
    // cross-ties along the track
    c.setLineDash([1.5, 7]);
    c.lineWidth = width + 6;
    c.globalAlpha *= 0.5;
    c.stroke();
  }
  c.restore();
  return end;
}

/** Points inside Texas, for its millions of cattle. */
export const TEXAS_DOTS = (() => {
  const r = prng(41);
  const xs = TEXAS.map((p) => p[0]);
  const ys = TEXAS.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const out: { x: number; y: number; d: number }[] = [];
  while (out.length < 420) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    if (inside(TEXAS, x, y)) out.push({ x, y, d: r() });
  }
  return out;
})();

export function inside(pts: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** The base map: the two states and, when asked, the Native nations' land between. */
export function baseMap(c: Ctx, a = 1, native = 0) {
  shape(c, NATIVE, C.violet, 0.12 * native * a, C.violet, 0.5 * native * a);
  shape(c, TEXAS, C.dusk, 0.35 * a, C.dim, 0.7 * a);
  shape(c, KANSAS, C.dusk, 0.25 * a, C.dim, 0.55 * a);
}

/** The cities' lights, far to the north-east. */
export function cities(c: Ctx, a: number, life: number) {
  CITIES.forEach(([x, y], i) => {
    const flick = 0.85 + 0.15 * Math.sin(life * 1.3 + i * 2);
    glow(c, x, y, 70, C.sun, 0.45 * a * flick);
    c.fillStyle = rgba(C.hot, a);
    circle(c, x, y, 3.5);
    c.fill();
  });
}
