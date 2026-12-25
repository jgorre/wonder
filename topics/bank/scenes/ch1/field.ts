/**
 * Chapter 1's second half is one picture: all the money in a country as a field of lights,
 * a hundred columns of it. What 1.4 to 1.7 share about it.
 */
import { haze, tag } from '../../../../src/engine/house';
import { G, WARM } from '../../look';
import { clamp, hairline, stroke, type Ctx } from '../kit';
import { column, FIELD } from '../symbols';

/** Where the field sits: in the middle (1.4, 1.6, 1.7), and up out of the slider's way (1.5). */
export const MID = 230;
export const HIGH = 66;
/** How many columns of the hundred are cash: the answer to the guess. */
export const CASH = 3;

/** The viewer's own guess (1.5), in percent, kept marked in 1.6. */
export const viewer: { guess: number | null } = { guess: null };

/** The field at rest: every light low, a slow ripple across them. */
export const calm = (i: number, j: number, t: number) => 0.2 + 0.07 * Math.sin(i * 0.23 + j * 0.9 - t * 1.4);
/** A soft band of light crossing the field, at u (0..1 across it). */
export const sweep = (i: number, u: number, wide = 0.07) => Math.exp(-(((i / FIELD.cols - u) / wide) ** 2));

/** The light the cash columns throw. */
export function cashLight(c: Ctx, y: number, a: number) {
  haze(c, column(CASH / 2), y + FIELD.h / 2, 70, FIELD.h * 0.75, WARM.amber, 0.3 * clamp(a));
}
/** A bracket over some columns of the field, with its name. */
export function bracket(c: Ctx, from: number, to: number, y: number, a: number, color = G.pale) {
  if (a <= 0.003) return;
  const x0 = column(from) + 2;
  const x1 = column(to) - 2;
  hairline(c, 0.7 * a, 1.3, color);
  stroke(c, x0, y, x1, y);
  stroke(c, x0, y, x0, y + 7);
  stroke(c, x1, y, x1, y + 7);
}
export { tag };
