/**
 * Mount St. Helens as ground: a height map made once, in code. A cone steep at the top and
 * flaring at the foot, set among low forested hills, and then rained on: thousands of drops run
 * down it and carve the gullies, which is what makes a mountain look like one.
 *
 * Axes: x is north (right of the picture when we look west, as every cutaway in this film
 * does), z is east (towards us in those), y is up. One unit is a kilometre; heights are drawn
 * about a third taller than life.
 *
 * The map holds four things at every point:
 *   r  the ground once the north side has gone: the crater, open to the north
 *   g  how thick the part is that slides away (r + g is the mountain before)
 *   b  how far the north side swells
 *   a  how sheltered the point is: gullies are darker than ridges
 */
import { clamp, lerp, prng } from '../../../src/engine/draw';
import type { DataMap } from './gl';

export const SPAN = 22;
export const PEAK = 2.35;
const N = 640;

function noiser(seed: number) {
  const r = prng(seed);
  const perm = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) perm[i] = r();
  const s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const u = s(x - i), v = s(y - j);
    const at = (a: number, b: number) => perm[((b & 255) << 8) | (a & 255)];
    return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
}

/** Rain. Each drop runs downhill, carrying what it can and dropping what it cannot. */
function rain(h: Float32Array, n: number, drops: number, seed: number) {
  const r = prng(seed);
  const cell = SPAN / n;
  for (let d = 0; d < drops; d++) {
    // (most of the rain falls on the mountain)
    const near = r() < 0.72;
    const a = r() * 6.283, q = Math.sqrt(r()) * (near ? 0.3 : 0.5) * n;
    let x = clamp(n / 2 + Math.cos(a) * q, 2, n - 3), y = clamp(n / 2 + Math.sin(a) * q, 2, n - 3);
    let dx = 0, dy = 0, speed = 1, water = 1, load = 0;
    for (let k = 0; k < 56; k++) {
      const i = x | 0, j = y | 0;
      const u = x - i, v = y - j;
      const o = j * n + i;
      const h00 = h[o], h10 = h[o + 1], h01 = h[o + n], h11 = h[o + n + 1];
      const gx = (h10 - h00) * (1 - v) + (h11 - h01) * v;
      const gy = (h01 - h00) * (1 - u) + (h11 - h10) * u;
      const was = h00 * (1 - u) * (1 - v) + h10 * u * (1 - v) + h01 * (1 - u) * v + h11 * u * v;
      dx = dx * 0.06 - gx * 0.94;
      dy = dy * 0.06 - gy * 0.94;
      const l = Math.hypot(dx, dy);
      if (l < 1e-7) break;
      dx /= l;
      dy /= l;
      x += dx;
      y += dy;
      if (x < 2 || y < 2 || x > n - 3 || y > n - 3) break;
      const i2 = x | 0, j2 = y | 0, u2 = x - i2, v2 = y - j2, o2 = j2 * n + i2;
      const now = h[o2] * (1 - u2) * (1 - v2) + h[o2 + 1] * u2 * (1 - v2) + h[o2 + n] * (1 - u2) * v2 + h[o2 + n + 1] * u2 * v2;
      const drop = was - now;
      const can = Math.max(drop / cell, 0.02) * speed * water * 0.05;
      let give: number;
      if (load > can || drop < 0) give = drop < 0 ? Math.min(-drop, load) : (load - can) * 0.2;
      else give = -Math.min((can - load) * 0.2, Math.max(drop, 0));
      load -= give;
      h[o] += give * (1 - u) * (1 - v);
      h[o + 1] += give * u * (1 - v);
      h[o + n] += give * (1 - u) * v;
      h[o + n + 1] += give * u * v;
      speed = Math.sqrt(Math.max(0.02, speed * speed + (drop / cell) * 0.9));
      water *= 0.985;
    }
  }
}

/** Snow and loose rock fill the sharpest of the gullies, most of all high up. */
function settle(h: Float32Array, n: number) {
  const was = new Float32Array(h);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 1; j < n - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const o = j * n + i;
        const around = (was[o - 1] + was[o + 1] + was[o - n] + was[o + n]) * 0.17 + (was[o - n - 1] + was[o - n + 1] + was[o + n - 1] + was[o + n + 1]) * 0.08;
        const k = clamp(0.35 + was[o] * 0.4, 0, 0.85);
        h[o] = lerp(was[o], around, around > was[o] ? k : k * 0.6);
      }
    was.set(h);
  }
}

const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

