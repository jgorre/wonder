/**
 * 1.2: not in a vault. A vault door, struck through. A pile of cash with your name on it,
 * lifting away note by note. What is left, between them: a promise.
 */
import { rr } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { at, ease, fade, hairline, lerp, noise, onward, plan, rgba, rise, seg, size, stage, stroke, type Ctx, type Frame } from '../kit';
import { note, promise, vault } from '../symbols';

export const T12 = plan('1.2', { lead: 0.9, gap: 0.5, tail: 1.4 });
const now = onward();

const VAULT = { x: 392, y: 300, r: 138 };
const PILE = { x: 1208, base: 420 };
/** Where the promise is, and how large: 1.3 and 1.4 know it. */
export const PROMISE = { x: CX, y: 300, w: 330, h: 132 };

/** The pile: three stacks of eight. */
const NOTES = Array.from({ length: 24 }, (_, i) => {
  const col = i % 3;
  const layer = Math.floor(i / 3);
  return { x: (col - 1) * 104 + (noise(i * 7) - 0.5) * 10, y: -layer * 15, order: (7 - layer) * 3 + [1, 0, 2][col] };
});

export function paint12(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T12;
  const no = T.at(0, 0.35);
  const struck = seg(t, no, no + 0.5, ease.io);
  const pile = T.at(1, 0.0);
  const lift = T.at(1, 0.5);
  const kept = rise(t, T.at(2, 0.1), 1.0);
  const aside = 1 - 0.55 * kept;
  const vx = lerp(CX, VAULT.x, seg(t, pile - 0.5, pile + 0.7, ease.io));

  stage(c, f, { glow: 0.55 + 0.25 * kept, rings: [{ ring: [CX, 300, 250] }] }, () => {
    // the vault, and the line through it
    at(c, vx, VAULT.y, () => {
      vault(c, VAULT.r, t * 0.22, { a: rise(t, 0.1, 0.9) * aside, lit: 1 - 0.6 * struck });
      if (struck > 0) {
        const d = VAULT.r * 1.36;
        c.save();
        c.globalAlpha *= aside;
        c.shadowColor = rgba(G.jade, 0.9);
        c.shadowBlur = 16;
        hairline(c, 0.95, 3.2, G.hot);
        stroke(c, -d, d, lerp(-d, d, struck), lerp(d, -d, struck));
        c.restore();
      }
    });

    // the pile of cash with your name on it, lifting away
    const shown = rise(t, pile, 0.8);
    let left = 0;
    at(c, PILE.x, PILE.base, () => {
      glow(c, 0, -60, 250, WARM.amber, 0.1 * shown * (1 - seg(t, lift, lift + 3)));
      for (const n of NOTES) {
        const u = seg(t, lift + n.order * 0.085, lift + n.order * 0.085 + 1.1);
        const a = shown * (1 - seg(u, 0.25, 1));
        left = Math.max(left, a);
        if (a <= 0) continue;
        at(c, n.x + 26 * ease.in(u) * (noise(n.order) - 0.3), n.y - 150 * ease.in(u), () => note(c, 96, { a, lit: 0.5 }), 1, 0.5 * u * (noise(n.order * 3) - 0.5));
      }
      // where it stood
      const ghost = shown * (1 - left) * aside;
      if (ghost > 0.01) {
        c.setLineDash([5, 8]);
        c.strokeStyle = rgba(G.dim, 0.5 * ghost);
        c.lineWidth = 1.2;
        rr(c, -160, -134, 320, 160, 10);
        c.stroke();
        c.setLineDash([]);
      }
      // its label
      fade(c, shown * lerp(0.45, 1, left) * aside, () => {
        const fs = size(f, 13, 10);
        hairline(c, 0.6, 1.1, hexLabel(left));
        rr(c, -78, 50, 156, 36, 18);
        c.stroke();
        tag(c, 'your name', 0, 73, hexLabel(left), 0.95, 'center', fs);
      });
    });

    // what you have
    at(c, PROMISE.x, PROMISE.y + 12 * (1 - kept), () => promise(c, PROMISE.w, PROMISE.h, t, { a: kept, word: 'a promise', size: size(f, 46, 16) }));
  });
}
const hexLabel = (left: number) => (left > 0.5 ? WARM.gold : G.dim);
