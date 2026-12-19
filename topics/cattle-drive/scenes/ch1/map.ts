/**
 * The map of Chapter 1: the land from very high up at dusk, lettered the way an engraved map
 * is. Texas full of cattle, the cities of the north as lights, the railroad that stops in
 * Kansas, and the trail between. Shots 1.2, 1.3 and 1.6 are this one picture at different
 * moments; each says how far along each part is.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, layer, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze } from '../../../../src/engine/house';
import { KANSAS, TEXAS, US, type LonLat } from '../../geo';
import { drawBack, drawHead, drawSide } from '../../herd/sprites';
import { CATTLE, hairLabel, lettered } from '../../look';

type P2 = [number, number];

// ------------------------------------------------------------------ where things are

const RAD = Math.PI / 180;
/** Albers' equal-area conic, the usual one for a map of the United States. */
function albers(lon: number, lat: number): P2 {
  const p1 = 29.5 * RAD;
  const p2 = 45.5 * RAD;
  const n = (Math.sin(p1) + Math.sin(p2)) / 2;
  const C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1);
  const rho = (phi: number) => Math.sqrt(C - 2 * n * Math.sin(phi)) / n;
  const th = n * (lon + 96) * RAD;
  return [rho(lat * RAD) * Math.sin(th), rho(37.5 * RAD) - rho(lat * RAD) * Math.cos(th)];
}
/**
 * Stage units per kilometre. The whole of the lower 48 is in the picture, with air all round
 * it: 874 wide and 542 tall, its middle at the middle of the picture above the words.
 */
const PX_KM = 0.19;
const SCALE = PX_KM * 6371;
/** The middle of the lower 48 in the projection (kilometres east and north of 96°W, 37.5°N), and where it sits on the stage. */
const MID: P2 = [-49.5 / 6371, 131.5 / 6371];
export const MAP_AT: P2 = [800, 331];
export const at = (lon: number, lat: number): P2 => {
  const [x, y] = albers(lon, lat);
  return [MAP_AT[0] + (x - MID[0]) * SCALE, MAP_AT[1] - (y - MID[1]) * SCALE];
};

/**
 * The closer look: Texas, Kansas and Chicago fill the picture. The map is `zoom` times larger,
 * and the point `about` of it (the middle of those three) sits at `onto` on the stage.
 */
export const CLOSE = { zoom: 1.48, about: [795, 420] as P2, onto: [800, 338] as P2 };
/** How much larger the map is, `u` of the way from the whole country (0) to the closer look (1). */
export const closerBy = (u: number) => CLOSE.zoom ** u;
/** Move the canvas that far towards the closer look. Pass the same size to the map as `zoom`. */
export function lookCloser(c: Ctx, u: number) {
  const z = closerBy(u);
  c.translate(lerp(CLOSE.about[0], CLOSE.onto[0], u), lerp(CLOSE.about[1], CLOSE.onto[1], u));
  c.scale(z, z);
  c.translate(-CLOSE.about[0], -CLOSE.about[1]);
}

const ring = (pts: LonLat[]) => pts.map(([lon, lat]) => at(lon, lat));
const us = ring(US);
const texas = ring(TEXAS);
const kansas = ring(KANSAS);

