import { hoverInspect } from '../../../src/engine/kit';
import { rect } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { paint31, T31 } from './ch3/s31';
import { paint32, T32 } from './ch3/s32';
import { CARD, cellAt, LIT, paint33, T33, TABLE, tableState } from './ch3/s33';
import { paint34, T34 } from './ch3/s34';
import { paint35, T35 } from './ch3/s35';
import { shot } from './kit';

/** Chapter 3: The ingredients */
export const ch3: Record<string, Scene> = {
  // A handful of sand. Grains drift apart, one glinting brighter than the rest.
  '3.1': shot(T31, paint31, { ownLoop: true }),
  // The digits of the percentage tick up one nine at a time, each nine slower and heavier than the last.
  '3.2': shot(T32, paint32, { cut: true, ownLoop: true }),
  // Hover-to-inspect: a periodic table, mostly dim, with a few lit cells.
  '3.3': (ctx) => {
    const touch = ctx.shot.touch;
    if (touch?.kind !== 'hover-inspect') return;
    ctx.look('house');
    // (the lit elements beckon until each is read, and glow on, slow and low, once it has been)
    ctx.ownLoop();
    const state = tableState(touch.items.map((item) => item.targets));
    ctx.paint((c, f) => paint33(c, f, state), { seconds: T33.seconds, ambient: true });
    T33.cues.forEach((at, i) => ctx.cue(i, at));
    // (the table is painted; what the pointer finds is an unseen square over each lit cell)
    const over = (symbol: string) => {
      const { x, y } = cellAt(...LIT.find(([s]) => s === symbol)![1]);
      return rect(ctx.svg, x - 3, y - 3, TABLE.cell + 6, TABLE.cell + 6, { cls: 'hit' });
    };
    const handle = hoverInspect(ctx, {
      items: touch.items.map((item) => ({ md: item.md, els: item.targets.map(over) })),
      card: CARD,
      strings: { hint: 'Point at a lit element' },
      onInspect: (i) => {
        state.active = i;
        state.seen.add(i);
        ctx.repaint();
      },
    });
    const card = ctx.overlay.querySelector('.kit-card');
    if (card) ctx.tl.fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, T33.cues[2]);
    ctx.touch(handle);
  },
  // A gleaming crystal cylinder forms, slices fall away as discs, one disc flips to face us like a mirror.
  '3.4': shot(T34, paint34, { ownLoop: true }),
  // One hair's width drawn as a wide glowing bar. A row of fine ticks, one per switch, fills it from edge to edge.
  '3.5': shot(T35, paint35, { cut: true, ownLoop: true }),
};
