/**
 * volcanoes: the night side of the Earth, as a ball of points, with small warm lights where
 * volcanoes are erupting. Its land is the lattice of ../world.ts (Natural Earth, public
 * domain). The lights are illustrative: twenty volcanoes that erupt often, not a list of
 * today's eruptions (see checks/onscreen-facts.md).
 */
import { clamp, rgba, TAU, type Ctx } from '../../../src/engine/draw';
import { bead, glow, haze } from '../../../src/engine/house-kit';
import { COLD, V } from '../look';
import { WORLD_COLS, WORLD_ROW_STEP, WORLD_ROWS } from '../world';

const RAD = Math.PI / 180;
const STEP = 360 / WORLD_COLS;

/** Every point of land: longitude and latitude, in radians. */
const LAND: [number, number][] = (() => {
  const pts: [number, number][] = [];
  WORLD_ROWS.forEach((row, r) => {
    const lat = 80 - r * STEP * WORLD_ROW_STEP;
    for (let k = 0; k < WORLD_COLS; k++) {
      if (row[k] === '#') pts.push([(-180 + (k + (r % 2 ? 0.75 : 0.25)) * STEP) * RAD, lat * RAD]);
    }
  });
  return pts;
})();

/** Where the lights are: [longitude, latitude] in degrees. The first is where Pinatubo stands, on Luzon in the Philippines. */
export const LIGHTS: [number, number][] = [
  [120.35, 15.13],
  [-155.3, 19.4],
  [-98.6, 19.0],
  [-90.9, 14.5],
  [-86.2, 12.0],
  [-71.9, -15.8],
  [-71.9, -39.4],
  [-176.1, 52.1],
  [161.4, 56.7],
  [130.7, 31.6],
  [110.4, -7.5],
  [127.9, 1.7],
  [145.0, -4.1],
  [155.2, -6.1],
  [169.4, -19.5],
  [177.2, -37.5],
  [40.7, 13.6],
  [29.2, -1.5],
  [55.7, -21.2],
  [100.5, -0.4],
];

export interface GlobeNow {
  x: number;
  y: number;
  r: number;
  /** The longitude facing us, in degrees; and how far we look down on the north. */
  lon: number;
  tilt?: number;
  a?: number;
  clock?: number;
  /** 0..1: the lights; how far they have swollen; and the tremor about each. */
  lights?: number;
  swell?: number;
  shake?: number;
  /** The first light alone (the one that will become a mountain) can be left out. */
  first?: number;
}

/** Where a place on the globe is on the stage, and how far it faces us (below 0 it is behind). */
export function onGlobe(g: GlobeNow, lon: number, lat: number): [number, number, number] {
  const l = lon * RAD - g.lon * RAD;
  const p = lat * RAD;
  const t = (g.tilt ?? 12) * RAD;
  const cx = Math.cos(p) * Math.sin(l);
  const cy = Math.sin(p);
  const cz = Math.cos(p) * Math.cos(l);
  return [g.x + g.r * cx, g.y - g.r * (cy * Math.cos(t) - cz * Math.sin(t)), cy * Math.sin(t) + cz * Math.cos(t)];
}

export function globe(c: Ctx, g: GlobeNow) {
  const a = g.a ?? 1;
  if (a <= 0.003) return;
  const clock = g.clock ?? 0;
  c.save();
  c.globalAlpha *= clamp(a);
  // the air around it, and the thin light along its edge where the day begins
  haze(c, g.x, g.y, g.r * 1.5, g.r * 1.5, COLD.deep, 0.3);
  const ball = c.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.35, g.r * 0.1, g.x, g.y, g.r);
  ball.addColorStop(0, V.body);
  ball.addColorStop(1, V.bg1);
  c.fillStyle = ball;
  c.beginPath();
  c.arc(g.x, g.y, g.r, 0, TAU);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(g.x, g.y, g.r, 0, TAU);
  c.clip();
  // (the inner circle must sit wholly inside the outer one, or the light spills over the ball)
  const rim = c.createRadialGradient(g.x + g.r * 0.1, g.y + g.r * 0.06, g.r * 0.84, g.x, g.y, g.r * 1.02);
  rim.addColorStop(0, rgba(COLD.water, 0));
  rim.addColorStop(1, rgba(COLD.pale, 0.42));
  c.fillStyle = rim;
  c.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
  c.restore();
  c.strokeStyle = rgba(V.line, 0.45);
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(g.x, g.y, g.r, 0, TAU);
  c.stroke();

  // the land: points, dim, smaller towards the edge
  const l0 = g.lon * RAD;
  const t = (g.tilt ?? 12) * RAD;
  const ct = Math.cos(t);
  const st = Math.sin(t);
  c.fillStyle = rgba(V.hi, 0.95);
  c.beginPath();
  for (const [lon, lat] of LAND) {
    const cp = Math.cos(lat);
    const cz0 = cp * Math.cos(lon - l0);
    const cy0 = Math.sin(lat);
    const z = cy0 * st + cz0 * ct;
    if (z <= 0.04) continue;
    const x = g.x + g.r * cp * Math.sin(lon - l0);
    const y = g.y - g.r * (cy0 * ct - cz0 * st);
    const s = g.r * 0.0105 * (0.45 + 0.55 * z);
    c.moveTo(x + s, y);
    c.arc(x, y, s, 0, TAU);
  }
  c.fill();

  // the lights
  const lights = g.lights ?? 1;
  if (lights > 0.003) {
    LIGHTS.forEach(([lon, lat], i) => {
      const [x, y, z] = onGlobe(g, lon, lat);
      if (z <= 0.02) return;
      const seen = lights * clamp(z * 5) * (i === 0 ? (g.first ?? 1) : 1);
      if (seen <= 0.003) return;
      const breath = 0.85 + 0.15 * Math.sin(clock * 1.3 + i * 2.1);
      const s = (g.r / 250) * (0.42 + 0.2 * (g.swell ?? 0)) * (0.6 + 0.4 * z);
      // they shake: a small ring about each, now and then
      if ((g.shake ?? 0) > 0.003) {
        const u = (((clock * 0.45 + i * 0.37) % 1) + 1) % 1;
        c.strokeStyle = rgba(COLD.pale, 0.6 * (g.shake ?? 0) * seen * (1 - u) ** 1.4);
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(x, y, (6 + 22 * u) * (g.r / 250), (6 + 22 * u) * (g.r / 250) * (0.45 + 0.55 * z), 0, 0, TAU);
        c.stroke();
      }
      bead(c, V, x, y, s, seen * breath);
      glow(c, x, y, 3.2 * (g.r / 250), V.hot, seen);
    });
  }
  c.restore();
}
