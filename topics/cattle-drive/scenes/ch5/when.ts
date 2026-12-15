/**
 * Chapter 5's clock: each shot's moments are set by its words (see ../ch1/timing.ts).
 */
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';

const shot = (id: string, start: number, gaps: number[], after: number) => {
  const cues = cuesFor(id, start, gaps);
  return { cues, seconds: saidBy(id, cues) + after, at: wordsOf(id, cues) };
};

/** The herd against the sun, and a town on the horizon. A quiet after its one sentence. */
export const T51 = shot('5.1', 1.6, [], 3.6);
/** The grass; the pens and the train; the map east. */
export const T52 = shot('5.2', 1.0, [0.7, 0.9], 3.4);
/** The street at night; then the way home at dawn. */
export const T53 = shot('5.3', 1.2, [0.7], 4.2);
/** The map, and what closed the trails, one cause at a time; then the drive once more. */
export const T54 = shot('5.4', 0.9, [0.7, 0.7, 0.6, 1.0, 2.0], 4.6);
/** Today. It ends on its picture, held. */
export const T55 = shot('5.5', 1.6, [0.9, 1.5, 0.8], 7);
