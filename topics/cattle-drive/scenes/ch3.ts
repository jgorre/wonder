import type { Scene } from '../../../src/engine/types';
import { say } from './ch1/timing';
import { rehearseHerd } from '../herd/render';
import { rehearseAlso, rehearseDrive } from './ch2/drive';
import { frozen, mount } from './ch3/lead';
import { paint31 } from './ch3/s31';
import { paint32 } from './ch3/s32';
import { paint33 } from './ch3/s33';
import { T31, T32, T33 } from './ch3/when';

/**
 * Chapter 3 shows the herd as Chapter 2 never does (its leaders lit, heading away from the sun,
 * its head down in the grass), so those pictures are rehearsed with Chapter 2's, a moment at a
 * go, long before they are wanted (see `rehearseDrive`): once as the film plays straight
 * through, and once for a herd that has come further along the old trail and turns from another
 * heading.
 */
const SHOTS = [
  { m: mount(1), paint: paint31, moments: [0.5, 7.5, 11.5, 13, 14.5, T31.seconds] },
  { m: mount(2), paint: paint32, moments: [0.5, 3.5, 6.5, 8, 9.5, T32.seconds] },
  { m: mount(3), paint: paint33, moments: [0.5, 5] },
];
for (const ahead of [0, 150])
  for (const { m, paint, moments } of SHOTS)
    for (const t of moments)
      rehearseAlso(() => {
        const was = frozen.ahead;
        frozen.ahead = ahead;
        rehearseHerd([t], (c, f) => paint(c, f, m), true);
        frozen.ahead = was;
      });

/** Chapter 3: The leaders. Chapter 2's herd, going wherever its leaders go. */
export const ch3: Record<string, Scene> = {
  // No riders. The few at the front come alight; they turn, and the line turns after them.
  '3.1': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    const m = mount(1);
    ctx.paint((c, f) => paint31(c, f, m), { seconds: T31.seconds, ambient: true });
    say(ctx, T31.cues);
  },

  // The riders come back: they steer the leaders and hold the edges, and the herd walks itself.
  '3.2': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    const m = mount(2);
    ctx.paint((c, f) => paint32(c, f, m), { seconds: T32.seconds, ambient: true });
    say(ctx, T32.cues);
  },

  // Slowly, on purpose: grazing as it goes, day after day.
  '3.3': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    const m = mount(3);
    ctx.paint((c, f) => paint33(c, f, m), { seconds: T33.seconds, ambient: true });
    say(ctx, T33.cues);
  },
};
