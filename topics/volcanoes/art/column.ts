/**
 * The ash column over a vent: puffs leave the vent one after another, fast, slow down as they
 * climb, swell, and spread where the column has nowhere further up to go.
 */
import { clamp, lerp, prng, type Ctx } from '../../../src/engine/draw';
import { putPuff, type AshTone } from './puffs';

export interface Column {
  vent: [number, number];
  /** Seconds since the eruption began; the column is as tall as this allows. */
  since: number;
  /** Seconds it has gone on for; Infinity for one that is still going. */
  lasted?: number;
  /** How high a puff ends up, and how long it takes to all but get there. */
  height: number;
  climb: number;
  /** Half-width at the vent, and how much wider for each unit climbed. */
  width: number;
  spread: number;
  /** Puffs a second. */
  rate: number;
  /** Puff radius at the vent and at the top. */
  small: number;
  large: number;
  tone: AshTone;
  /** Sideways drift of the top, in units (wind). */
  wind?: number;
  /** How far the flat top spreads out (an umbrella), in units. */
  umbrella?: number;
  /** How long a puff lasts, in climbs (2.6 unless said): longer, and the top goes on spreading. */
  linger?: number;
  seed?: number;
  alpha?: number;
}

interface P { x: number; y: number; r: number; a: number; kind: number; z: number; u: number }
const pool: P[] = [];

/** Every puff alive at this moment, back to front. `each` may draw something with it (a glow near the vent). */
export function column(c: Ctx, o: Column, each?: (p: P) => void) {
  const { vent: [vx, vy], since, rate } = o;
  if (since <= 0) return;
  const linger = o.linger ?? 2.6;
  const life = o.climb * linger;
  const last = Math.floor(Math.min(since, o.lasted ?? Infinity) * rate);
  const first = Math.max(0, Math.ceil((since - life) * rate));
  pool.length = 0;
  for (let i = first; i <= last; i++) {
    const r = prng((o.seed ?? 1) * 7919 + i * 104729);
    const born = (i + r() * 0.8) / rate;
    const age = since - born;
    if (age <= 0) continue;
    const u = age / o.climb;
    // fast out of the vent, then slower and slower: it is carried up by its own heat
    const rise = 1 - Math.exp(-2.1 * u);
    const side = r() * 2 - 1;
    const z = r();
    const tall = o.height * (0.86 + 0.14 * r()) * rise;
    const half = o.width + o.spread * tall;
    const top = clamp((rise - 0.72) / 0.28);
    const out = (o.umbrella ?? 0) * top * top * clamp(u / (linger - 0.6)) * (0.35 + 0.65 * r());
    const swirl = Math.sin(u * 2.4 + r() * 6.28) * half * 0.16;
    const x = vx + side * half * (0.72 + 0.28 * z) + side * 1.5 * out + (o.wind ?? 0) * rise * rise + swirl;
    const y = vy - tall + Math.abs(side) * out * 0.05 + (1 - z) * half * 0.1;
    const size = lerp(o.small, o.large, Math.pow(rise, 0.9)) * (0.72 + 0.56 * r());
    const a = clamp(age / 0.25) * (1 - clamp((u - linger + 0.7) / 0.7));
    pool.push({ x, y, r: size, a, kind: Math.floor(r() * 9), z: z - Math.abs(side) * 0.5, u: rise });
  }
  pool.sort((p, q) => p.z - q.z);
  for (const p of pool) {
    putPuff(c, p.kind, o.tone, p.x, p.y, p.r, p.a * (o.alpha ?? 1));
    each?.(p);
  }
  return pool.length;
}
