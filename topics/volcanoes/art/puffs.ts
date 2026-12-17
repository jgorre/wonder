/**
 * volcanoes: ash. A cloud of it is hundreds of puffs, each a lit, lumpy ball baked once as a
 * sprite, carried up, swelling and slowing as it goes. St. Helens' ash was powdered rock, so it
 * reads as a solid thing: cauliflower lobes, light on one side, dark in the folds.
 *
 * Every puff's place is a function of the moment alone: nothing is simulated frame by frame, so
 * any instant can be frozen and photographed.
 */
import { cached, clamp, hexToRgb, offscreen, prng, type Ctx } from '../../../src/engine/draw';

/** The colours of a cloud, from where the light lands to the bottom of a fold. */
export interface AshTone {
  name: string;
  lit: string;
  mid: string;
  dark: string;
  /** Where the light comes from (x right, y down; the z towards us is added). */
  sun: [number, number];
}

const N = 176;
const KINDS = 9;

function noise3(seed: number) {
  const r = prng(seed);
  const perm = Array.from({ length: 256 }, () => r());
  const at = (x: number, y: number, z: number) => perm[(((x * 73) ^ (y * 151) ^ (z * 211)) >>> 0) & 255];
  const s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number, z: number) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const u = s(x - i), v = s(y - j), w = s(z - k);
    const m = (a: number, b: number, t: number) => a + (b - a) * t;
    return m(
      m(m(at(i, j, k), at(i + 1, j, k), u), m(at(i, j + 1, k), at(i + 1, j + 1, k), u), v),
      m(m(at(i, j, k + 1), at(i + 1, j, k + 1), u), m(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v),
      w,
    );
  };
}

/** The lumps of one kind of puff, as a height field: the same for every colour it is lit in. */
const heights = new Map<number, Float32Array>();
function height(kind: number): Float32Array {
  let h = heights.get(kind);
  if (h) return h;
  h = new Float32Array(N * N);
  const r = prng(900 + kind * 17);
  const n = noise3(50 + kind);
  // a big ball, and smaller ones budding from it, each with smaller ones still
  const balls: [number, number, number, number][] = [[0, 0, 0, 0.56]];
  for (let i = 0; i < 13; i++) {
    const a = r() * Math.PI * 2;
    const d = 0.3 + r() * 0.26;
    balls.push([Math.cos(a) * d, Math.sin(a) * d, r() * 0.3, 0.2 + r() * 0.16]);
  }
  for (let i = 0; i < 46; i++) {
    const b = balls[1 + Math.floor(r() * 13)];
    const a = r() * Math.PI * 2;
    const d = b[3] * (0.5 + r() * 0.55);
    balls.push([b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d, b[2] + r() * 0.2, 0.07 + r() * 0.1]);
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = (x / (N - 1)) * 2 - 1;
      const v = (y / (N - 1)) * 2 - 1;
      const wu = u + (n(u * 5 + 9, v * 5, 1) - 0.5) * 0.09;
      const wv = v + (n(u * 5, v * 5 + 9, 2) - 0.5) * 0.09;
      let top = -1;
      for (const [bx, by, bz, br] of balls) {
        const d2 = (wu - bx) ** 2 + (wv - by) ** 2;
        if (d2 < br * br) top = Math.max(top, bz * 0.6 + Math.sqrt(br * br - d2));
      }
      h[y * N + x] = top < 0 ? -1 : top + (n(u * 13, v * 13, 4) - 0.5) * 0.035;
    }
  heights.set(kind, h);
  return h;
}

function puff(kind: number, tone: AshTone): HTMLCanvasElement {
  return cached(`vol-puff-${tone.name}-${kind}`, () => {
    const h = height(kind);
    const [cv, g] = offscreen(N, N);
    const img = g.createImageData(N, N);
    const lit = hexToRgb(tone.lit), mid = hexToRgb(tone.mid), dark = hexToRgb(tone.dark);
    const l = Math.hypot(tone.sun[0], tone.sun[1], 0.62);
    const [lx, ly, lz] = [tone.sun[0] / l, tone.sun[1] / l, 0.62 / l];
    const at = (x: number, y: number) => {
      const q = h[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];
      return q < 0 ? 0 : q;
    };
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const here = h[y * N + x];
        const i = (y * N + x) * 4;
        if (here < 0) continue;
        const sx = ((at(x - 2, y) - at(x + 2, y)) * (N / 2)) / 4;
        const sy = ((at(x, y - 2) - at(x, y + 2)) * (N / 2)) / 4;
        const q = Math.hypot(sx, sy, 1);
        const k = clamp((sx * lx + sy * ly + lz) / q);
        // a fold is darker than its surroundings
        const round = (at(x - 9, y) + at(x + 9, y) + at(x, y - 9) + at(x, y + 9)) / 4;
        const fold = clamp(0.62 + (here - round) * 5, 0.28, 1);
        const s = k * fold;
        const a = clamp(s / 0.42);
        const b = clamp((s - 0.42) / 0.5);
        // the rim thins away, so puffs knit together
        const u = (x / (N - 1)) * 2 - 1, v = (y / (N - 1)) * 2 - 1;
        const edge = clamp((0.98 - Math.hypot(u, v)) / 0.2) * clamp((here - 0.02) / 0.16);
        for (let c = 0; c < 3; c++) img.data[i + c] = dark[c] + (mid[c] - dark[c]) * a + (lit[c] - mid[c]) * b;
        img.data[i + 3] = 255 * edge;
      }
    g.putImageData(img, 0, 0);
    return cv;
  });
}

/** One puff on the stage: the middle, the radius, how much of it there is. */
export function putPuff(c: Ctx, kind: number, tone: AshTone, x: number, y: number, r: number, a = 1) {
  if (a <= 0.004 || r < 0.5) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp(a);
  c.drawImage(puff(((kind % KINDS) + KINDS) % KINDS, tone), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = was;
}

/** Bake a tone's puffs ahead of time, so the first frame that needs them is not the one that makes them. */
export const warmPuffs = (tone: AshTone) => {
  for (let i = 0; i < KINDS; i++) puff(i, tone);
};
