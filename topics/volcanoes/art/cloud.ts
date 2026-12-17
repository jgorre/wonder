/**
 * Clouds that are not a steady column: the dust off a landslide, the burst of an explosion.
 * Each is a list of puffs, every one of them placed by the moment alone.
 */
import { clamp, type Ctx } from '../../../src/engine/draw';
import { putPuff, type AshTone } from './puffs';

export interface Puff {
  x: number;
  y: number;
  r: number;
  a: number;
  kind: number;
  /** Nearer puffs (higher) are drawn over farther ones. */
  z: number;
  tone?: AshTone;
}

const list: Puff[] = [];
/** Collect puffs with `add`, then they are drawn back to front. */
export function cloud(c: Ctx, tone: AshTone, fill: (add: (p: Puff) => void) => void, alpha = 1) {
  list.length = 0;
  fill((p) => {
    if (p.a > 0.004 && p.r > 0.5) list.push(p);
  });
  list.sort((p, q) => p.z - q.z);
  for (const p of list) putPuff(c, p.kind, p.tone ?? tone, p.x, p.y, p.r, clamp(p.a) * alpha);
  return list.length;
}

/** How far something thrown out fast and slowed by the air has gone after `age` seconds: `reach` in the end, most of it in the first `quick` seconds. */
export const thrown = (age: number, reach: number, quick: number) => (age <= 0 ? 0 : reach * (1 - Math.exp(-age / quick)));
