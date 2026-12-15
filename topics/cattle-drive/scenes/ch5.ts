import type { Scene } from '../../../src/engine/types';
import { say } from './ch1/timing';
import { rehearseHerd } from '../herd/render';
import { rehearseAlso, rehearseDrive } from './ch2/drive';
import { REHEARSE51, paint51 } from './ch5/arrive';
import { REHEARSE54, paint54 } from './ch5/closed';
import { REHEARSE53, paint53 } from './ch5/paid';
import { REHEARSE55, paint55 } from './ch5/today';
import { T51, T52, T53, T54, T55 } from './ch5/when';
import { REHEARSE52, paint52 } from './ch5/yard';

/** Every picture the chapter will ask for is painted once, on a scrap of canvas, long before it plays (see `rehearseDrive`). */
for (const [paint, moments] of [
  [paint51, REHEARSE51],
  [paint52, REHEARSE52],
  [paint53, REHEARSE53],
  [paint54, REHEARSE54],
  [paint55, REHEARSE55],
] as const)
  for (const t of moments) rehearseAlso(() => rehearseHerd([t], paint));

/** Chapter 5: The railroad. */
export const ch5: Record<string, Scene> = {
  '5.1': (ctx) => {
    ctx.look('house');
    rehearseDrive();
    ctx.paint(paint51, { seconds: T51.seconds, ambient: true });
    say(ctx, T51.cues);
  },
  '5.2': (ctx) => {
    ctx.look('house');
    rehearseDrive();
    ctx.paint(paint52, { seconds: T52.seconds, ambient: true });
    say(ctx, T52.cues);
  },
  '5.3': (ctx) => {
    ctx.look('house');
    rehearseDrive();
    ctx.paint(paint53, { seconds: T53.seconds, ambient: true });
    say(ctx, T53.cues);
  },
  '5.4': (ctx) => {
    ctx.look('house');
    rehearseDrive();
    ctx.paint(paint54, { seconds: T54.seconds, ambient: true });
    say(ctx, T54.cues);
  },
  '5.5': (ctx) => {
    ctx.look('house');
    rehearseDrive();
    ctx.paint(paint55, { seconds: T55.seconds, ambient: true });
    say(ctx, T55.cues);
  },
};
