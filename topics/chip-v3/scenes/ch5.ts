import { scrubber } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { paint51, paint52, T51, T52 } from './ch5/s51';
import { buildState, paint53, paint54, T53, T54 } from './ch5/s53';
import { paint55, paint56, T55, T56 } from './ch5/s55';
import { paint510, paint57, paint58, paint59, T510, T57, T58, T59 } from './ch5/s57';
import { shot } from './kit';

/** Chapter 5: The factory */
export const ch5: Record<string, Scene> = {
  // The machine stands alone in an empty hall. Then other machines fade in around it, forming a ring.
  '5.1': shot(T51, paint51, { ownLoop: true }),
  // A single wafer travels around the ring: deposit → print → etch → clean → check.
  '5.2': shot(T52, paint52, { cut: true, ownLoop: true }),
  // A cross-section of a chip, like a city. A few of the bottom layers glow violet; the rest, plain blue.
  '5.3': shot(T53, paint53, { ownLoop: true }),
  // Touch moment (kit: scrubber): drag to build the layers.
  '5.4': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    const state = buildState();
    ctx.paint((c, f) => paint54(c, f, state), { seconds: T54.seconds, ambient: true });
    T54.cues.forEach((at, i) => ctx.cue(i, at));
    ctx.touch(
      scrubber(ctx, {
        x: 400,
        y: 572,
        w: 800,
        onChange: (p) => {
          state.p = p;
          ctx.repaint();
        },
        strings: { hint: 'Drag to build a chip', aria: 'Build the chip, layer by layer' },
      }),
    );
  },
  // A dust particle drifts onto the wafer. Under it, one chip turns red.
  '5.5': shot(T55, paint55, { ownLoop: true }),
  // Two cubes of air: a dense swarm, and almost none.
  '5.6': shot(T56, paint56, { ownLoop: true }),
  // Two factories, Samsung and TSMC. Samsung's lights up first; a flag goes up.
  '5.7': shot(T57, paint57, { ownLoop: true }),
  // Two wafers: mostly red with a few green; mostly green. No numbers on screen.
  '5.8': shot(T58, paint58, { ownLoop: true }),
  // The TSMC factory glows. Nearly every advanced AI chip lights up as flowing out of it.
  '5.9': shot(T59, paint59, { ownLoop: true }),
  // A finished wafer gleams. One chip glows, then dims, waiting.
  '5.10': shot(T510, paint510, { ownLoop: true }),
};
