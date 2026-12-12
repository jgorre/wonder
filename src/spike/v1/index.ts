/**
 * The v1 stills (docs/art-direction.md): each frame's round 1 and round 2, side by side.
 */
import { ROUND1 } from './round1';
import { ROUND2 } from './round2';
import type { Still } from './shared';

export type { Still };
/** Round 1 then round 2 of each frame, so a row of two on the page is one frame, before and after. */
export const V1: Still[] = ROUND1.flatMap((s, i) => [s, ROUND2[i]]);
