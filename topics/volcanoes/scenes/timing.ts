/**
 * The film's clock. The words are said over the picture: a shot gives the moment each sentence
 * begins, set from how long the narrator takes over the one before, and hangs the picture's
 * moves on the words. Record the narration again, and the pictures still land on them.
 */
import type { SceneContext } from '../../../src/engine/types';
import { spoken, stripTags } from '../../../src/engine/util';
import { content } from '../content';
import manifest from '../voice/manifest.json';

/** How long the narrator takes over each sentence of a shot, in seconds (a reading time where there is no clip). */
export const spokenFor = (id: string): number[] => {
  const clips = (manifest.shots as Record<string, { seconds: number }[] | undefined>)[id];
  if (clips) return clips.map((c) => c.seconds);
  const shot = content.chapters.flatMap((c) => c.shots).find((s) => s.id === id)!;
  return spoken(shot).map((line) => Math.max(0.8, 0.35 * stripTags(line).split(/\s+/).length));
};

export interface Clock {
  /** When each sentence begins. */
  cues: number[];
  /** How long the shot runs. */
  seconds: number;
  /** A moment set by the words: `u` of the way through sentence `i` (0 as it begins, 1 as it has been said). */
  at: (i: number, u?: number) => number;
}

/** A shot's clock: the first sentence at `start`, `gaps[i]` seconds of quiet after sentence i, and `after` at the end. */
export function clock(id: string, start: number, gaps: number[], after: number): Clock {
  const said = spokenFor(id);
  const cues = [start];
  for (let i = 1; i < said.length; i++) cues.push(cues[i - 1] + said[i - 1] + (gaps[i - 1] ?? 0.45));
  const n = said.length - 1;
  return { cues, seconds: cues[n] + said[n] + after, at: (i, u = 0) => cues[i] + said[i] * u };
}

/** Tell the player when the words come. */
export function say(ctx: SceneContext, k: Clock) {
  k.cues.forEach((at, i) => ctx.cue(i, at));
}
