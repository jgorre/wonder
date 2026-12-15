/**
 * 2.4: the three who do not ride with the herd. A soft cut to the land ahead of the leaders:
 * the trail boss out in front. The camera eases, slowly, up and in to the chuck wagon rolling
 * on beside him to the next camp. Then a second soft cut, to the sun's side of the herd, out
 * of its dust: the spare horses and their wrangler, the cattle going by below them.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';
import { between, calm, driveTime, finish, nameTag, paintDriveCut, spot, theDrive, type Seat } from './drive';
import { NAMES, arriving } from './s22';

const CUES = cuesFor('2.4', 0.9, [0.5, 0.5, 0.5]);
export const T24 = { cues: CUES, seconds: saidBy('2.4', CUES) + 1.5 };
const at = wordsOf('2.4', CUES);

/** Ahead of the herd: its leaders at the left, the boss beyond them, the wagon's place above. */
const AHEAD: Seat = { back: -620, side: 250, S: 0.27 };
/** The chuck wagon and its team. */
const WAGON: Seat = { back: -700, side: 800, S: 0.58 };
/** The spare horses, with the cattle going by below them; and then a very little closer. */
const HORSES: Seat = { back: 4400, side: 1305, S: 0.17 };
export const HORSES_NEAR: Seat = { back: 4400, side: 1305, S: 0.19 };

const ARRIVE = { boss: at(0, 0.44), cook: at(1, 0.06), wrangler: at(2, 0.34) };
const NAMED = { boss: at(0, 0.65), cook: at(1, 0.24), wrangler: at(2, 0.62) };
/** The soft cut to the horses: when it begins (as the wagon has been spoken of), and how long it takes. */
const CUT = { at: at(2, -0.3), takes: 0.8 };

export function paint24(c: Ctx, f: Frame) {
  const { t } = f;
  const time = driveTime(f);
  // one slow move from the boss's country to the wagon: it begins once he has been seen, and
  // has arrived as the last has been said of the kitchen on wheels
  const toWagon = seg(t, at(0, 0.25), at(1, 1), calm);
  const mix = seg(t, CUT.at, CUT.at + CUT.takes, calm);
  const closer = seg(t, CUT.at, T24.seconds - 0.3, calm);
  const L = paintDriveCut(
    c,
    f,
    {
      time,
      seat: between(AHEAD, WAGON, toWagon),
      wagon: seg(t, at(0, 0.56), at(0, 0.83), ease.out),
      // (the horses are there, out of this picture, before the cut shows them)
      spares: t >= CUT.at - 0.1 ? 1 : 0,
      cast: (h) => (h.role === 'boss' || h.role === 'cook' || h.role === 'wrangler' ? arriving(t, ARRIVE[h.role]) : [1, 1]),
    },
    between(HORSES, HORSES_NEAR, closer),
    mix,
    (g, lens, there) => {
      for (const h of theDrive().hands) {
        if (h.role !== 'boss' && h.role !== 'cook' && h.role !== 'wrangler') continue;
        if ((h.role === 'wrangler') !== (there === 1)) continue;
        // (the boss's name goes as the camera closes on the wagon and he leaves the picture)
        const stays = h.role === 'boss' ? 1 - seg(toWagon, 0.5, 0.72) : 1;
        if (stays <= 0.003) continue;
        const [x, y] = spot(lens, h);
        g.globalAlpha = stays;
        nameTag(g, f, x, y, NAMES[h.role], seg(t, NAMED[h.role], NAMED[h.role] + 1.1), h.role === 'boss' ? 'ne' : 'nw', { r: h.role === 'cook' ? 54 * lens.S : 19 });
        g.globalAlpha = 1;
      }
    },
  );
  finish(c, f, L);
}