function trace(c: Ctx, pts: P2[], close = true) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}
function inside(pts: P2[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** A smooth line through points, as evenly spaced points with how far along each is. */
export function route(points: LonLat[], gap = 2): { pts: P2[]; length: number } {
  const p = points.map(([lon, lat]) => at(lon, lat));
  const raw: P2[] = [];
  const get = (i: number) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const q = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      raw.push([q(0), q(1)]);
    }
  }
  raw.push(p[p.length - 1]);
  const pts: P2[] = [];
  let carry = 0;
  for (let i = 0; i < raw.length - 1; i++) {
    const l = Math.hypot(raw[i + 1][0] - raw[i][0], raw[i + 1][1] - raw[i][1]);
    let d = carry;
    while (d < l) {
      pts.push([lerp(raw[i][0], raw[i + 1][0], d / l), lerp(raw[i][1], raw[i + 1][1], d / l)]);
      d += gap;
    }
    carry = d - l;
  }
  return { pts, length: (pts.length - 1) * gap };
}
const GAP = 2;
export const pointOn = (r: { pts: P2[] }, d: number): { x: number; y: number; a: number } => {
  const i = clamp(d / GAP, 0, r.pts.length - 1.001);
  const j = Math.floor(i);
  const [ax, ay] = r.pts[j];
  const [bx, by] = r.pts[Math.min(r.pts.length - 1, j + 1)];
  return { x: lerp(ax, bx, i - j), y: lerp(ay, by, i - j), a: Math.atan2(by - ay, bx - ax) };
};

/** The railroad, from Chicago west to where it stopped in 1867: Abilene, Kansas. */
export const RAIL = route([
  [-87.63, 41.88],
  [-90.37, 40.95],
  [-91.41, 39.94],
  [-92.5, 39.6],
  [-94.58, 39.1],
  [-95.68, 39.05],
  [-97.21, 38.92],
]);
/** The trail north: from the brush country below San Antonio, through Fort Worth and across the Red River, to Abilene. */
export const TRAIL = route([
  [-98.3, 28.9],
  [-98.49, 29.42],
  [-97.74, 30.27],
  [-97.15, 31.55],
  [-97.33, 32.75],
  [-97.6, 33.9],
  [-97.9, 35.5],
  [-97.6, 37.03],
  [-97.34, 37.69],
  [-97.21, 38.92],
]);
export const CHICAGO = at(-87.63, 41.88);
export const RAILHEAD = at(-97.21, 38.92);
export const TRAIL_START = TRAIL.pts[0];
/** Where the land's names are lettered. */
const TEXAS_NAME = at(-101.6, 31.85);
/** (Kansas is named above its northern border: inside it are the end of the track and the trail) */
const KANSAS_NAME = at(-98.3, 40.42);

/** The cities of the north, and how large each was: lights. */
const CITIES: [number, number, number][] = [
  [-74.0, 40.71, 1],
  [-75.16, 39.95, 0.8],
  [-71.06, 42.36, 0.62],
  [-76.61, 39.29, 0.62],
  [-87.63, 41.88, 0.7],
  [-84.51, 39.1, 0.55],
  [-90.2, 38.63, 0.62],
  [-77.04, 38.9, 0.42],
  [-78.88, 42.89, 0.42],
  [-80.0, 40.44, 0.42],
  [-81.69, 41.5, 0.4],
  [-83.05, 42.33, 0.38],
  [-87.91, 43.04, 0.34],
  [-73.76, 42.65, 0.32],
  [-72.68, 41.76, 0.26],
  [-77.61, 43.16, 0.28],
];

// ------------------------------------------------------------------ Texas, full of cattle

/** The sun on the map: low in the west, a little north. Shadows fall east. */
const SUN_A = Math.PI + 0.3;
const AWAY: P2 = [-Math.cos(SUN_A), -Math.sin(SUN_A)];

