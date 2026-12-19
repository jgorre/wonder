/**
 * chip-v3: what the produced chapters (2 to 7) share. A shot's clock, taken from the narrator's
 * clips so the words and the picture keep time; the frame every shot is painted in (the air of
 * Chapter 1, the breathing camera); and a few ways of writing on the picture.
 *
 * Chapter 1 is the pilot's gold-standard art and keeps its own hand-set tables (ch1/timing.ts).
 */
import type { Frame, Painter } from '../../../src/engine/canvas';
import { LOW, type Ring } from '../../../src/engine/atmosphere';
import { clamp, ease, legible, lerp, rgba, seg, type Ctx } from '../../../src/engine/draw';
import { camera, SANS, SERIF } from '../../../src/engine/house';
import type { Scene, SceneContext } from '../../../src/engine/types';
import { splitSentences } from '../../../src/engine/util';
import { content } from '../content';
import { airAt, chapterAir, CHIP } from '../look';
import manifest from '../voice/manifest.json';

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
  let t = o.lead ?? 0.3;
  sentences.forEach((_, i) => {
    cues.push(t);
    ends.push(t + long(i));
    const gap = Array.isArray(o.gap) ? (o.gap[i] ?? 0.36) : (o.gap ?? 0.36);
    t = Math.max(t + long(i) + gap, t + (o.room?.[i] ?? 0));
  });
  const last = sentences.length - 1;
  const seconds = Math.max(ends[last] + (o.tail ?? 1.0), cues[last] + (o.room?.[last] ?? 0));
  return { seconds: Math.round(seconds * 100) / 100, cues, ends };
}

/** A produced shot: the house look, its painter, and its sentences at their moments. */
export function shot(T: Plan, paint: Painter, o: { cut?: boolean; ownLoop?: boolean; label?: number; setup?: (ctx: SceneContext) => void } = {}): Scene {
  return (ctx) => {
    ctx.look('house');
    if (o.cut) ctx.cut();
    if (o.ownLoop) ctx.ownLoop();
    ctx.paint(paint, { seconds: T.seconds, ambient: true });
    T.cues.forEach((at, i) => ctx.cue(i, at));
    if (o.label !== undefined) ctx.labelAt(o.label);
    o.setup?.(ctx);
  };
}

// ---------------------------------------------------------------- the wait

/**
 * A shot's waiting clock: how long it has been held at its end, in seconds. 0 while its
 * timeline runs, and in a frozen frame (so a photograph of the end is always the same one).
 *
 * A shot never ends on a frozen frame (BIBLE, Narration): while the viewer waits on the arrow,
 * the shot's own action repeats or goes on. A painter reads this clock for what it does then.
 * Whatever it drives must start from nothing at 0, so the wait begins exactly where the shot
 * ended. One clock a shot: `const wait = waiting()` beside its painter.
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
 * matter of time (waves that roll, a stream that runs), so that it simply does not stop.
 */
export function onward() {
  const wait = waiting();
  return (f: Frame) => f.t + wait(f);
}
/**
 * A waiting loop, handed across a cut. If the next shot cuts in on this one's last frame, what
 * the loop was doing when the viewer moved on must not vanish: the shot being left says where
 * its loop is (`leave`, every live frame), and the shot after the cut asks (`take`) and lets
 * it finish. `take` gives null if that shot was reached any other way.
 */
export function handover<T>() {
  let left: { film: number; v: T | null } = { film: -1, v: null };
  let entered: { origin: number; v: T | null } = { origin: NaN, v: null };
  return {
    leave(f: Frame, v: T) {
      if (f.live) left = { film: f.film, v };
    },
    take(f: Frame): T | null {
      if (!f.live) return null;
      // (a shot's film clock and its own run together, so the gap between them tells one showing of it from the next)
      const origin = f.film - f.life;
      if (!(Math.abs(origin - entered.origin) < 0.01)) entered = { origin, v: f.life < 0.5 && Math.abs(origin - left.film) < 0.25 ? left.v : null };
      return entered.v;
    },
  };
}
/**
 * The wait, slowing: `w` seconds of waiting, as time that eases from full speed down to `rate`
 * of it over about `over` seconds. For motion that should go on, but more calmly than it played.
 */
export const slowing = (w: number, rate: number, over = 2) => w - (1 - rate) * (w - over * (1 - Math.exp(-w / over)));
/** 0 → 1 over the first `over` seconds of the wait: how a waiting loop comes in, from nothing. */
export const settle = (w: number, over = 1.5) => ease.io(clamp(w / over));

// ---------------------------------------------------------------- the frame

/** The one air the whole film sits in (Chapter 1's), so a cut never moves an orb. */
export const AIR_SEED = 11;

/**
 * Paint a shot's frame: the air behind, the subject through the breathing camera, the air
 * over it, the grain. `intensity` is the atmosphere's dial (low unless the shot is a
 * spectacle) and `glow` how brightly the subject lights the air.
 */
export function stage(c: Ctx, f: Frame, o: { intensity?: number; glow?: number; rings?: Ring[]; bloom?: number }, draw: () => void) {
  const air = chapterAir(AIR_SEED, o.rings ?? [], o.bloom ?? 0.4);
  const at = airAt(f, o.intensity ?? LOW, o.glow ?? 0.8);
  camera(c, f.film, () => {
    air.behind(c, at);
    draw();
    air.over(c, at);
  });
  air.grain(c, at);
}

// ---------------------------------------------------------------- small helpers

/** 0 → 1 → 0 across a..b, with soft ends: something that comes and goes. */
export const pulse = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)) ** 2;
/** Up over `rise` seconds from `a`, and down again over `fall` seconds before `b`. */
export const during = (t: number, a: number, b: number, rise = 0.5, fall = rise) => seg(t, a, a + rise, ease.io) * (1 - seg(t, b - fall, b, ease.io));
/** A hairline in the chapter's pale light. */
export function hairline(c: Ctx, a: number, w = 1.4, color = CHIP.pale) {
  c.strokeStyle = rgba(color, clamp(a));
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
/** A straight stroke. */
export function stroke(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

/** Words set in the caption's serif, in the picture: a number being counted, a name. */
export function serif(c: Ctx, str: string, x: number, y: number, size: number, color = CHIP.ink, a = 1, align: CanvasTextAlign = 'center', weight = 420) {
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
export function figures(c: Ctx, str: string, x: number, y: number, size: number, color = CHIP.pale, a = 1, align: CanvasTextAlign = 'center', weight = 500) {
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
  let at = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  [...str].forEach((ch, i) => {
    c.fillText(ch, at + widths[i] / 2, y);
    at += widths[i];
  });
  c.restore();
}
/** A size for painted words that stays readable on a small screen. */
export const size = (f: Frame, px: number, min = 11) => legible(px, f, min);

export { lerp };

/** The one warm light in a cool film: whatever is the odd one out (a genius, a stray atom, a fault). */
export const WARM = { amber: '#FF9E2C', gold: '#FFCB6B', hot: '#FFF2D8' };
