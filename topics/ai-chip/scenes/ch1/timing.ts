/**
 * Chapter 1's two timings. Every shot here has one picture and two tables of when its motions
 * happen: the earlier one (`flow`: the caption grows while the picture moves) and the one for
 * beats (a sentence, then the motion it sets off, never both at once: see captions.ts).
 * The painters read whichever table is in force, so the art is the same in both.
 */
import { beatScript, captionMode, type Beat } from '../../../../src/engine/captions';
import type { SceneContext } from '../../../../src/engine/types';
import { content } from '../../content';

/** The words of a Chapter 1 shot, as beats to be laid out. */
export const script = (id: string) => beatScript(content.chapters[0].shots.find((s) => s.id === id)!.words);

/** The table in force: the one for beats, or the earlier one. */
export const timing = <T>(flow: T, beats: T): T => (captionMode() === 'beats' ? beats : flow);

/** Tell the player when the words come: as beats if the table has them, as cues if not. */
export function say(ctx: SceneContext, T: { cues: number[]; beats?: Beat[] }) {
  if (T.beats) ctx.beats(T.beats);
  else T.cues.forEach((at, i) => ctx.cue(i, at));
}
