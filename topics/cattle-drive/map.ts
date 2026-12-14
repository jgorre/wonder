/**
 * The map of Chapters 1 and 5: the country as one dim shape, Texas lit and full of cattle,
 * Kansas, the railhead, the track east to Chicago, the trail north, and the cities' lights.
 *
 * The outlines are real (geo.ts, from Natural Earth), drawn in the usual projection for a map
 * of the United States (Albers, an equal-area cone), north up. The view frames the one line
 * the chapter is about: from south Texas up to Kansas, and east to Chicago.
 */
import { clamp, ease, prng, rgba, TAU, type Ctx } from '../../src/engine/draw';
import { glow, haze, spark } from '../../src/engine/house';
import { KANSAS as KANSAS_LL, TEXAS as TEXAS_LL, US as US_LL, type LonLat } from './geo';
import { C } from './look';

// ---------------------------------------------------------------- the projection

const RAD = Math.PI / 180;
const N = (Math.sin(29.5 * RAD) + Math.sin(45.5 * RAD)) / 2;
const CC = Math.cos(29.5 * RAD) ** 2 + 2 * N * Math.sin(29.5 * RAD);
const rho = (lat: number) => Math.sqrt(CC - 2 * N * Math.sin(lat * RAD)) / N;
/** The meridian that stands upright, the latitude at the middle of the picture, and the scale (stage units to the Earth's radius: 0.27 to a kilometre). */
const LON0 = -97;
const LAT0 = 34.8;
const K = 0.27 * 6371;
const MX = 800;
const MY = 348;
/** Stage position of a longitude and latitude. */
export const P = (lon: number, lat: number): [number, number] => {
  const th = N * (lon - LON0) * RAD;
  const r = rho(lat);
  return [MX + K * r * Math.sin(th), MY + K * (r * Math.cos(th) - rho(LAT0))];
};
const poly = (ll: LonLat[]) => ll.map(([lon, lat]) => P(lon, lat));
const pathOf = (pts: [number, number][], close = true) => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};

export const US = poly(US_LL);
export const TEXAS = poly(TEXAS_LL);
export const KANSAS = poly(KANSAS_LL);
const US_PATH = pathOf(US);
const TEXAS_PATH = pathOf(TEXAS);
const KANSAS_PATH = pathOf(KANSAS);
/** The land of the Native nations the trails crossed (the Indian Territory of the time), between Texas and Kansas. */
export const NATIVE = poly([[-100.0, 37.0], [-94.6, 37.0], [-94.43, 35.4], [-94.43, 33.64], [-96.0, 33.85], [-97.2, 33.75], [-98.5, 34.1], [-100.0, 34.56]]);

/** The end of the track in Kansas (Abilene), and the trail that reaches it from south Texas. */
export const RAILHEAD = P(-97.2, 38.9);
export const START = P(-98.5, 29.4);
export const TRAIL = poly([[-98.5, 29.4], [-97.7, 30.3], [-97.3, 32.75], [-97.9, 33.9], [-97.95, 35.5], [-97.6, 37.2], [-97.2, 38.9]]);
/** The other long trails north (5.4): unnamed placeholders, west and east of the first. */
export const OTHER_TRAILS = [
  poly([[-98.5, 29.4], [-99.2, 31.5], [-99.3, 33.5], [-99.6, 35.5], [-100.0, 37.75]]),
  poly([[-97.7, 30.3], [-96.8, 31.5], [-96.4, 33.6], [-95.4, 35.6], [-94.7, 37.0], [-93.2, 38.7]]),
];
export const CHICAGO = P(-87.63, 41.88);
/** The track east from the railhead, to the cities: by Kansas City and St. Louis to Chicago. */
export const TRACK = poly([[-97.2, 38.9], [-95.7, 39.05], [-94.6, 39.1], [-92.3, 38.9], [-90.2, 38.63], [-89.0, 40.0], [-87.63, 41.88]]);
/** Later lines, south into Texas (5.4). */
export const SOUTH_TRACKS = [
  poly([[-94.6, 39.1], [-95.4, 37.0], [-95.9, 35.0], [-96.6, 33.6], [-97.3, 32.75], [-97.7, 30.3], [-98.5, 29.4]]),
  poly([[-97.2, 38.9], [-97.4, 37.0], [-97.5, 35.5], [-97.9, 33.9], [-98.5, 33.0], [-101.8, 33.5]]),
  poly([[-94.6, 39.1], [-94.5, 36.0], [-94.1, 33.4], [-95.4, 32.3], [-95.4, 29.8]]),
];
/**
 * The northern cities, hungry for beef: the large cities of the 1860s, each a light, larger
 * for a larger city. Chicago first (the only one the film names).
 */
