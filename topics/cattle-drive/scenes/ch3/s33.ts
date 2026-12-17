/**
 * 3.3: slowly, on purpose. Over the herd as it walks on along the trail: one long line, going one
 * way at one steady pace, from one side of the picture to the other. Now here, now there, a head
 * goes down into the grass for a few steps and comes up again; in the long shadows each can be
 * seen to graze as it walks. Nothing else happens, and that is the point.
 *
 * (Jordan's final watch, 2026-12-17: the herd used to slow, spread out and turn this way and that
 * while the days went by over it, and nobody could tell what was going on. So there is no day
 * here now: the light is the film's own and holds still, and the line is a line.)
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import type { Beast } from '../../herd/herd';
import { PACE } from '../ch1/s11';
import { calm, finish, theDrive } from '../ch2/drive';
import { carried, paintLead, standing, stepped, type Mount } from './lead';
import { GOLD } from './s31';
import { T33 } from './when';

/**
 * Time has gone by since 3.2: the herd is this much further along the course its leaders were
 * turned onto, with both bends behind it, out of the picture.
 */
const ON = 4200;
/** How near each animal keeps to its own place in the line: much nearer than on an open stretch, so that they all face the way they are going. */
const IN_LINE = 0.35;
/** The line is drawn in a little closer than the herd travels at its loosest. */
const WIDE = 0.64;
/** And it is thinner here: this many of the cattle are left out, so that each one's shadow, and the head in it, falls on open ground. */
const THIN = 0.34;
let left: Beast[] | null = null;
const leftOut = () => {
  const d = theDrive();
  return (left ??= d.herds[0].beasts.filter((b) => b.kind === 'steer' && !d.leaders.includes(b) && b.r < THIN));
};

/** The camera: how far behind the leaders it looks as the shot opens. It goes along with the herd, but more slowly, so the line is seen to walk on past it. */
const BACK = 3000;
const SLIPS = 0.5 * PACE;
const FURTHEST = 7000;
const back = (life: number) => BACK + FURTHEST * (1 - Math.exp((-SLIPS * life) / FURTHEST));

/** A head goes down for part of every turn of its own slow clock: how long that is, and how much of it is spent in the grass. */
const turnOf = (b: Beast) => 8 + 6 * ((b.r * 7.3) % 1);
const DOWN = 0.5;
const DIP = 1.1;
function headDown(b: Beast, life: number): number {
  const turn = turnOf(b);
  const x = (((life + b.r * 97) % turn) + turn) % turn;
  return Math.min(seg(x, 0, DIP, ease.io), 1 - seg(x, DOWN * turn, DOWN * turn + DIP, ease.io));
}

export function paint33(c: Ctx, f: Frame, m: Mount) {
  const { t, life } = f;
  const here = standing(f, m);
  for (const b of leftOut()) b.show = 0;
  const L = paintLead(c, f, {
    at: here,
    going: { time: here.time, trip: carried(3) + ON, stroll: stepped(3), pace: PACE, wide: WIDE, loose: IN_LINE },
    // over the line, with room below it for the shadows; closer, very slowly, all through the words
    cam: { s: here.front + carried(3) + ON - back(life), side: -150, S: lerp(0.385, 0.41, seg(t, 0, T33.seconds, calm)), py: 330 },
    cast: () => [1, 1],
    gold: () => GOLD,
    graze: (b) => headDown(b, life),
    dust: 0.3,
    // good grass, and the herd's way worn through it
    grass: { a: 1, from: 13000, to: 300, half: 300 * WIDE },
  });
  // (Chapter 2's herd has them all)
  for (const b of leftOut()) b.show = 1;
  finish(c, f, L);
}
