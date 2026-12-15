/**
 * 2.3: the drag. The camera travels back down the herd to its tail, where the slow and the
 * tired walk in everyone's dust. Three riders are in it: lights in the cloud.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy } from '../ch1/timing';
import { MILE, between, driveTime, finish, nameTag, paintDrive, spot, theDrive, type Seat } from './drive';
import { NAMES, SIDES, arriving } from './s22';

const CUES = cuesFor('2.3', 0.9, [0.5, 0.45]);
export const T23 = { cues: CUES, seconds: saidBy('2.3', CUES) + 1.5 };

/** The tail of the herd, and then closer: into the dust. */
const TAIL: Seat = { back: MILE - 420, side: -30, S: 0.3 };
export const IN_DUST: Seat = { back: MILE - 120, side: -30, S: 0.36 };

const ARRIVE = CUES[0] + 1.5;

export function paint23(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  const there = seg(t, 0.1, CUES[0] + 1.9, ease.io);
  const closer = seg(t, CUES[1] - 0.2, T23.seconds - 0.3, ease.io);
  const seat = closer > 0 ? between(TAIL, IN_DUST, closer) : between(SIDES, TAIL, there, 0.5);
  // "They eat everyone's dust, all day long.": the cloud thickens, and their lights sink into it
  const thick = seg(t, CUES[2] - 0.4, CUES[2] + 2.2, ease.io);
  const L = paintDrive(c, f, {
    time,
    seat,
    dust: lerp(1, 1.4, thick),
    cast: (h) => {
      if (h.role === 'drag') {
        const [show, light] = arriving(t, ARRIVE);
        return [show, light * lerp(1, 0.6, thick)];
      }
      return h.role === 'point' || h.role === 'swing' || h.role === 'flank' ? [1, 1] : [0, 0];
    },
  });
  const leaving = 1 - seg(t, 0.1, 0.7);
  for (const h of theDrive().hands) {
    const [x, y] = spot(L, h);
    if (h.role === 'drag') nameTag(c, f, x, y, NAMES.drag, seg(t, ARRIVE + 0.8, ARRIVE + 1.9), h.side > 0 ? 'nw' : 'sw');
    // (the names of the shot before go as the camera leaves)
    else if (leaving > 0 && (h.role === 'point' || h.role === 'swing' || h.role === 'flank')) {
      c.globalAlpha = leaving;
      nameTag(c, f, x, y, NAMES[h.role], 1, h.side > 0 ? 'nw' : 'se');
      c.globalAlpha = 1;
    }
  }
  finish(c, f, L);
}
