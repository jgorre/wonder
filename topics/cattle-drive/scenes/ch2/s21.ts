/**
 * 2.1: from above, the herd is a slow-moving river. The camera climbs, slowly, the whole time
 * the river is being talked of, until all of it is in the picture, winding across the plain;
 * then its length is measured: one mile.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';
import { MILE, between, calm, driveTime, finish, mileBar, paintDrive, type Seat } from './drive';

const CUES = cuesFor('2.1', 1.0, [0.5]);
export const T21 = { cues: CUES, seconds: saidBy('2.1', CUES) + 1.5 };
const at = wordsOf('2.1', CUES);

/** Over the herd, a few hundred animals below. */
const OPEN: Seat = { back: 4300, side: 0, S: 0.22 };
/** The whole river: leaders to stragglers. */
export const RIVER: Seat = { back: MILE * 0.5, side: -120, S: 0.096 };

export function paint21(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  // one slow climb, from the shot's first moment until both sentences have been said
  const L = paintDrive(c, f, { time, seat: between(OPEN, RIVER, seg(t, 0, at(1, 1), calm)) });
  // "It stretches out a mile or more.": the measure is laid out as the climb comes to rest
  mileBar(c, f, L, time, seg(t, at(1, 0.18), at(1, 1), ease.io), 'one mile');
  finish(c, f, L);
}
