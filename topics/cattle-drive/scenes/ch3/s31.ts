/**
 * 3.1: the answer to 2.6's question. The picture is 2.6's, the whole drive from high up: and
 * the twelve lights go out. The herd walks on with nobody round it. The camera comes slowly
 * down towards its front, and there the few that lead come alight, gold, one after another.
 * Then they turn off the trail, of themselves, and the camera climbs again to watch what the
 * rest do: every animal comes to the place the leaders turned, and turns there too.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { MILE, calm, finish } from '../ch2/drive';
import { headLight, paintLead, standing, type Mount } from './lead';
import { LAPSE1, T31 } from './when';

const at = T31.at;

/** How much of the ground the herd is carried over the camera goes with it: the rest, the herd is seen to cover. */
const WITH = 0.4;

interface Seat {
  back: number;
  side: number;
  S: number;
  py: number;
}
/** 2.6's last picture: all of it, with land all round. */
const WIDE: Seat = { back: MILE * 0.44, side: 380, S: 0.066, py: 342 };
/** The front of the herd, near enough to see that its leaders are animals. */
const FRONT: Seat = { back: 1250, side: -70, S: 0.195, py: 338 };
/** The line again, with room below its leaders: that is the way they turn. */
const AFTER: Seat = { back: 4150, side: -600, S: 0.088, py: 342 };
const mix = (a: Seat, b: Seat, u: number): Seat => ({
  back: lerp(a.back, b.back, u),
  side: lerp(a.side, b.side, u),
  S: Math.exp(lerp(Math.log(a.S), Math.log(b.S), u)),
  py: lerp(a.py, b.py, u),
});
/** A calm move that does most of its travelling early (the camera is high before the herd's clock has gathered much speed). */
export const early = (u: number) => calm(u ** 0.62);

/** How much gold is on a leader once it is alight (over 1: its pool of light is that much stronger). */
export const GOLD = 1.45;
/** When each of the five comes alight: "The same few…" */
const ALIGHT = (i: number) => at(2, 0.02) + i * 0.26;

export function paint31(c: Ctx, f: Frame, m: Mount) {
  const { t } = f;
  const here = standing(f, m);
  const trip = LAPSE1.gone(t);
  // down to the front, all through the first two sentences; up again, as the turn goes down the line
  const down = seg(t, 1.6, at(2, 0.1), calm);
  const back = seg(t, at(2, 0.24), T31.seconds - 0.3, early);
  const seat = back > 0 ? mix(FRONT, AFTER, back) : mix(WIDE, FRONT, down);
  // "They don't have to control every animal.": the riders' lights go out, and then they are not there
  const leaving = seg(t, 0.5, 2.5, ease.io);
  const L = paintLead(c, f, {
    at: here,
    going: { time: here.time, trip, stroll: LAPSE1.stepped(t), pace: 30, wide: 1 },
    cam: { s: here.front - seat.back + WITH * trip, side: seat.side, S: seat.S, py: seat.py },
    cast: () => [1 - leaving, 1 - seg(t, 0.5, 1.9, ease.io)],
    others: 1 - leaving,
    gold: (i) => {
      const on = seg(t, ALIGHT(i), ALIGHT(i) + 0.9, ease.out);
      return on * (GOLD + 0.5 * Math.sin(Math.PI * seg(t, ALIGHT(i), ALIGHT(i) + 1.6)) ** 2);
    },
    follow: 0.3 * back,
  });
  headLight(c, L, seg(t, ALIGHT(0) + 0.2, ALIGHT(4) + 1.2, ease.io));
  finish(c, f, L);
}
