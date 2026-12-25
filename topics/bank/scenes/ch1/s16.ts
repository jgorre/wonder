/**
 * 1.6: the answer. Three columns of the hundred are gold: cash you can hold. Everything
 * else lights up as what it is, numbers in bank accounts. Your own guess stays marked.
 */
import { haze, tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { at, ease, fade, hairline, lerp, noise, onward, plan, rise, seg, serif, size, stage, stroke, type Ctx, type Frame } from '../kit';
import { column, field, FIELD, note } from '../symbols';
import { bracket, calm, CASH, cashLight, HIGH, MID, sweep, viewer } from './field';

export const T16 = plan('1.6', { lead: 0.9, gap: 0.6, tail: 1.5 });
const now = onward();

/** The name of the cash columns, and the number over it. 1.7 opens on these. */
export function cashCallout(c: Ctx, f: Frame, a: number, number = 1) {
  if (a <= 0.003) return;
  const x = column(0) + 2;
  bracket(c, 0, CASH, MID - 16, a, WARM.gold);
  tag(c, 'cash you can hold', x, MID - 30, WARM.gold, 0.95 * a, 'left', size(f, 14, 10.5));
  serif(c, '≈ 3%', x - 3, MID - 62, size(f, 88, 30), WARM.hot, a * number, 'left', 440);
}
/** The name of all the rest. */
export function restCallout(c: Ctx, f: Frame, a: number) {
  if (a <= 0.003) return;
  bracket(c, CASH, FIELD.cols, MID - 16, a);
  tag(c, 'numbers in bank accounts', column(FIELD.cols) - 2, MID - 30, G.pale, 0.9 * a, 'right', size(f, 14, 10.5));
}
/** The numbers in bank accounts: every light on, each flickering a little, as a number does. */
export const accounts = (i: number, j: number, t: number) => 0.5 + 0.2 * Math.sin(t * (1.2 + 2.4 * noise(i * 16 + j)) + 40 * noise(i + j * 100)) + 0.16 * sweep(i, ((t / 7) % 1) * 1.4 - 0.2, 0.1);

export function paint16(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T16;
  const down = seg(t, 0.1, 1.2, ease.io);
  const y = lerp(HIGH, MID, down);
  const named = rise(t, T.at(0, 0.3), 0.9);
  const rest = T.at(1, 0.0);
  const numbers = seg(t, rest, rest + 2.0);

  stage(c, f, { glow: 0.8, intensity: 0.4, rings: [] }, () => {
    haze(c, CX, y + FIELD.h / 2, 700, 170, G.jade, 0.14 + 0.1 * numbers);
    cashLight(c, y, 1);
    field(
      c,
      y,
      (i, j) => {
        if (i < CASH) return 0.9 + 0.1 * Math.sin(t * 2 + j);
        const on = seg(numbers, ((i - CASH) / FIELD.cols) * 0.75, ((i - CASH) / FIELD.cols) * 0.75 + 0.25, ease.io);
        return lerp(calm(i, j, t), accounts(i, j, t), on);
      },
      (i) => i < CASH,
    );
    cashCallout(c, f, named * down);
    at(c, column(0) + 300, MID - 90, () => note(c, 84, { a: named * down }));
    restCallout(c, f, rise(t, rest + 0.5, 0.9));

    // your own guess, still marked
    if (viewer.guess !== null) {
      const g = Math.round(viewer.guess);
      const x = column(g);
      fade(c, 0.85 * down, () => {
        hairline(c, 0.6, 1.2, G.pale);
        c.setLineDash([5, 7]);
        stroke(c, x, y - 6, x, y + FIELD.h + 20);
        c.setLineDash([]);
        tag(c, `your guess: ${g}%`, Math.min(column(FIELD.cols) - 90, Math.max(column(0) + 90, x)), y + FIELD.h + 44, G.dim, 1, 'center', size(f, 13, 10));
      });
    }
  });
}
