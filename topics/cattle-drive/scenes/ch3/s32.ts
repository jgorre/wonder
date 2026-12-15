/**
 * 3.2: so that is all the riders do. Close on the herd's front: the point riders come back
 * beside the lit leaders, and one of them rides in on the lead steer's shoulder. It gives way,
 * and the leaders behind it. The camera climbs slowly; the swing, flank and drag riders are on
 * the herd's edges again; and the whole mile bends after its leaders, round the place they
 * were turned, like a river finding a new course.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import type { Beast } from '../../herd/herd';
import { FRONT0, finish, theDrive, type Hand } from '../ch2/drive';
import { carried, headLight, paintLead, standing, stepped, type Mount, type Nudge } from './lead';
import { GOLD, early } from './s31';
import { LAPSE2, T32 } from './when';

const at = T32.at;
const WITH = 0.4;

/** The herd's front, close: the leaders, and the two riders either side of the first of them. */
const NEAR = { back: 330, side: 40, S: 0.27 };
/** All of it: both bends in the picture. */
const ALL = { back: 6300, side: -560, S: 0.076 };
/** The climb from the one to the other: when it starts, and when it is over. */
const CLIMB: [number, number] = [at(0, 0.38), T32.seconds - 0.35];
const climbAt = (t: number) => seg(t, CLIMB[0], CLIMB[1], early);

/** The lead steer gives way to the rider; each of the leaders behind, a little after the one in front. */
const YIELD = { at: at(0, 0.22), takes: 1.9, each: 0.32 };

/** When a hand `back` behind the leaders comes into the picture as the camera climbs (seconds into the shot). */
function seenAt(back: number): number {
  for (let t = 0; t < T32.seconds; t += 0.05) {
    const u = climbAt(t);
    const S = Math.exp(lerp(Math.log(NEAR.S), Math.log(ALL.S), u));
    if (800 - (back - lerp(NEAR.back, ALL.back, u) + (1 - WITH) * LAPSE2.gone(t)) * S > 70) return t;
  }
  return T32.seconds;
}
const arrives = new Map<Hand, number>();
/** When each hand is there again: the point riders at once; the rest as the picture reaches their places. */
const arrival = (h: Hand) => {
  let when = arrives.get(h);
  if (when === undefined) arrives.set(h, (when = h.role === 'point' ? 0.3 : seenAt(FRONT0 - h.beast.s0) + 0.15));
  return when;
};

/** How far through a move, and how fast (a share of it a second). */
const moved = (t: number, from: number, takes: number): [number, number] => {
  const u = Math.min(1, Math.max(0, (t - from) / takes));
  return [ease.sine(u), u > 0 && u < 1 ? ((Math.PI / 2) * Math.sin(Math.PI * u)) / takes : 0];
};

const nudged = new Map<Beast, Nudge>();
const nudge = (b: Beast, s: number, off: number, [u, v]: [number, number]) => {
  const n = nudged.get(b) ?? { s: 0, off: 0, vs: 0, voff: 0 };
  n.s = s * u;
  n.off = off * u;
  n.vs = s * v;
  n.voff = off * v;
  n.walked = undefined;
  nudged.set(b, n);
};

/**
 * What a point rider does, as one ride: it comes up to the leaders, does its work there, and
 * settles beside them. Each part is a move along and across the herd's way, eased at both ends;
 * the parts overlap, so the ride is one curve. A horse only ever goes forward, and it faces the
 * way it is going: a move is never faster across than a horse can turn into.
 */
