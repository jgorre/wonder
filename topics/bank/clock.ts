/**
 * bank: the clock every shot runs on, storyboard or produced. A shot's sentences are timed to
 * the narrator's clips, and its time never stops: past the end of the shot it runs on in real
 * time for as long as the viewer waits on the arrow (BIBLE, "A shot never ends on a frozen frame").
 */
import type { Frame } from '../../src/engine/canvas';
import type { SceneContext } from '../../src/engine/types';
import { ease, seg } from '../../src/engine/draw';
import { clamp, lerp, splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

const clips = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;

export interface Pace {
  /** The moment the last sentence has been said. */
  total: number;
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  at(k: number, f?: number): number;
}

/** The shot's sentences, timed to the narrator's clips: one after another, with a breath between. */
export function pace(ctx: SceneContext): Pace {
  const from: number[] = [];
  const to: number[] = [];
  let t = 0.5;
  splitSentences(ctx.shot.words).forEach((s, k) => {
    const seconds = clips[ctx.shot.id]?.[k]?.seconds ?? 0.4 + s.split(/\s+/).length / 2.6;
    ctx.cue(k, t);
    from.push(t);
    to.push(t + seconds);
    t += seconds + 0.45;
  });
  return {
    total: to[to.length - 1],
    at: (k, f = 0) => {
      if (k >= from.length) throw new Error(`${ctx.shot.id} has no sentence ${k + 1}`);
      return lerp(from[k], to[k], f);
    },
  };
}

/**
 * The shot's time at a frame: the timeline's, to the end of the shot's motion (`seconds`), then
 * real time for as long as the viewer waits.
 */
export function running(seconds: number): (f: Frame) => number {
  let held = -1;
  return (f) => {
    if (f.t < seconds - 0.001) {
      held = -1;
      return f.t;
    }
    if (!f.live) return seconds;
    if (held < 0 || held > f.life) held = f.life;
    return seconds + f.life - held;
  };
}

// ---------------------------------------------------------------- motion

/** 0 → 1 from a, over d seconds, eased. */
export const rise = (t: number, a: number, d = 0.7) => seg(t, a, a + d, ease.io);
/** Where t is in a cycle, 0..1. */
export const cyc = (t: number, period: number, off = 0) => (((t / period + off) % 1) + 1) % 1;
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
/**
 * Things that set off one after another, for ever: number k leaves at t0 + k * every and takes
 * `lasts` seconds. It starts from nothing and has no end, so it has no restart to see.
 */
export function stream(t: number, t0: number, every: number, lasts: number, each: (u: number, k: number) => void) {
  if (t < t0) return;
  for (let k = Math.max(0, Math.ceil((t - t0 - lasts) / every)); k <= Math.floor((t - t0) / every); k++) each(clamp((t - t0 - k * every) / lasts), k);
}
/** A fixed scatter: the same number for the same n, every time. */
export const noise = (n: number) => {
  let h = Math.imul(Math.round(n) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
