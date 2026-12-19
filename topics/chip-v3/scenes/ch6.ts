import { zoom, type ZoomStack } from '../../../src/engine/kit';
import { g } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { paint61, T61 } from './ch6/s61';
import { LEVELS, paint62, paint63, paint64, T62, T63S, T64, zoomState } from './ch6/s62';
import { shot } from './kit';

/** Chapter 6: Not just one chip */
export const ch6: Record<string, Scene> = {
  // The wafer is diced; one chip lifts out. It becomes the clerk army, idle. A trickle of paper arrives.
  '6.1': shot(T61, paint61, { cut: true, ownLoop: true }),
  // Memory towers rise beside the chip, floor by floor. Data pours into the clerks.
  '6.2': shot(T62, paint62, { ownLoop: true }),
  // The assembly locks onto a thin wiring layer, then a sturdier base. A long queue waits off to the side.
  '6.3': shot(T63S, paint63, { cut: true, ownLoop: true }),
  // Touch moment (kit: zoom): the reverse of 1.3, driven by the viewer.
  '6.4': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    const state = zoomState();
    ctx.paint((c, f) => paint64(c, f, state), { seconds: T64.seconds, ambient: true });
    T64.cues.forEach((at, i) => ctx.cue(i, at));
    // The picture is painted, so the kit's zoom gets a stack that only keeps the number.
    const stack: ZoomStack = {
      el: g(ctx.svg),
      levels: LEVELS.map((name) => ({ name, draw: () => {} })),
      set: (z) => {
        state.z = z;
        ctx.repaint();
      },
      get: () => state.z,
    };
    ctx.touch(
      zoom(ctx, {
        stack,
        from: 4,
        to: 0,
        x: 400,
        y: 578,
        w: 800,
        strings: { hint: 'Scroll or drag to zoom out', aria: 'Zoom out' },
        onEnd: () => {
          state.ended = true;
          ctx.repaint();
        },
      }),
    );
  },
};
