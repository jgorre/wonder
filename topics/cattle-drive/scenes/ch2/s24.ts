/**
 * 2.4: the three who do not ride with the herd. The camera rises off the dust and comes down
 * ahead of the leaders: the trail boss out in front, then the chuck wagon rolling on to the
 * next camp. Then across to the sun's side, out of the dust: the spare horses and their wrangler.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy } from '../ch1/timing';
import { between, driveTime, finish, nameTag, paintDrive, spot, theDrive, type Seat } from './drive';
import { NAMES, arriving } from './s22';
import { IN_DUST } from './s23';

const CUES = cuesFor('2.4', 0.9, [0.5, 0.5, 0.5]);
export const T24 = { cues: CUES, seconds: saidBy('2.4', CUES) + 1.5 };

/** Ahead of the herd: its leaders at the left, the boss beyond them, the wagon to the sun's side. */
const AHEAD: Seat = { back: -760, side: 330, S: 0.2 };
/** The chuck wagon and its team. */
const WAGON: Seat = { back: -650, side: 860, S: 0.74 };
/** The spare horses, and then a little closer. */
const HORSES: Seat = { back: 3640, side: 2330, S: 0.2 };
export const HORSES_NEAR: Seat = { back: 3600, side: 2330, S: 0.235 };

const ARRIVE = { boss: CUES[0] + 1.5, cook: CUES[1] + 0.2, wrangler: CUES[2] + 0.75 };
const NAMED = { boss: CUES[0] + 2.2, cook: CUES[1] + 0.8, wrangler: CUES[2] + 1.35 };

export function paint24(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  const up = seg(t, 0.1, CUES[0] + 1.75, ease.io);
  const wagon = seg(t, CUES[1] - 0.3, CUES[1] + 1.9, ease.io);
  const across = seg(t, CUES[2] - 0.6, CUES[2] + 1.9, ease.io);
  const closer = seg(t, CUES[3] - 0.2, T24.seconds - 0.2, ease.io);
  const seat =
    closer > 0 ? between(HORSES, HORSES_NEAR, closer) : across > 0 ? between(WAGON, HORSES, across, 0.75) : wagon > 0 ? between(AHEAD, WAGON, wagon) : between(IN_DUST, AHEAD, up, 1.3);
  // (from the shot before: the dust thins again as the camera rises off it, and the drag riders' names go)
  const settle = seg(t, 0.1, 1.6, ease.io);
  const L = paintDrive(c, f, {
    time,
    seat,
    dust: lerp(1.4, 1, settle),
    wagon: seg(t, CUES[0] + 1.9, CUES[0] + 2.8, ease.out),
    spares: seg(t, CUES[2] - 0.7, CUES[2] + 0.4, ease.out),
    cast: (h) => (h.role === 'boss' || h.role === 'cook' || h.role === 'wrangler' ? arriving(t, ARRIVE[h.role]) : [1, h.role === 'drag' ? lerp(0.6, 1, settle) : 1]),
  });
  const leaving = 1 - seg(t, 0.1, 0.7);
  for (const h of theDrive().hands) {
    const [x, y] = spot(L, h);
    if (h.role === 'drag' && leaving > 0) {
      c.globalAlpha = leaving;
      nameTag(c, f, x, y, NAMES.drag, 1, h.side > 0 ? 'nw' : 'sw');
      c.globalAlpha = 1;
    }
    if (h.role !== 'boss' && h.role !== 'cook' && h.role !== 'wrangler') continue;
    // (the boss's name goes as the camera closes on the wagon, the cook's as it leaves for the horses)
    const stays = h.role === 'boss' ? 1 - seg(wagon, 0.15, 0.6) : h.role === 'cook' ? 1 - seg(across, 0.04, 0.3) : 1;
    if (stays <= 0.003) continue;
    c.globalAlpha = stays;
    nameTag(c, f, x, y, NAMES[h.role], seg(t, NAMED[h.role], NAMED[h.role] + 1.1), h.role === 'boss' ? 'ne' : 'nw', { r: h.role === 'cook' ? 40 : 19 });
    c.globalAlpha = 1;
  }
  finish(c, f, L);
}
