/**
 * A produced shot, and how one shot hands over to the next.
 *
 * Besides the engine's own soft cross-fade (the default: pilot 1.5 into 1.6), the sources
 * hand over from one picture to the next in two ways:
 *   a cut on shared air   the next shot cuts in, and the air (one stage, one seed) does not
 *                         move: `houseShot(T, paint, { cut: true })`.
 *   let go                the next shot opens on the last picture of the one before and lets
 *                         it go while its own subject arrives: `letGo`.
 * (A film growing out of its card on the wall is the wall's own move: a topic meets it in
 * src/home/tile.ts.)
 */
import type { Painter } from '../canvas';
import type { Ctx } from '../draw';
import type { Scene, SceneContext, TopicContent } from '../types';
import { splitSentences } from '../util';

/** When a shot's sentences come, and how long the shot is. */
export interface Plan {
  seconds: number;
  /** When each sentence starts to be said. */
  cues: number[];
  /** When each has been said. */
  ends: number[];
}
export interface PlanOptions {
  /** Seconds before the first sentence. */
  lead?: number;
  /** The breath between sentences (one number, or one per gap). */
  gap?: number | number[];
  /** The least time each sentence gets from its start to the next one's, for a sentence whose picture takes longer than its words. */
  room?: number[];
  /** Seconds after the last word. */
  tail?: number;
}

/** How long a sentence takes to read, for a shot the narrator has no clip for. */
const readTime = (sentence: string) => 0.6 + 0.3 * sentence.trim().split(/\s+/).length;

/**
 * A topic's shot clock, taken from the narrator's clips so the words and the picture keep
 * time. `plan(id)` lays a shot's sentences out: each starts once the one before has been said
 * and a breath has passed, so the narrator never has to hurry and the clock never has to wait.
 * Give it the topic's content and its voice manifest (topics/<slug>/voice/manifest.json).
 * Source: chip-v3 scenes/kit.ts, `plan` (every produced shot of chapters 2 to 7).
 */
export function planner(content: TopicContent, manifest: { shots: Record<string, { seconds: number }[]> }) {
  const shots = new Map(content.chapters.flatMap((ch) => ch.shots).map((s) => [s.id, s]));
  return (id: string, o: PlanOptions = {}): Plan => {
    const sentences = splitSentences(shots.get(id)!.words);
    const clips = manifest.shots[id];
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
  };
}

/**
 * A produced shot: the house look, its painter, and its sentences at their moments. `cut`
 * enters with a hard cut instead of the engine's cross-fade: use it wherever the shot before
 * ends on the picture this one opens on, or on the same air.
 * Source: chip-v3 scenes/kit.ts, `shot`; the pilot's Chapter 1 writes the same lines out in
 * every scene (topics/ai-chip/scenes/ch1.ts).
 */
export function houseShot(T: Plan, paint: Painter, o: { cut?: boolean; label?: number; setup?: (ctx: SceneContext) => void } = {}): Scene {
  return (ctx) => {
    ctx.look('house');
    if (o.cut) ctx.cut();
    ctx.paint(paint, { seconds: T.seconds, ambient: true });
    T.cues.forEach((at, i) => ctx.cue(i, at));
    if (o.label !== undefined) ctx.labelAt(o.label);
    o.setup?.(ctx);
  };
}

/**
 * Open on the last picture of the shot before, and let it go: `draw` paints that picture
 * exactly as it was left, and `gone` (0..1, eased over a second or so) takes it away while
 * this shot's own subject arrives. With a cut in, the viewer sees no join.
 * Source: pilot 1.7 opening on 1.6's blazing map (s17.ts); chip-v3 2.1 and 3.1 opening on
 * the chain (ch2/s21.ts, ch3/s31.ts).
 */
export function letGo(c: Ctx, gone: number, draw: () => void) {
  if (gone >= 1) return;
  c.save();
  c.globalAlpha *= 1 - Math.max(0, gone);
  draw();
  c.restore();
}
