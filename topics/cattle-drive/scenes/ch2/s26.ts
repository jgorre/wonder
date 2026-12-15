/**
 * 2.6: a mile of cattle, and a dozen riders. The herd walks on and the camera draws back until
 * all of it is small in the picture: twelve points of light round a mile of cattle.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy } from '../ch1/timing';
import { MILE, between, calm, driveTime, finish, hold, mileBar, paintDrive, ring, spot, theDrive, type Seat } from './drive';
import { ALL } from './s25';

const CUES = cuesFor('2.6', 0.9, [0.5]);
export const T26 = { cues: CUES, seconds: saidBy('2.6', CUES) + 1.6 };

/** All of it, with land all round. */
const WIDE: Seat = { back: MILE * 0.44, side: 380, S: 0.066, py: 342 };

/** The herd gets going again: how long it takes, and how many seconds that costs it, `life` seconds into the shot. */
const START = 1.6;
const lostBy = (life: number) => {
  const x = Math.min(START, Math.max(0, life));
  return x - (x * x) / (2 * START);
};

export function paint26(c: Ctx, f: Frame, held0: number) {
  const { t } = f;
  const late = lostBy(f.life);
  if (f.live) hold.held = held0 + late;
  const time = driveTime(f, f.live ? 0 : late);
  // "How can so few control so many?": the twelve lights swell once, together
  const swell = Math.sin(Math.PI * seg(t, CUES[1] + 0.1, CUES[1] + 2.0)) ** 2;
  const L = paintDrive(c, f, {
    time,
    seat: between(ALL, WIDE, seg(t, 0, T26.seconds - 0.5, calm)),
    wagon: 1,
    spares: 1,
    cast: () => [1, 1 + 0.6 * swell],
  });
  // (the rings of the shot before go as the herd moves off)
  const rings = 1 - seg(t, 0, 0.8);
  if (rings > 0)
    for (const h of theDrive().hands) {
      const [x, y] = spot(L, h);
      ring(c, x, y, rings * 0.85, 12.5);
    }
  // "A mile of cattle…"
  mileBar(c, f, L, time, seg(t, CUES[0] + 0.3, CUES[0] + 1.9, ease.io), 'one mile');
  finish(c, f, L);
}

