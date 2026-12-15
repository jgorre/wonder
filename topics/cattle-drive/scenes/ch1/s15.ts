/**
 * 1.5: the answer. The two steers come forward, level, side by side: $2 in Texas, $40 or more
 * in Chicago. Then the same thing counted out: one coin, and twenty.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { seg, type Ctx } from '../../../../src/engine/draw';
import { paintPair } from './pair';
import { cuesFor, saidBy } from './timing';

const CUES = cuesFor('1.5', 1.0, [0.5]);
export const T15 = { cues: CUES, seconds: saidBy('1.5', CUES) + 1.5 };

export function paint15(c: Ctx, f: Frame) {
  const { t } = f;
  paintPair(c, f, {
    // the line is gone: the two come forward to fill the picture
    stage: seg(t, 0.05, 1.5),
    show: 1,
    worth: 1,
    // "In Chicago, it could sell for $40 or more."
    named: seg(t, CUES[0] - 0.1, CUES[0] + 0.8),
    known: seg(t, CUES[0] + 1.3, CUES[0] + 2.2),
    // "Twenty times as much."
    coins: seg(t, CUES[1] - 0.1, CUES[1] + 1.5),
  });
}