interface Cow {
  x: number;
  y: number;
  a: number;
  hide: number;
  /** When it arrives, 0..1 through the filling. */
  when: number;
  r: number;
}
let cattle: Cow[] | null = null;
function scatter(): Cow[] {
  const rand = prng(1867);
  const out: Cow[] = [];
  const xs = texas.map((p) => p[0]);
  const ys = texas.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const cell = 9;
  const grid = new Map<string, P2[]>();
  // the cattle were thickest in the south and the middle of the state, thin in the far west
  const heart = at(-98.2, 29.6);
  for (let tries = 0; out.length < 560 && tries < 60000; tries++) {
    const x = lerp(x0, x1, rand());
    const y = lerp(y0, y1, rand());
    if (!inside(texas, x, y)) continue;
    const far = Math.hypot(x - heart[0], (y - heart[1]) * 0.8);
    if (rand() > clamp(1.25 - far / 175, 0.1, 1)) continue;
    // (keep off the name)
    if (((x - TEXAS_NAME[0]) / 76) ** 4 + ((y - (TEXAS_NAME[1] - 8)) / 18) ** 4 < 1) continue;
    const [gx, gy] = [Math.floor(x / cell), Math.floor(y / cell)];
    let free = true;
    for (let dx = -1; dx <= 1 && free; dx++)
      for (let dy = -1; dy <= 1 && free; dy++) for (const [qx, qy] of grid.get(`${gx + dx},${gy + dy}`) ?? []) if (Math.hypot(qx - x, (qy - y) * 1.5) < 8.4) free = false;
    if (!free) continue;
    grid.set(`${gx},${gy}`, [...(grid.get(`${gx},${gy}`) ?? []), [x, y]]);
    out.push({ x, y, a: (rand() - 0.5) * 2.4 - 0.5, hide: Math.floor(rand() * 19), when: clamp(far / 294 + (rand() - 0.5) * 0.16), r: rand() });
  }
  return out;
}

/** How large a steer is on the map, against the figures' own size; and one of the herd that sets out. */
const HERD = 0.135;
const COW = 0.094;

function herds(c: Ctx, f: Frame, fill: number, alpha: number, life: number, zoom: number) {
  cattle ??= scatter();
  const need = COW * f.k * 1.04 * zoom;
  const shown = (cow: Cow) => ease.out(clamp((fill * 1.3 - cow.when) / 0.3));
  // every shadow as one layer
  layer(c, 0.55 * alpha, (g) => {
    for (const cow of cattle!) {
      const s = shown(cow) * COW;
      if (s <= 0.002) continue;
      g.save();
      g.transform(Math.cos(cow.a) * s, Math.sin(cow.a) * s, -AWAY[0] * s * 1.5, -AWAY[1] * s * 1.5, cow.x, cow.y);
      drawSide(g, 'steer', cow.hide % 2, cow.r, need);
      g.restore();
    }
  });
  c.save();
  for (const cow of cattle) {
    const k = shown(cow);
    if (k <= 0.002) continue;
    c.globalAlpha = alpha * Math.min(1, k * 1.5);
    c.save();
    c.translate(cow.x, cow.y);
    // it grazes: it turns a little, slowly, and its head swings
    const a = cow.a + 0.22 * Math.sin(life * (0.12 + cow.r * 0.1) + cow.r * 40);
    c.rotate(a);
    c.scale(COW * k, COW * k);
    drawBack(c, cow.hide, SUN_A - a, false, need);
    c.translate(34, 0);
    c.rotate(0.3 * Math.sin(life * (0.5 + cow.r * 0.3) + cow.r * 70));
    drawHead(c, cow.hide, 0.9 + cow.r * 0.3, false, need);
    c.restore();
  }
  c.restore();
}

// ------------------------------------------------------------------ the picture

export interface MapState {
  /** The map itself, 0..1. */
  show: number;
  /** Texas filling with cattle, 0..1. */
  cattle: number;
  /** The cities' lights, 0..1. */
  cities: number;
  /** Kansas named, 0..1; the railroad drawn from Chicago, 0..1; Chicago named. */
  kansas: number;
  rail: number;
  chicago: number;
  /** The trail drawn from Texas, 0..1; and the herd at its start, 0..1. */
  trail: number;
  herd: number;
  /** The cattle of Texas step back (0..1) while one of them is looked at. */
  dim?: number;
  /** The cities' lights breathing deeper, 0..1: what the map does while a shot that ends on them waits. */
  deep?: number;
  /** How much larger than the whole-country view the shot's camera has made the map (default 1): its lines and lettering are set a little finer for it, and its animals drawn sharp. */
  zoom?: number;
}

/** How much smaller lettering is set on a map `zoom` times larger: closer in, names grow a little, not as the land does. */
export const letteringAt = (zoom: number) => zoom ** -0.55;

