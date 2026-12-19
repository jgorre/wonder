/**
 * Many small things at once: a field of points each on its own beat, and a flow of them from
 * one place to their resting places. Both are drawn as a few batched paths, one per level of
 * brightness, so thousands cost no more than a handful of fills.
 */
import { clamp, ease, hexMix, lerp, rgba, seg, type Ctx } from '../draw';
import { prng } from '../util';
import type { Palette } from './palette';

// ---------------------------------------------------------------- a field that flickers

/** A square lattice of `n` × `n` points, each with its own beat. Positions are shares of the field's side, about its middle. */
export interface Lattice {
  pts: Float32Array;
  n: number;
  count: number;
}
export function lattice(n: number, seed: number): Lattice {
  const rand = prng(seed);
  const pts: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n - 0.5;
      const y = (j + 0.5) / n - 0.5;
      // where it is, how far from the middle, how fast it flicks, and where in its beat it starts
      pts.push(x, y, Math.hypot(x, y) / 0.707, 1.4 + rand() * 4.2, rand() * 6.283);
    }
  return { pts: new Float32Array(pts), n, count: n * n };
}

const LEVELS = 4;

/**
 * A field of points flicking on and off, each on its own beat, with slow waves of work
 * rolling across them. Drawn about (0, 0), `side` across. `amount` (0..1) brings them in from
 * the middle outwards; `clock` is the film's clock (`frame.film`), so they never skip a beat
 * across a cut; `busy` (0..1) is how many are lit at once.
 * Source: pilot 1.4 to 1.6, the chip's switches (scenes/ch1/symbols.ts, `switches`).
 */
export function twinkle(c: Ctx, p: Palette, L: Lattice, side: number, clock: number, amount = 1, busy = 0.5) {
  if (amount <= 0.003) return;
  const P = L.pts;
  const dot = Math.max(1.3, (side / L.n) * 0.46);
  const paths: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
  for (let i = 0; i < L.count; i++) {
    const since = amount * 1.6 - P[i * 5 + 2];
    if (since <= 0) continue;
    const x = P[i * 5] * side;
    const y = P[i * 5 + 1] * side;
    // on or off, on its own beat; a soft edge so a point fades rather than snaps
    const beat = Math.sin(clock * P[i * 5 + 3] + P[i * 5 + 4]);
    const wave = Math.sin((x * 0.86 + y * 0.5) / (side * 0.196) - clock * 2.1);
    const v = clamp((beat + wave * 0.9 - 0.75 + busy * 1.3) * 1.6) * Math.min(1, since / 0.35);
    if (v < 0.06) continue;
    paths[Math.min(LEVELS - 1, Math.floor(v * LEVELS))].rect(x - dot / 2, y - dot / 2, dot, dot);
  }
  const soft = hexMix(p.pale, p.hot, 0.6);
  paths.forEach((path, level) => {
    c.fillStyle = rgba(level === LEVELS - 1 ? '#FFFFFF' : soft, 0.25 + 0.75 * ((level + 1) / LEVELS));
    c.fill(path);
  });
}

// ---------------------------------------------------------------- a flow that pours

/** Where every particle of a pour comes to rest, when it leaves, and its own beat once it has landed. */
export interface Pour {
  p: Float32Array;
  n: number;
}
/**
 * Lay a pour out once. `order(x, y, rand)` says when each leaves, 0 (first) to 1 (last): the
 * side nearest the source should fill first, with a little chance in it.
 */
export function pourOf(targets: [number, number][], seed: number, order: (x: number, y: number, rand: () => number) => number): Pour {
  const rand = prng(seed);
  const out: number[] = [];
  for (const [x, y] of targets) out.push(x, y, clamp(order(x, y, rand)), (rand() - 0.5) * 2, (rand() - 0.5) * 2, 0.5 + rand() * 2.2, rand() * 6.283);
  return { p: new Float32Array(out), n: targets.length };
}

export interface PourNow {
  /** The shot's clock, and the film's (for the beat of those that have landed). */
  t: number;
  film: number;
  /** When the first leaves and the last has landed, and how long one is in flight. */
  window: [number, number];
  flight?: number;
  /** Where they come from, and how wide that place is. */
  from: [number, number];
  spread?: number;
  /** How large one is at rest. */
  size: number;
  /** 0..1: every one of them brighter (a blaze). */
  blaze?: number;
  /** 0..1: taken away again, the last to arrive first. */
  drain?: number;
}

/**
 * A flow of particles from one place to their resting places: out of the source in a stream,
 * each along its own shallow arc, small and soft in flight and lighting as it lands; then
 * each flicks on its own beat.
 * Source: pilot 1.6, the switches pouring out across the world (s16.ts, `world`); chip-v3
 * 3.1, sand poured into a heap, is the same move with its own grains (ch3/s31.ts).
 */
export function pour(c: Ctx, p: Palette, P: Pour, now: PourNow) {
  const D = P.p;
  const flight = now.flight ?? 0.95;
  const span = now.window[1] - now.window[0] - flight;
  const spread = now.spread ?? 40;
  const blaze = now.blaze ?? 0;
  const drain = now.drain ?? 0;
  const paths = [0, 1, 2, 3].map(() => new Path2D());
  for (let i = 0; i < P.n; i++) {
    const o = i * 7;
    const u = (now.t - now.window[0] - D[o + 2] * span) / flight;
    if (u <= 0) continue;
    if (drain > 0 && D[o + 2] > 1 - drain * 1.05) continue;
    let x = D[o];
    let y = D[o + 1];
    let level: number;
    let size = now.size;
    if (u < 1) {
      // in flight: out of the source, along a shallow arc, landing softly
      const e = ease.io(u);
      x = lerp(now.from[0] + D[o + 3] * spread, x, e);
      y = lerp(now.from[1] + D[o + 4] * spread, y, e) + D[o + 4] * 70 * Math.sin(Math.PI * e);
      // (in flight they are small and soft: a stream, not a flicker; they light as they land)
      level = 1;
      size = now.size * lerp(0.5, 0.9, e);
    } else {
      // landed: flicking on and off on its own beat
      const beat = 0.5 + 0.5 * Math.sin(now.film * D[o + 5] + D[o + 6]);
      const fresh = 1 - seg(u, 1, 1.6);
      level = Math.min(3, Math.floor((0.25 + 0.5 * beat + fresh + blaze * 0.9) * 2.4));
    }
    paths[level].rect(x - size / 2, y - size / 2, size, size);
  }
  const levels = [rgba(hexMix(p.line, p.pale, 0.25), 0.62), rgba(p.pale, 0.8), rgba(hexMix(p.pale, p.hot, 0.73), 0.95), '#FFFFFF'];
  paths.forEach((path, level) => {
    c.fillStyle = levels[level];
    c.fill(path);
  });
}
