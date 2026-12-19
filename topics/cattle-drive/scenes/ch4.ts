import type { Scene } from '../../../src/engine/types';
import { say } from './ch1/timing';
import { rehearseHerd } from '../herd/render';
import { rehearseAlso, rehearseDrive } from './ch2/drive';
import { REHEARSE46, paint45, paint46, paint47, paint48 } from './ch4/nights';
import { paint41, paint42, paint43, paint44 } from './ch4/rivers';
import { T41, T42, T43, T44, T45, T46, T47, T48 } from './ch4/when';

/** Every picture the chapter will ask for is painted once, on a scrap of canvas, long before it plays (see `rehearseDrive`). */
for (const [paint, moments] of [
  [paint41, [0.5, 6]],
  [paint42, [0.3, 3, 7]],
  [paint43, [0.2, 3, 6, 9, 12, 15, 18, 22, 28]],
  [paint44, [0.5, 5, 8, 11]],
  [paint45, [0.5]],
  [paint46, REHEARSE46],
  [paint47, [0.5, 6]],
  [paint48, [0.5, 9]],
] as const)
  for (const t of moments) rehearseAlso(() => rehearseHerd([t], paint, paint === paint41));

/** Chapter 4: What can go wrong. */
export const ch4: Record<string, Scene> = {
  '4.1': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint41, { seconds: T41.seconds, ambient: true });
    say(ctx, T41.cues);
  },
  '4.2': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint42, { seconds: T42.seconds, ambient: true });
    say(ctx, T42.cues);
  },
  '4.3': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint43, { seconds: T43.seconds, ambient: true });
    say(ctx, T43.cues);
  },
  '4.4': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint44, { seconds: T44.seconds, ambient: true });
    say(ctx, T44.cues);
  },
  '4.5': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint45, { seconds: T45.seconds, ambient: true });
    say(ctx, T45.cues);
  },
  '4.6': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint46, { seconds: T46.seconds, ambient: true });
    say(ctx, T46.cues);
  },
  '4.7': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint47, { seconds: T47.seconds, ambient: true });
    say(ctx, T47.cues);
  },
  '4.8': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint48, { seconds: T48.seconds, ambient: true });
    say(ctx, T48.cues);
  },
};