const LIGHTS: { at: [number, number]; size: number }[] = (
  [
    [-87.63, 41.88, 1], // Chicago
    [-90.2, 38.63, 0.8], // St. Louis
    [-84.51, 39.1, 0.7], // Cincinnati
    [-74.0, 40.71, 1.2], // New York
    [-75.16, 39.95, 1], // Philadelphia
    [-71.06, 42.36, 0.8], // Boston
    [-76.61, 39.29, 0.75], // Baltimore
    [-79.99, 40.44, 0.6], // Pittsburgh
    [-78.88, 42.89, 0.6], // Buffalo
    [-81.69, 41.5, 0.55], // Cleveland
    [-83.05, 42.33, 0.5], // Detroit
    [-87.91, 43.04, 0.5], // Milwaukee
    [-85.76, 38.25, 0.5], // Louisville
    [-77.04, 38.9, 0.55], // Washington
  ] as [number, number, number][]
).map(([lon, lat, size]) => ({ at: P(lon, lat), size }));
export const CITIES = LIGHTS.map((l) => l.at);

// ---------------------------------------------------------------- drawing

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

/** A polyline drawn up to `p` (0..1) of its length. `dash` for a dotted trail, `ties` for a railway. Returns where it has got to. */
export function lineTo(c: Ctx, pts: [number, number][], p: number, color: string, a: number, width = 2, style: 'solid' | 'dash' | 'ties' = 'solid') {
  if (p <= 0 || a <= 0) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[lens.length - 1] * clamp(p);
  c.save();
  c.strokeStyle = rgba(color, a);
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (style === 'dash') c.setLineDash([0.1, width * 3.2]);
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
    c.lineCap = 'butt';
    c.setLineDash([1.3, 5.2]);
    c.lineWidth = width + 5;
    c.globalAlpha *= 0.55;
    c.stroke();
  }
  c.restore();
  return end;
}

export function inside(pts: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Where the names of the two states sit. */
export const TEXAS_NAME = P(-99.9, 31.75);
export const KANSAS_NAME = P(-100.1, 37.75);

/** Points inside Texas, for its millions of cattle: evenly spread, the ones nearest the south first. */
export const TEXAS_DOTS = (() => {
  const r = prng(41);
  const xs = TEXAS.map((p) => p[0]);
  const ys = TEXAS.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const out: { x: number; y: number; d: number; ph: number }[] = [];
  let tries = 0;
  while (out.length < 620 && tries++ < 60000) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    if (!inside(TEXAS, x, y)) continue;
    // (room for the state's name)
    if (((x - TEXAS_NAME[0]) / 52) ** 2 + ((y - TEXAS_NAME[1] + 5) / 17) ** 2 < 1) continue;
    // not on top of one another, and not hard against the edge
    if (out.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < 64)) continue;
    if (![[5, 0], [-5, 0], [0, 5], [0, -5]].every(([dx, dy]) => inside(TEXAS, x + dx, y + dy))) continue;
    out.push({ x, y, d: r(), ph: r() * TAU });
  }
  return out.sort((a, b) => Math.hypot(a.x - START[0], a.y - START[1]) - Math.hypot(b.x - START[0], b.y - START[1]));
})();

/**
 * The cattle of Texas: tiny longhorns from above, wandering. `p` is how many have arrived
 * (they spread out from the south); `lit` warms them.
 */
