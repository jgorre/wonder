/**
 * 2.3: the drag. A soft cut to the back third of the herd; then, for the whole of the shot,
 * the camera eases down towards its tail, where the slow and the tired walk in everyone's
 * dust. Three riders are in it: lights in the cloud.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';
import { MILE, between, calm, driveTime, finish, nameTag, paintDrive, spot, theDrive, type Seat } from './drive';
import { NAMES, arriving } from './s22';

const CUES = cuesFor('2.3', 0.9, [0.5, 0.45]);
export const T23 = { cues: CUES, seconds: saidBy('2.3', CUES) + 1.5 };
const at = wordsOf('2.3', CUES);

/** The back third of the herd: the flank riders at the right, the tail and its dust at the left. */
const REAR: Seat = { back: MILE - 2500, side: -30, S: 0.17 };
/** The tail itself, in the dust. */
export const IN_DUST: Seat = { back: MILE - 120, side: -30, S: 0.36 };

const ARRIVE = at(0, 0.34);

export function paint23(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  // "They eat everyone's dust, all day long.": the cloud thickens, and their lights sink into it
  const thick = seg(t, at(2, -0.15), at(2, 0.9), calm);
  const L = paintDrive(c, f, {
    time,
    seat: between(REAR, IN_DUST, seg(t, 0, T23.seconds - 0.4, calm)),
    dust: lerp(1, 1.4, thick),
    cast: (h) => {
      if (h.role === 'drag') {
        const [show, light] = arriving(t, ARRIVE);
        return [show, light * lerp(1, 0.6, thick)];
      }
      return h.role === 'point' || h.role === 'swing' || h.role === 'flank' ? [1, 1] : [0, 0];
    },
  });
  for (const h of theDrive().hands) {
    if (h.role !== 'drag') continue;
    const [x, y] = spot(L, h);
    nameTag(c, f, x, y, NAMES.drag, seg(t, ARRIVE + 0.8, ARRIVE + 1.9), h.side > 0 ? 'nw' : 'sw');
  }
  finish(c, f, L);
}
