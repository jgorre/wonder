/**
 * volcanoes: the Earth at night, from far off, with a light at each volcano. The land is
 * Natural Earth's (art/land.ts); the sphere is drawn by a shader, and the lights are laid on it
 * in the 2D canvas with the same turn of the globe.
 */
import { clamp, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light } from '../look';
import { shade, type DataMap } from './gl';
import { LAND_H, LAND_RUNS, LAND_W } from './land';

const N = 512;
const LAND: DataMap = {
  key: 'land',
  n: N,
  data: () => {
    const bits = new Uint8Array(LAND_W * LAND_H);
    let at = 0, v = 0;
    for (const run of LAND_RUNS.split(',')) {
      const n = parseInt(run, 36);
      if (v) bits.fill(1, at, at + n);
      at += n;
      v = 1 - v;
    }
    const out = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++) {
      const row = Math.min(LAND_H - 1, Math.floor((j / N) * LAND_H));
      for (let i = 0; i < N; i++) out[(j * N + i) * 4] = bits[row * LAND_W + Math.min(LAND_W - 1, Math.floor((i / N) * LAND_W))];
    }
    return out;
  },
};

const FRAG = `
uniform sampler2D land;
uniform vec2 mid;    // the middle of the globe, in stage units
uniform float rad;   // its radius
uniform vec2 turn;   // the longitude and latitude at the middle of the disc, in radians
void main(){
  vec2 q = (uv*size - mid)/rad; q.y = -q.y;
  float d = length(q);
  // the day is somewhere round the upper left edge: the air is lit there
  float lit = 0.5 + 0.5*dot(q/max(d,1e-4), normalize(vec2(-0.75,0.66)));
  vec3 col = vec3(0.0); float a = 0.0;
  if(d < 1.0){
    float z = sqrt(1.0 - d*d);
    float cl = cos(turn.y), sl = sin(turn.y);
    vec3 m = vec3(q.x, q.y*cl + z*sl, -q.y*sl + z*cl);
    float lat = asin(clamp(m.y,-1.0,1.0));
    float lon = atan(m.x, m.z) + turn.x;
    vec2 tc = vec2(fract(lon/6.2831853 + 0.5), 0.5 - lat/3.14159265);
    float L = smoothstep(0.3, 0.7, texture(land, tc).r);
    vec3 sea = vec3(0.012,0.030,0.070);
    vec3 ground = vec3(0.078,0.122,0.190) * (0.78 + 0.44*fbm3(vec2(lon,lat)*13.0));
    col = mix(sea, ground, L);
    // air seen edge-on, all the way round; and more of it where the day is
    float rim = pow(1.0 - z, 3.0);
    col += vec3(0.13,0.30,0.66) * rim * (0.22 + 1.0*lit*lit);
    float day = smoothstep(0.62, 1.0, dot(vec3(q, z), normalize(vec3(-0.80,0.58,-0.16))));
    col += vec3(0.20,0.36,0.66)*day*0.6;
    a = smoothstep(1.0, 0.994, d);
    col *= a;
  }
  float halo = step(1.0, d) * exp(-(d-1.0)*34.0) * (0.10 + 0.6*lit*lit);
  col += vec3(0.20,0.42,0.92)*halo; a = max(a, halo);
  frag = vec4(col, a);
}`;

export interface Globe {
  x: number;
  y: number;
  r: number;
  /** The longitude and latitude facing us, in degrees. */
  lon: number;
  lat: number;
}

const RAD = Math.PI / 180;
/** Where a place on the Earth is in the picture, and how squarely it faces us (0 at the edge, 1 in the middle; below 0, round the back). */
export function onGlobe(g: Globe, lat: number, lon: number): { x: number; y: number; z: number } {
  const dl = (lon - g.lon) * RAD, la = lat * RAD, l0 = g.lat * RAD;
  const mx = Math.cos(la) * Math.sin(dl), my = Math.sin(la), mz = Math.cos(la) * Math.cos(dl);
  const ny = my * Math.cos(l0) - mz * Math.sin(l0), nz = my * Math.sin(l0) + mz * Math.cos(l0);
  return { x: g.x + g.r * mx, y: g.y - g.r * ny, z: nz };
}

const STARS = (() => {
  const r = prng(404);
  return Array.from({ length: 150 }, () => ({ x: r() * 1600, y: r() * 900, s: 0.8 + r() * r() * 1.6, a: 0.15 + 0.55 * r(), w: 0.3 + r(), p: r() * 7 }));
})();

/** Space, and the Earth in it. */
export function globe(c: Ctx, g: Globe, life: number) {
  c.fillStyle = '#03060e';
  c.fillRect(0, 0, 1600, 900);
  for (const s of STARS) {
    c.fillStyle = rgba('#dfe8ff', s.a * (0.8 + 0.2 * Math.sin(life * s.w + s.p)));
    c.fillRect(s.x, s.y, s.s, s.s);
  }
  shade(c, 'globe', FRAG, [0, 0, 1600, 900], { mid: [g.x, g.y], rad: g.r, turn: [g.lon * RAD, g.lat * RAD] }, { res: 1.25, maps: { land: LAND } });
}

/** A light at a place: `a` is how bright (it may go over 1, for the one that is being talked about). */
export function lamp(c: Ctx, g: Globe, lat: number, lon: number, a: number): { x: number; y: number; z: number } {
  const p = onGlobe(g, lat, lon);
  const k = clamp(p.z / 0.3) * a;
  if (k <= 0.004) return p;
  light(c, p.x, p.y, 20 + 18 * Math.max(0, a - 1), C.ember, 0.5 * Math.min(1.4, k));
  light(c, p.x, p.y, 8 + 5 * Math.max(0, a - 1), C.fire, 0.9 * Math.min(1, k));
  c.fillStyle = rgba(C.hot, Math.min(1, k));
  c.beginPath();
  c.arc(p.x, p.y, 1.7 + 0.9 * Math.max(0, a - 1), 0, Math.PI * 2);
  c.fill();
  return p;
}

/**
 * Twenty volcanoes with eruptions going on: each is on the Smithsonian's list of continuing
 * eruptions in 2025-26 (the list changes from week to week; this is a picture of the kind of
 * night it is, not a live map). Latitude, longitude.
 */
export const ERUPTING: [string, number, number][] = [
  ['Kilauea', 19.42, -155.29],
  ['Great Sitkin', 52.08, -176.13],
  ['Popocatepetl', 19.02, -98.62],
  ['Fuego', 14.47, -90.88],
  ['Masaya', 11.98, -86.16],
  ['Sangay', -2.0, -78.34],
  ['Sabancaya', -15.79, -71.86],
  ['Sheveluch', 56.65, 161.36],
  ['Aira (Sakurajima)', 31.59, 130.66],
  ['Suwanosejima', 29.64, 129.71],
  ['Kanlaon', 10.41, 123.13],
  ['Dukono', 1.69, 127.89],
  ['Lewotolok', -8.27, 123.51],
  ['Semeru', -8.11, 112.92],
  ['Merapi', -7.54, 110.45],
  ['Manam', -4.08, 145.04],
  ['Bagana', -6.14, 155.2],
  ['Yasur', -19.53, 169.44],
  ['Home Reef', -18.99, -174.78],
  ['Erebus', -77.53, 167.17],
];
export const PINATUBO: [number, number] = [15.13, 120.35];
