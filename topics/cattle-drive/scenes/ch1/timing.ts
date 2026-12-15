/**
 * Chapter 1's timing. The words are said over the picture (the engine's 'flow' captions): each
 * shot gives the moment every sentence arrives, set from how long the narrator takes to say the
 * one before, so the picture's moves land on the words.
 */
import type { SceneContext } from '../../../../src/engine/types';
import manifest from '../../voice/manifest.json';

/** How long the narrator takes over each sentence of a shot, in seconds. */
export const spokenFor = (id: string): number[] => (manifest.shots as Record<string, { seconds: number }[]>)[id].map((c) => c.seconds);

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

/** Tell the player when the words come. */
export function say(ctx: SceneContext, cues: number[]) {
  cues.forEach((at, i) => ctx.cue(i, at));
}