/** Where the one steer of 1.3 stands. */
export const PICKED = at(-98.7, 29.0);

/** Paint the map. Call inside the shot's camera; `life` is the film's clock, for what idles. */
export function paintMap(c: Ctx, f: Frame, s: MapState, life: number) {
  const a = s.show;
  if (a <= 0.003) return;
  const zoom = s.zoom ?? 1;
  const small = letteringAt(zoom);
  const hair = Math.max(1, 1.2 / f.scale) * zoom ** -0.7;
  // the land's edge and the borders: hairlines, lost towards the frame's edges
  c.save();
  c.globalAlpha = a;
  c.lineJoin = 'round';
  c.lineWidth = hair;
  c.strokeStyle = 'rgba(201,166,160,0.26)';
  trace(c, us);
  c.stroke();
  // Texas: the land is warm where the cattle are
  if (s.cattle > 0) {
    const [hx, hy] = at(-98.4, 30.3);
    c.save();
    trace(c, texas);
    c.clip();
    haze(c, hx, hy, 232, 210, CATTLE.ember, 0.3 * s.cattle * a);
    haze(c, hx, hy + 20, 140, 132, CATTLE.gold, 0.2 * s.cattle * a);
    c.restore();
  }
  c.strokeStyle = 'rgba(255,214,170,0.62)';
  c.lineWidth = hair * 1.25;
  trace(c, texas);
  c.stroke();
  if (s.kansas > 0) {
    c.globalAlpha = a * s.kansas;
    c.strokeStyle = 'rgba(255,214,170,0.62)';
    trace(c, kansas);
    c.stroke();
    c.fillStyle = 'rgba(255,197,138,0.05)';
    c.fill();
  }
  c.restore();

  herds(c, f, s.cattle, a * (1 - 0.6 * (s.dim ?? 0)), life, zoom);
  lettered(c, 'Texas', TEXAS_NAME[0], TEXAS_NAME[1], 22 * small, CATTLE.ink, 0.92 * a, 0.42);
  lettered(c, 'Kansas', KANSAS_NAME[0], KANSAS_NAME[1], 13.5 * small, CATTLE.ink, 0.86 * a * s.kansas, 0.4);

  // the cities of the north: lights, each breathing a little on its own
  if (s.cities > 0)
    CITIES.forEach(([lon, lat, size], i) => {
      const [x, y] = at(lon, lat);
      const on = seg(s.cities, i * 0.035, i * 0.035 + 0.45, ease.out) * a;
      if (on <= 0) return;
      const swell = Math.sin(life * (0.9 + (i % 5) * 0.17) + i * 1.9);
      const deep = s.deep ?? 0;
      const breathe = 0.82 + 0.18 * swell + deep * (0.34 * swell - 0.1);
      glow(c, x, y, 44 * size + 13, CATTLE.ember, 0.3 * on * breathe);
      glow(c, x, y, 18 * size + 7, CATTLE.gold, 0.8 * on * breathe);
      glow(c, x, y, 6.5 * size + 3, CATTLE.hot, on * (1 - deep * 0.3 * (1 - swell)));
    });

  // the railroad: a thin line of track with its ties, drawn from Chicago west
  if (s.rail > 0) {
    const upto = s.rail * RAIL.length;
    c.save();
    c.globalAlpha = a;
    c.strokeStyle = 'rgba(255,236,206,0.9)';
    c.lineWidth = hair * 1.15;
    c.beginPath();
    for (let i = 0; i * GAP <= upto; i++) (i ? c.lineTo : c.moveTo).call(c, RAIL.pts[i][0], RAIL.pts[i][1]);
    const head = pointOn(RAIL, upto);
    c.lineTo(head.x, head.y);
    c.stroke();
    c.strokeStyle = 'rgba(255,236,206,0.55)';
    c.lineWidth = hair;
    c.beginPath();
    for (let d = 4; d <= upto; d += 5.5) {
      const p = pointOn(RAIL, d);
      c.moveTo(p.x - Math.sin(p.a) * 2.6, p.y + Math.cos(p.a) * 2.6);
      c.lineTo(p.x + Math.sin(p.a) * 2.6, p.y - Math.cos(p.a) * 2.6);
    }
    c.stroke();
    // where it stops: the end of the track
    const done = seg(s.rail, 0.97, 1, ease.out);
    if (done > 0) {
      c.strokeStyle = `rgba(255,240,207,${done})`;
      c.lineWidth = hair * 2.2;
      c.beginPath();
      c.moveTo(head.x - Math.sin(head.a) * 6, head.y + Math.cos(head.a) * 6);
      c.lineTo(head.x + Math.sin(head.a) * 6, head.y - Math.cos(head.a) * 6);
      c.stroke();
    }
    c.restore();
    // the light that lays it
    const laying = 1 - seg(s.rail, 0.93, 1);
    glow(c, head.x, head.y, 30, CATTLE.gold, 0.8 * a * Math.max(laying, 0.42 * done));
    glow(c, head.x, head.y, 10, CATTLE.hot, a * laying);
  }
  // (named to its west, above the track: the lights of the other cities are to its north and east)
  hairLabel(c, 'Chicago', CHICAGO[0] - 15, CHICAGO[1] - 9, 13 * small, CATTLE.ink, 0.9 * a * s.chicago, 'right');

  // the trail: a dotted path from the cattle to the end of the track
  if (s.trail > 0) {
    const upto = s.trail * TRAIL.length;
    c.save();
    // (each dot sits in a little dark of its own, so the path reads across the cattle)
    for (const [r, color, k] of [[3.9, CATTLE.bg0, 0.6], [1.9, CATTLE.gold, 1]] as const) {
      c.fillStyle = color;
      for (let d = 0; d <= upto; d += 8) {
        const p = pointOn(TRAIL, d);
        c.globalAlpha = a * k * clamp((upto - d) / 14);
        c.beginPath();
        c.arc(p.x, p.y, r, 0, TAU);
        c.fill();
      }
    }
    c.restore();
    const head = pointOn(TRAIL, upto);
    const drawing = 1 - seg(s.trail, 0.95, 1);
    glow(c, head.x, head.y, 28, CATTLE.gold, 0.75 * a * drawing);
    glow(c, head.x, head.y, 9, CATTLE.hot, a * drawing);
  }

  // the herd, at the trail's start: a few lit animals, setting out
  if (s.herd > 0) {
    const need = HERD * f.k * 1.5 * zoom;
    // it sets out and goes on, ever more slowly at this height: a herd covers very little of a map in a minute
    const gone = 46 * (1 - Math.exp(-Math.max(0, life) / 16));
    const rand = prng(88);
    const lead = pointOn(TRAIL, 36 + gone);
    glow(c, lead.x, lead.y + 5, 40, CATTLE.bg0, 0.75 * s.herd * a);
    glow(c, lead.x, lead.y + 6, 46, CATTLE.gold, 0.32 * s.herd * a);
    c.save();
    for (let i = 0; i < 15; i++) {
      const back = i === 0 ? 0 : 7 + rand() * 46;
      const side = i === 0 ? 0 : (rand() - 0.5) * (9 + back * 0.34);
      const p = pointOn(TRAIL, 54 + gone - back);
      const k = ease.out(seg(s.herd, 0.02 * i, 0.4 + 0.02 * i));
      c.save();
      c.globalAlpha = a * k;
      c.translate(p.x - Math.sin(p.a) * side, p.y + Math.cos(p.a) * side);
      c.rotate(p.a);
      c.scale(HERD * k, HERD * k);
      const hide = Math.floor(rand() * 19);
      drawBack(c, hide, SUN_A - p.a, i < 3, need);
      c.translate(34, 0);
      c.rotate(0.12 * Math.sin(life * 2.1 + i));
      drawHead(c, hide, 1, i < 3, need);
      c.restore();
    }
    c.restore();
  }
}
