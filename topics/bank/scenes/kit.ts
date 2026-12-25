/**
 * bank: what every shot shares. A shot's clock, taken from the narrator's clips so the words
 * and the picture keep time; the frame every shot is painted in (the film's one air, the
 * breathing camera); and a few ways of moving and of writing on the picture.
 *
 * The chip film (topics/chip-v3) is the visual reference; this is its way of working.
 */
import type { Frame, Painter } from '../../../src/engine/canvas';
import { LOW, type Ring } from '../../../src/engine/atmosphere';
import { clamp, ease, legible, lerp, rgba, seg, TAU, type Ctx } from '../../../src/engine/draw';
import { camera, SANS, SERIF } from '../../../src/engine/house';
import type { Scene, SceneContext } from '../../../src/engine/types';
import { splitSentences } from '../../../src/engine/util';
import { content } from '../content';
import { airAt, filmAir, G } from '../look';
import manifest from '../voice/manifest.json';

export { clamp, ease, lerp, rgba, seg, TAU, type Ctx, type Frame };

// ---------------------------------------------------------------- the clock

const CLIPS = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;
const SHOTS = new Map(content.chapters.flatMap((ch) => ch.shots).map((s) => [s.id, s]));
/** How long a sentence takes to read, for a shot the narrator has no clip for. */
const readTime = (sentence: string) => 0.6 + 0.3 * sentence.trim().split(/\s+/).length;

/** When a shot's sentences come, and how long the shot is. */
export interface Plan {
  seconds: number;
  /** When each sentence starts to be said. */
  cues: number[];
  /** When each has been said. */
  ends: number[];
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  at(k: number, f?: number): number;
}

/**
 * Lay a shot's sentences out on its clock. Each starts once the one before has been said and
 * a breath has passed, so the narrator never has to hurry and the clock never has to wait.
 *   lead   seconds before the first sentence
 *   gap    the breath between sentences (one number, or one per gap)
 *   room   the least time each sentence gets from its start to the next one's, for a sentence
 *          whose picture takes longer than its words
 *   tail   seconds after the last word
 */
export function plan(id: string, o: { lead?: number; gap?: number | number[]; room?: number[]; tail?: number } = {}): Plan {
  const sentences = splitSentences(SHOTS.get(id)!.words);
  const clips = CLIPS[id];
  const long = (i: number) => (clips && clips.length === sentences.length ? clips[i].seconds : readTime(sentences[i]));
  const cues: number[] = [];
  const ends: number[] = [];
  let t = o.lead ?? 0.5;
  sentences.forEach((_, i) => {
    cues.push(t);
    ends.push(t + long(i));
    const gap = Array.isArray(o.gap) ? (o.gap[i] ?? 0.4) : (o.gap ?? 0.4);
    t = Math.max(t + long(i) + gap, t + (o.room?.[i] ?? 0));
  });
  const last = sentences.length - 1;
  const seconds = Math.max(ends[last] + (o.tail ?? 1.0), cues[last] + (o.room?.[last] ?? 0));
  return {
    seconds: Math.round(seconds * 100) / 100,
    cues,
    ends,
    at: (k, f = 0) => {
      if (k >= cues.length) throw new Error(`${id} has no sentence ${k + 1}`);
      return lerp(cues[k], ends[k], f);
    },
  };
}

/** A produced shot: the house look, its painter, and its sentences at their moments. */
export function shot(T: Plan, paint: Painter, o: { cut?: boolean; setup?: (ctx: SceneContext) => void } = {}): Scene {
  return (ctx) => {
    ctx.look('house');
    if (o.cut) ctx.cut();
    // (every shot here keeps itself alive while it waits: its clock runs on)
    ctx.ownLoop();
    ctx.paint(paint, { seconds: T.seconds, ambient: true });
    T.cues.forEach((at, i) => ctx.cue(i, at));
    o.setup?.(ctx);
  };
}

// ---------------------------------------------------------------- the wait

/**
 * A shot's waiting clock: how long it has been held at its end, in seconds. 0 while its
 * timeline runs, and in a frozen frame (so a photograph of the end is always the same one).
 * A shot never ends on a frozen frame: while the viewer waits on the arrow, the shot's own
 * action repeats or goes on, and a painter reads this clock for what it does then.
 */
export function waiting() {
  let held = -1;
  return (f: Frame) => {
    if (!f.live || f.t < f.duration - 0.001) {
      held = -1;
      return 0;
    }
    if (held < 0) held = f.life;
    return Math.max(0, f.life - held);
  };
}
/**
 * A shot's own clock, running on after its timeline has ended: the timeline's time, plus
 * however long the shot has been held at its end. For a picture whose motion is already a
 * matter of time (a stream that runs, a light that breathes), so that it simply does not stop.
 */
