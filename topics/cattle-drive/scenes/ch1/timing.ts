/**
 * Chapter 1's timing. The words are said over the picture (the engine's 'flow' captions): each
 * shot gives the moment every sentence arrives, set from how long the narrator takes to say the
 * one before, so the picture's moves land on the words.
 */
import type { Frame } from '../../../../src/engine/canvas';
import type { SceneContext } from '../../../../src/engine/types';
import { spoken, stripTags } from '../../../../src/engine/util';
import { content } from '../../content';
import manifest from '../../voice/manifest.json';

/**
 * How long the narrator takes over each sentence of a shot, in seconds. A shot the take does
 * not say (1.4's one word) plays with its words only: each sentence gets a reading time instead.
 */
export const spokenFor = (id: string): number[] => {
  const clips = (manifest.shots as Record<string, { seconds: number }[] | undefined>)[id];
  if (clips) return clips.map((c) => c.seconds);
  const shot = content.chapters.flatMap((c) => c.shots).find((s) => s.id === id)!;
  return spoken(shot).map((line) => Math.max(0.8, 0.35 * stripTags(line).split(/\s+/).length));
};

/**
 * When each sentence arrives: the first at `start`, each next one once the one before has been
 * said and `gaps[i]` more seconds have gone by (the picture's move between them).
 */
export function cuesFor(id: string, start: number, gaps: number[]): number[] {
  const said = spokenFor(id);
  const out = [start];
  for (let i = 1; i < said.length; i++) out.push(out[i - 1] + said[i - 1] + (gaps[i - 1] ?? 0.45));
  return out;
}

/** The moment the last sentence has been said. */
export const saidBy = (id: string, cues: number[]) => cues[cues.length - 1] + spokenFor(id)[cues.length - 1];

/**
 * A moment set by the words, not by the clock: `u` of the way through sentence `i` of a shot
 * (0 as it begins, 1 as it has been said; a little past 1 is the pause after it). What moves
 * to a sentence is timed with this, so it still lands when the narration is recorded again
 * and every sentence takes a different time to say.
 */
export function wordsOf(id: string, cues: number[]): (i: number, u?: number) => number {
  const said = spokenFor(id);
  return (i, u = 0) => cues[i] + said[i] * u;
}

/**
 * A shot's waiting clock: how many seconds it has been held at its end, waiting on the arrow.
 * It is 0 while the shot's timeline runs, and in a frozen frame (a photograph of the end is
 * always the same one). A shot never ends on a frozen frame (BIBLE, Narration): what a painter
 * does with this clock is the shot's own action going on, and it must begin from nothing at 0.
 * One clock a shot: `const wait = waiting()` beside its painter.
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
/** What the wait brings in, 0 to 1 over its first `over` seconds: slowly, so nothing starts with a jump. */
export const broughtIn = (wait: number, over = 1.5) => {
  const x = Math.min(1, Math.max(0, wait / over));
  return x * x * (3 - 2 * x);
};

/** Tell the player when the words come. */
export function say(ctx: SceneContext, cues: number[]) {
  cues.forEach((at, i) => ctx.cue(i, at));
}
