/**
 * Chapter 4's clock: each shot's moments are set by its words (see ../ch1/timing.ts).
 */
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';

const shot = (id: string, start: number, gaps: number[], after: number) => {
  const cues = cuesFor(id, start, gaps);
  return { cues, seconds: saidBy(id, cues) + after, at: wordsOf(id, cues) };
};

/** The herd on the land; the river comes into the picture on "The first danger: rivers." */
export const T41 = shot('4.1', 1.0, [0.5, 0.7], 2.4);
/** The herd comes up to the bank and stops. */
export const T42 = shot('4.2', 0.9, [0.5, 0.5], 1.8);
/** The line swims; the leaders turn back; the ring; the rider breaks it. It runs on while the ring comes apart. */
export const T43 = shot('4.3', 0.8, [0.5, 0.6, 0.7], 5.2);
/** One sentence, and a long quiet after it. */
export const T44 = shot('4.4', 2.6, [], 5.4);
/** Night. */
export const T45 = shot('4.5', 1.4, [0.7], 2.6);
/** The thunder comes on its first words. */
export const T46 = shot('4.6', 1.5, [], 3.0);
export const T47 = shot('4.7', 0.8, [0.5, 0.6], 2.0);
/** It ends in stillness: a long hold after "Cowboys called it milling." */
export const T48 = shot('4.8', 0.8, [0.7, 1.2], 4.2);
