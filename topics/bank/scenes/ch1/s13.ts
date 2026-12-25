/**
 * 1.3: what the number is. Your bank on one side, your phone on the other, and a line of
 * light from the one to the other: the bank's promise to pay you that much. Whenever you ask,
 * it does. On the bank's side the same number is written as something it owes.
 */
import { tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { at, breath, ease, env, figures, lerp, onward, plan, rise, seg, size, stage, stream, thousands, type Ctx, type Frame } from '../kit';
import { BALANCE, bank, note, person, phone, promise, thread } from '../symbols';
import { glow } from '../../../../src/engine/house';

export const T13 = plan('1.3', { lead: 0.8, gap: 0.6, tail: 1.6 });
const now = onward();

/** The stage the film keeps coming back to: the bank, your phone, you. */
export const SET = {
  bank: { x: 330, base: 500, w: 400 },
  phone: { x: 1050, y: 300, h: 400 },
  you: { x: 1272, base: 500, s: 150 },
};
/** The bank's promise: from the bank, over to the number in the app. */
export const OVER: [number, number, number, number, number, number] = [524, 330, 740, 130, 944, 262];

export function paint13(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T13;
  const there = rise(t, 0.1, 0.9);
  const promised = T.at(0, 0.28);
  const grown = seg(t, promised, promised + 1.3, ease.io);
  const asks = T.at(0, 0.8);
  const owes = rise(t, T.at(1, 0.35), 0.9);
  const fs = size(f, 13, 10);

  stage(c, f, { glow: 0.6, rings: [{ ring: [CX - 60, 300, 300] }] }, () => {
    at(c, SET.bank.x, SET.bank.base, () => bank(c, SET.bank.w, { a: there, lit: breath(t, 0.75, 0.95, 1.1) }));
    tag(c, 'your bank', SET.bank.x, SET.bank.base + 44, G.dim, there, 'center', fs);
    at(c, SET.you.x, SET.you.base, () => person(c, SET.you.s, { a: there, lit: 0.35 }));
    tag(c, 'you', SET.you.x, SET.you.base + 44, G.dim, there, 'center', fs);

    // the promise
    thread(c, OVER, t, { grown, a: 0.95, dashed: true, beads: 3, speed: 0.2 });
    tag(c, 'a promise', 738, 196, G.pale, rise(t, promised + 0.7, 0.7), 'center', size(f, 15, 11));

    at(c, SET.phone.x, SET.phone.y, () => phone(c, SET.phone.h, { a: there, lit: 0.55 + 0.45 * grown * breath(t, 0.85, 1, 1.7), fs: size(f, 11, 10) }));

    // whenever you ask: the asking goes over, the money comes back
    const ax = SET.phone.x - 112;
    const bx = SET.bank.x + 196;
    stream(t, asks, 5.4, 4.2, (u) => {
      const ask = seg(u, 0, 0.34, ease.io);
      const back = seg(u, 0.4, 0.95, ease.io);
      if (u < 0.4) {
        const x = lerp(ax, bx, ask);
        const a = env(u / 0.4, 0.2);
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = `rgba(189,247,222,${0.7 * a * (1 - i * 0.3)})`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.arc(x + i * 16, 430, 13 + i * 2, Math.PI * 0.72, Math.PI * 1.28);
          c.stroke();
        }
        glow(c, x, 430, 30, G.jade, 0.5 * a);
      } else {
        const a = env((u - 0.4) / 0.55, 0.16);
        at(c, lerp(bx, ax, back), 430 - 26 * Math.sin(Math.PI * back), () => note(c, 78, { a }));
        glow(c, ax, 430, 60, WARM.amber, 0.3 * seg(u, 0.86, 0.95) * (1 - seg(u, 0.95, 1)));
      }
    });

    // to the bank, the same number is something it owes
    at(c, SET.bank.x, 160 + 10 * (1 - owes), () => {
      promise(c, 250, 104, t, { a: owes });
      tag(c, 'owes you', 0, -18, G.pale, owes * 0.9, 'center', fs);
      figures(c, thousands(BALANCE), 0, 30, size(f, 40, 15), G.ink, owes);
    });
  });
}
