import type { Scene } from '../../../src/engine/types';
import { hoverInspect } from '../../../src/engine/kit';
import { say } from './ch1/timing';
import { hold, rehearseDrive, theDrive } from './ch2/drive';
import { paint21, T21 } from './ch2/s21';
import { paint22, T22 } from './ch2/s22';
import { paint23, T23 } from './ch2/s23';
import { paint24, T24 } from './ch2/s24';
import { ABOUT, CARD, COIN, paint25, T25, type Inspecting } from './ch2/s25';
import { paint26, T26 } from './ch2/s26';

/** Chapter 2: The machine. One herd, seen from above, at different heights. */
export const ch2: Record<string, Scene> = {
  // The herd from above, strung out like a river. One mile.
  '2.1': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint21, { seconds: T21.seconds, ambient: true });
    say(ctx, T21.cues);
  },

  // The point riders at the front; then the pairs down the sides: swing, flank.
  '2.2': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint22, { seconds: T22.seconds, ambient: true });
    say(ctx, T22.cues);
  },

  // The tail of the herd, in everyone's dust: the drag riders.
  '2.3': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint23, { seconds: T23.seconds, ambient: true });
    say(ctx, T23.cues);
  },

  // Ahead of it all: the trail boss, the chuck wagon. Off to one side: the horse herd.
  '2.4': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    ctx.paint(paint24, { seconds: T24.seconds, ambient: true });
    say(ctx, T24.cues);
  },

  // Hover-to-inspect: the herd stops; each hand can be pointed at.
  '2.5': (ctx) => {
    const { shot } = ctx;
    if (shot.touch?.kind !== 'hover-inspect') return;
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    const state: Inspecting = { on: null };
    const held0 = hold.held;
    // what the viewer points at: an unseen disc over each hand, and one over the coin
    const disc = () => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      el.setAttribute('r', '27');
      el.setAttribute('fill', 'transparent');
      el.setAttribute('stroke', 'none');
      el.setAttribute('pointer-events', 'all');
      ctx.svg.appendChild(el);
      return el;
    };
    const hands = theDrive().hands.map((hand) => ({ hand, el: disc(), x: -1, y: -1 }));
    const coin = disc();
    coin.setAttribute('cx', String(COIN[0]));
    coin.setAttribute('cy', String(COIN[1]));
    const place = (i: number, x: number, y: number) => {
      const h = hands[i];
      if (Math.abs(h.x - x) < 0.25 && Math.abs(h.y - y) < 0.25) return;
      h.x = x;
      h.y = y;
      h.el.setAttribute('cx', x.toFixed(1));
      h.el.setAttribute('cy', y.toFixed(1));
    };
    ctx.paint((c, f) => paint25(c, f, state, held0, place), { seconds: T25.seconds, ambient: true });
    say(ctx, T25.cues);
    const items = shot.touch.items;
    const handle = hoverInspect(ctx, {
      items: items.map((item) => ({
        // (the script's cards, set as a small title over a sentence: its "(coin)" names what is pointed at, and is not shown)
        md: item.md.replace(/^\*\*(.+?)(?: \(coin\))?:\*\* (.)/, (_, title: string, first: string) => `**${title}** ${first.toUpperCase()}`),
        els: item.targets.flatMap((name) => (name === 'pay' ? [coin] : hands.filter((h) => ABOUT[name]?.includes(h.hand.role)).map((h) => h.el))),
      })),
      card: CARD,
      // (the card is empty until something is pointed at; what to do is said by the player's own hint)
      strings: { hint: '' },
      onInspect: (i) => {
        state.on = items[i].targets[0];
        ctx.repaint();
      },
    });
    ctx.touch({ ...handle, hint: undefined });
  },

  // A mile of cattle and twelve riders: the camera draws back until all of it is small.
  '2.6': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearseDrive();
    const held0 = hold.held;
    ctx.paint((c, f) => paint26(c, f, held0), { seconds: T26.seconds, ambient: true });
    say(ctx, T26.cues);
  },
};