let made: Float32Array | null = null;
/** Make the ground (once; a few tenths of a second). */
export function ground(): Float32Array {
  if (made) return made;
  const n = N;
  const h = new Float32Array(n * n);
  const n1 = noiser(5), n2 = noiser(8);
  const sum = (f: typeof n1, x: number, y: number, oct: number) => {
    let a = 0.5, s = 0;
    for (let i = 0; i < oct; i++) {
      s += a * f(x, y);
      [x, y] = [(0.8 * x - 0.6 * y) * 2.03 + 9.7, (0.6 * x + 0.8 * y) * 2.03 + 3.1];
      a *= 0.5;
    }
    return s;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1) - 0.5) * SPAN, z = (j / (n - 1) - 0.5) * SPAN;
      const wob = (sum(n1, x * 0.7 + 40, z * 0.7 + 40, 3) - 0.44) * 0.7;
      const r = Math.hypot(x, z) + wob * smooth(0.2, 2.5, Math.hypot(x, z));
      // a young cone: steep to the top, flaring out at the foot
      const cone = PEAK * (Math.exp(-Math.sqrt(r * r + 0.1) / 1.78) * 1.2 - 0.03);
      // low hills round about, with an apron of open ground at the mountain's foot
      const away = smooth(3.6, 7.5, r);
      const ridge = 1 - Math.abs(sum(n2, x * 0.34 + 20, z * 0.34 + 20, 4) * 2 - 0.94);
      const hills = away * (Math.pow(clamp(ridge), 2.2) * 0.95) + (sum(n1, x * 1.6, z * 1.6, 4) - 0.45) * 0.16;
      // (the land sinks away before the map runs out, so its edge is never seen)
      const edge = 1 - smooth(0.74, 0.97, Math.max(Math.abs(x), Math.abs(z)) / (SPAN / 2));
      h[j * n + i] = Math.max(cone, 0) + hills * edge;
    }
  rain(h, n, 60000, 77);
  settle(h, n);
  const out = new Float32Array(n * n * 4);
  // what is there after: a crater a mile and more across, open to the north, and the slide's bed
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = j * n + i;
      const x = (i / (n - 1) - 0.5) * SPAN, z = (j / (n - 1) - 0.5) * SPAN;
      const was = h[o];
      const rag = (sum(n2, x * 2.4 + 70, z * 2.4 + 70, 4) - 0.46) * 0.5;
      // the bowl's floor: a trough running north from just south of the summit
      const back = x + 0.62; // 0 at the back wall
      const half = 0.86 + 0.1 * Math.max(0, x) + rag * 0.5;
      const side = Math.abs(z) / half;
      const floor = PEAK * 0.4 - 0.17 * x + Math.abs(rag) * 0.16 + 0.1 * Math.max(0, 1 - Math.hypot(x - 0.5, z) / 0.4);
      const wall = Math.max(smooth(0.55, 1.12, side), 1 - smooth(-0.1 + rag * 0.5, 0.62 + rag * 0.5, back)) * 2.1;
      const bed = floor + wall;
      const rim = PEAK * 0.83 + rag * 0.12;
      const gone = Math.max(0, was - Math.min(bed, rim));
      const reach = 1 - smooth(2.6, 4.0, x);
      const thick = gone * reach;
      out[o * 4] = was - thick;
      out[o * 4 + 1] = thick;
      // the swelling: high on the north side
      const bx = (x - 0.95) / 0.75, bz = z / 0.85;
      out[o * 4 + 2] = Math.exp(-(bx * bx + bz * bz) * 1.1);
    }
  // shelter: how far a point lies below the ground around it
  const blur = new Float32Array(n * n);
  for (let j = 4; j < n - 4; j++)
    for (let i = 4; i < n - 4; i++) {
      let s = 0;
      for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) s += h[(j + b) * n + i + a];
      blur[j * n + i] = s / 8;
    }
  for (let o = 0; o < n * n; o++) out[o * 4 + 3] = blur[o] ? clamp(0.5 + (h[o] - blur[o]) * 9) : 0.5;
  made = out;
  return out;
}

export const GROUND: DataMap = { key: 'ground', n: N, data: ground };

/** The height of the mountain at a point, before the slide: for things that stand on it. */
export function heightAt(x: number, z: number, what: 'before' | 'after' = 'before'): number {
  const g = ground();
  const u = clamp((x / SPAN + 0.5) * (N - 1), 0, N - 2), v = clamp((z / SPAN + 0.5) * (N - 1), 0, N - 2);
  const i = u | 0, j = v | 0;
  const at = (a: number, b: number) => {
    const o = (b * N + a) * 4;
    return g[o] + (what === 'before' ? g[o + 1] : 0);
  };
  return lerp(lerp(at(i, j), at(i + 1, j), u - i), lerp(at(i, j + 1), at(i + 1, j + 1), u - i), v - j);
}