export function onward() {
  const wait = waiting();
  return (f: Frame) => f.t + wait(f);
}

// ---------------------------------------------------------------- the frame

/** The one air the whole film sits in, so a join never moves an orb. */
export const AIR_SEED = 23;

/**
 * Paint a shot's frame: the air behind, the subject through the breathing camera, the air
 * over it, the grain. `intensity` is the atmosphere's dial (low unless the shot is a
 * spectacle) and `glow` how brightly the subject lights the air.
 */
export function stage(c: Ctx, f: Frame, o: { intensity?: number; glow?: number; rings?: Ring[]; bloom?: number }, draw: () => void) {
  const air = filmAir(AIR_SEED, o.rings ?? [], o.bloom ?? 0.4);
  const at = airAt(f, o.intensity ?? LOW, o.glow ?? 0.8);
  camera(c, f.film, () => {
    air.behind(c, at);
    draw();
    air.over(c, at);
  });
  air.grain(c, at);
}

// ---------------------------------------------------------------- motion

/** 0 → 1 from `a`, over `d` seconds, eased in and out. */
export const rise = (t: number, a: number, d = 0.8) => seg(t, a, a + d, ease.io);
/** 0 → 1 → 0 across a..b, with soft ends: something that comes and goes. */
export const pulse = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)) ** 2;
/** Up over `up` seconds from `a`, and down again over `down` seconds before `b`. */
export const during = (t: number, a: number, b: number, up = 0.5, down = up) => seg(t, a, a + up, ease.io) * (1 - seg(t, b - down, b, ease.io));
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
/** A slow breath between lo and hi. */
export const breath = (t: number, lo = 0.7, hi = 1, rate = 1.6, phase = 0) => lerp(lo, hi, 0.5 + 0.5 * Math.sin(t * rate + phase));
/**
 * Things that set off one after another, for ever: number k leaves at t0 + k * every and takes
 * `lasts` seconds. It starts from nothing and has no end, so it has no restart to see.
 */
export function stream(t: number, t0: number, every: number, lasts: number, each: (u: number, k: number) => void) {
  if (t < t0) return;
  for (let k = Math.max(0, Math.ceil((t - t0 - lasts) / every)); k <= Math.floor((t - t0) / every); k++) each(clamp((t - t0 - k * every) / lasts), k);
}
/** A fixed scatter: the same number (0..1) for the same n, every time. */
export const noise = (n: number) => {
  let h = Math.imul(Math.round(n) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A point on a curve through one control point. */
export const along = (u: number, x0: number, y0: number, qx: number, qy: number, x1: number, y1: number): [number, number] => {
  const v = 1 - u;
  return [v * v * x0 + 2 * v * u * qx + u * u * x1, v * v * y0 + 2 * v * u * qy + u * u * y1];
};

// ---------------------------------------------------------------- strokes

/** A hairline in the film's pale light. */
export function hairline(c: Ctx, a: number, w = 1.4, color = G.pale) {
  c.strokeStyle = rgba(color, clamp(a));
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash([]);
}
/** A straight stroke. */
export function stroke(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
/** Draw at an opacity; nothing at all when it is invisible. */
export function fade(c: Ctx, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  draw();
  c.restore();
}
/** Draw with the origin moved to (x, y), scaled and turned. */
export function at(c: Ctx, x: number, y: number, draw: () => void, s = 1, turn = 0) {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  if (s !== 1) c.scale(Math.max(s, 0.0001), Math.max(s, 0.0001));
  draw();
  c.restore();
}

// ---------------------------------------------------------------- words in the picture

/** Words set in the caption's serif, in the picture: a number being counted, a name. */
export function serif(c: Ctx, str: string, x: number, y: number, size: number, color = G.ink, a = 1, align: CanvasTextAlign = 'center', weight = 420) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${weight} ${size}px ${SERIF}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str, x, y);
  c.restore();
}
/** Figures in the sans, every digit in a cell of the same width, so a changing number does not jitter. */
export function figures(c: Ctx, str: string, x: number, y: number, size: number, color = G.pale, a = 1, align: CanvasTextAlign = 'center', weight = 500) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${weight} ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  const cell = c.measureText('0').width;
  const widths = [...str].map((ch) => (/\d/.test(ch) ? cell : c.measureText(ch).width));
  const total = widths.reduce((sum, w) => sum + w, 0);
  let x0 = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  [...str].forEach((ch, i) => {
    c.fillText(ch, x0 + widths[i] / 2, y);
    x0 += widths[i];
  });
  c.restore();
}
/** A size for painted words that stays readable on a small screen. */
export const size = (f: Frame, px: number, min = 11) => legible(px, f, min);
/** A whole number with its thousands marked: 10,000. */
export const thousands = (n: number) => Math.round(n).toLocaleString('en-US');
