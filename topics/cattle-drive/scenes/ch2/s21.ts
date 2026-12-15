/**
 * 2.1: from above, the herd is a slow-moving river. The camera climbs until the whole of it is
 * in the picture, winding across the plain; then its length is measured: one mile.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy } from '../ch1/timing';
import { MILE, between, driveTime, finish, mileBar, paintDrive, type Seat } from './drive';

const CUES = cuesFor('2.1', 1.0, [0.5]);
export const T21 = { cues: CUES, seconds: saidBy('2.1', CUES) + 1.5 };

/** Over the herd's shoulder, a few hundred animals below. */
const OPEN: Seat = { back: 3100, side: 0, S: 0.25 };
/** The whole river: leaders to stragglers. */
export const RIVER: Seat = { back: MILE * 0.5, side: -120, S: 0.096 };

export function paint21(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  const L = paintDrive(c, f, { time, seat: between(OPEN, RIVER, seg(t, 0.2, CUES[1] + 0.5, ease.io)) });
  // "It stretches out a mile or more."
  mileBar(c, f, L, time, seg(t, CUES[1] + 0.35, CUES[1] + 1.9, ease.io), 'one mile');
  finish(c, f, L);
}
