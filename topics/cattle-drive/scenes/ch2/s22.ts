/**
 * 2.2: who rides where. The camera comes down to the herd's front, and the two point riders
 * appear beside the leaders, lit and named. Then it draws back along the herd, and the pairs
 * that hold its sides appear in their places: swing, then flank.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy } from '../ch1/timing';
import { MILE, between, driveTime, finish, nameTag, paintDrive, spot, theDrive, type Hand, type Seat } from './drive';
import { RIVER } from './s21';

const CUES = cuesFor('2.2', 0.9, [0.5, 0.45]);
export const T22 = { cues: CUES, seconds: saidBy('2.2', CUES) + 1.5 };

/** At the leaders. */
const FRONT: Seat = { back: 640, side: 0, S: 0.25 };
/** The front two thirds of the herd: the point, the swing and the flank riders all in the picture. */
export const SIDES: Seat = { back: MILE * 0.355, side: 0, S: 0.122 };

/** When each pair arrives, and when it is named. */
const ARRIVE = { point: CUES[0] + 1.25, swing: CUES[1] + 1.1, flank: CUES[1] + 2.5 };
const NAMED = { point: CUES[0] + 2.1, swing: CUES[2] + 0.35, flank: CUES[2] + 0.95 };

/** A hand arriving: it comes up out of nothing as its light comes on, the light a little over-bright at first. */
export function arriving(t: number, at: number): [number, number] {
  const show = seg(t, at, at + 0.8, ease.out);
  return [show, show * (1 + 0.5 * Math.sin(Math.PI * seg(t, at, at + 1.5)) ** 2)];
}

export const NAMES: Record<Hand['role'], string> = { point: 'Point', swing: 'Swing', flank: 'Flank', drag: 'Drag', boss: 'Trail boss', cook: 'Cook', wrangler: 'Wrangler' };

export function paint22(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  const down = seg(t, 0.1, CUES[0] + 1.3, ease.io);
  const back = seg(t, CUES[1] - 0.3, CUES[1] + 4.3, ease.io);
  const seat = back > 0 ? between(FRONT, SIDES, back) : between(RIVER, FRONT, down);
  const L = paintDrive(c, f, {
    time,
    seat,
    cast: (h) => (h.role === 'point' || h.role === 'swing' || h.role === 'flank' ? arriving(t, ARRIVE[h.role]) : [0, 0]),
  });
  for (const h of theDrive().hands) {
    if (h.role !== 'point' && h.role !== 'swing' && h.role !== 'flank') continue;
    const [x, y] = spot(L, h);
    nameTag(c, f, x, y, NAMES[h.role], seg(t, NAMED[h.role], NAMED[h.role] + 1.1), h.side > 0 ? 'nw' : 'se');
  }
  finish(c, f, L);
}