export function texasCattle(c: Ctx, p: number, life: number, a = 1) {
  if (p <= 0 || a <= 0) return;
  const n = TEXAS_DOTS.length;
  const tones = [new Path2D(), new Path2D(), new Path2D()];
  const horns = new Path2D();
  for (let i = 0; i < n; i++) {
    const k = clamp((p * (n + 50) - i) / 50);
    if (k <= 0) break;
    const d = TEXAS_DOTS[i];
    const grow = ease.back(k);
    const x = d.x + Math.sin(life * 0.13 + d.ph) * 2.2;
    const y = d.y + Math.cos(life * 0.11 + d.ph * 1.7) * 1.6;
    const ang = d.ph + Math.sin(life * 0.1 + d.ph * 3) * 0.8;
    const cs = Math.cos(ang) * grow;
    const sn = Math.sin(ang) * grow;
    const body = tones[d.d < 0.3 ? 0 : d.d < 0.75 ? 1 : 2];
    body.moveTo(x - 2.1 * cs, y - 2.1 * sn);
    body.lineTo(x + 1.5 * cs, y + 1.5 * sn);
    // the horns: one thin stroke across the head
    const hx = x + 2.5 * cs;
    const hy = y + 2.5 * sn;
    horns.moveTo(hx + 2.5 * sn, hy - 2.5 * cs);
    horns.lineTo(hx - 2.5 * sn, hy + 2.5 * cs);
  }
  c.save();
  c.globalAlpha *= a;
  c.lineCap = 'round';
  c.lineWidth = 2.5;
  ['#7A4A3C', '#B5754E', '#E0A772'].forEach((tone, i) => {
    c.strokeStyle = tone;
    c.stroke(tones[i]);
  });
  c.lineWidth = 0.85;
  c.strokeStyle = rgba(C.horn, 0.9);
  c.stroke(horns);
  c.restore();
}

/**
 * The base map: the country, dim; Texas, lit; Kansas; and, when asked, the Native nations'
 * land between. `texas` is how warmly Texas is lit (0..1).
 */
export function baseMap(c: Ctx, a = 1, native = 0, texas = 1, kansas = 1) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha *= a;
  // the country: a shape a little lighter than the dark, with a thin lit edge
  c.fillStyle = rgba('#3A1F3C', 0.34);
  c.fill(US_PATH);
  c.strokeStyle = rgba(C.dim, 0.42);
  c.lineWidth = 1;
  c.lineJoin = 'round';
  c.stroke(US_PATH);
  shape(c, NATIVE, C.violet, 0.12 * native, C.violet, 0.5 * native);
  // Kansas
  c.fillStyle = rgba('#5A3350', 0.22 * kansas);
  c.fill(KANSAS_PATH);
  c.strokeStyle = rgba(C.dim, 0.3 + 0.4 * kansas);
  c.lineWidth = 1.1;
  c.stroke(KANSAS_PATH);
  // Texas: warm, as if the low sun were on it
  if (texas > 0) {
    c.save();
    c.clip(TEXAS_PATH);
    c.fillStyle = rgba('#6B3122', 0.5 * texas);
    c.fill(TEXAS_PATH);
    haze(c, START[0] + 10, START[1] - 60, 330, 260, C.amber, 0.22 * texas);
    c.restore();
  }
  c.strokeStyle = rgba(texas > 0.5 ? C.dust : C.dim, 0.45 + 0.4 * texas);
  c.lineWidth = 1.4;
  c.stroke(TEXAS_PATH);
  c.restore();
}

/** The cities' lights, far to the north-east: `a` brings them on one after another; they pulse slowly, like something wanting. */
export function cities(c: Ctx, a: number, life: number, strength = 1) {
  if (a <= 0) return;
  LIGHTS.forEach((l, i) => {
    const on = ease.out(clamp(a * (1 + LIGHTS.length * 0.09) - i * 0.09, 0, 1));
    if (on <= 0) return;
    const [x, y] = l.at;
    const pulse = 0.78 + 0.22 * Math.sin(life * 1.5 - i * 0.9);
    glow(c, x, y, 54 * l.size, C.amber, 0.3 * on * pulse * strength);
    spark(c, x, y, 0.16 * l.size, { skirt: C.amber, body: C.sun, hot: C.hot }, on * (0.75 + 0.25 * pulse) * strength);
  });
}
