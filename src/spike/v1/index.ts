/**
 * The v1 stills (docs/art-direction.md): each frame's round 1 beside its latest round.
 * Round 2's pictures are kept in docs/style-spike/v1/round-2/.
 */
import { ROUND3 } from './frames';
import { ROUND1 } from './round1';
import type { Still } from './shared';

export type { Still };
/** Round 1 then round 3 of each frame, so a row of two on the page is one frame, before and after. */
export const V1: Still[] = ROUND1.flatMap((s, i) => [s, ROUND3[i]]);