interface Move {
  from: number;
  takes: number;
  s: number;
  off: number;
}
interface Ride {
  /** Where it is, out of its place in the herd, before the first move. */
  start: [number, number];
  moves: Move[];
  /** The ground it has covered beyond the herd's walk, a sixtieth of a second at a time: what its legs keep step with. */
  walked: number[];
}
const STEP = 1 / 60;
const PACE = 30;
function rideAt(r: Ride, t: number, out: Nudge) {
  out.s = r.start[0];
  out.off = r.start[1];
  out.vs = 0;
  out.voff = 0;
  for (const m of r.moves) {
    const [u, v] = moved(t, m.from, m.takes);
    out.s += m.s * u;
    out.off += m.off * u;
    out.vs += m.s * v;
    out.voff += m.off * v;
  }
  return out;
}
function ride(start: [number, number], moves: Move[]): Ride {
  const r: Ride = { start, moves, walked: [0] };
  const n: Nudge = { s: 0, off: 0, vs: 0, voff: 0 };
  const end = Math.max(...moves.map((m) => m.from + m.takes));
  for (let t = 0; t < end; t += STEP) {
    rideAt(r, t + STEP / 2, n);
    r.walked.push(r.walked[r.walked.length - 1] + (Math.hypot(PACE + n.vs, n.voff) - PACE) * STEP);
  }
  return r;
}
const walkedBy = (r: Ride, t: number) => {
  const x = Math.min(r.walked.length - 1, Math.max(0, t / STEP));
  const i = Math.min(r.walked.length - 2, Math.floor(x));
  return r.walked[i] + (r.walked[i + 1] - r.walked[i]) * (x - i);
};

let rides: Map<Beast, Ride> | null = null;
/**
 * The two rides. The riders turn the leaders back towards the sun, so the one on the outside of
 * that turn (below them in the picture) does the steering: it rides up and in until it is on
 * the lead steer's shoulder, holds there while the leaders give way, and eases out to ride
 * beside them. The one on the inside comes up level and, as the leaders swing towards it,
 * gives them room.
 */
function theRides(): Map<Beast, Ride> {
  if (rides) return rides;
  rides = new Map();
  const d = theDrive();
  const lead = d.leaders[0];
  for (const h of d.hands) {
    if (h.role !== 'point') continue;
    const b = h.beast;
    if (h.side < 0) {
      // onto the lead steer's shoulder: a horse's width clear of its horns
      const to: [number, number] = [lead.s0 - 14 - b.s0, lead.off - 108 - b.off];
      rides.set(
        b,
        ride(
          [to[0] - 96, to[1] - 78],
          [
            { from: 0.15, takes: 2.7, s: 96, off: 78 },
            { from: YIELD.at + 1.3, takes: 3.6, s: 0, off: -30 },
          ],
        ),
      );
    } else {
      // (ahead of the lead steer and wide of it, so that its long shadow falls clear of the leaders)
      const to: [number, number] = [lead.s0 + 30 - b.s0, lead.off + 200 - b.off];
      rides.set(
        b,
        ride(
          [to[0] - 54, to[1]],
          [
            { from: 0.15, takes: 2.5, s: 54, off: 0 },
            { from: YIELD.at, takes: 3.6, s: 0, off: 34 },
          ],
        ),
      );
    }
  }
  return rides;
}

export function paint32(c: Ctx, f: Frame, m: Mount) {
  const { t } = f;
  const here = standing(f, m);
  const d = theDrive();
  const more = LAPSE2.gone(t);
  for (const [b, r] of theRides()) {
    const n = nudged.get(b) ?? { s: 0, off: 0, vs: 0, voff: 0 };
    rideAt(r, t, n).walked = walkedBy(r, t);
    nudged.set(b, n);
  }
  d.leaders.forEach((b, i) => nudge(b, 0, 20 + 5 * (i % 3), moved(t, YIELD.at + i * YIELD.each, YIELD.takes)));

  const up = climbAt(t);
  const cast = (h: Hand): [number, number] => {
    const from = arrival(h);
    const show = seg(t, from, from + 0.9, ease.out);
    return [show, show * (1 + 0.5 * Math.sin(Math.PI * seg(t, from, from + 1.6)) ** 2)];
  };
  const L = paintLead(c, f, {
    at: here,
    going: { time: here.time, trip: carried(2) + more, stroll: stepped(2) + LAPSE2.stepped(t), pace: 30, wide: 1 },
    cam: {
      s: here.front + carried(2) - lerp(NEAR.back, ALL.back, up) + WITH * more,
      side: lerp(NEAR.side, ALL.side, up),
      S: Math.exp(lerp(Math.log(NEAR.S), Math.log(ALL.S), up)),
      py: 340,
    },
    cast,
    gold: () => GOLD,
    nudged,
    follow: 0.25,
  });
  headLight(c, L, 1);
  finish(c, f, L);
}
