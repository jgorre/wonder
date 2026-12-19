/**
 * Numbers: a readout that changes without jittering, and the one big number of a shot,
 * counted up to and lit when it lands.
 */
import { clamp, type Ctx } from '../draw';
import { haze, SANS, SERIF } from '../house';
import { withCommas } from '../util';
import type { Palette } from './palette';

/** Draw `str` with every digit in a cell of the same width, so a changing number holds still. */
function cells(c: Ctx, str: string, x: number, y: number, align: CanvasTextAlign) {
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const cell = c.measureText('0').width;
  const widths = [...str].map((ch) => (/\d/.test(ch) ? cell : c.measureText(ch).width));
  const total = widths.reduce((sum, w) => sum + w, 0);
  let at = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  [...str].forEach((ch, i) => {
    c.fillText(ch, at + widths[i] / 2, y);
    at += widths[i];
  });
  return total;
}

/**
 * Figures in the sans, every digit in a cell of the same width: a readout, a pair of numbers
 * being multiplied, a wavelength under the viewer's hand.
 * Source: chip-v3 scenes/kit.ts, `figures` (2.2, 4.4 and seven more shots).
 */
export function figures(c: Ctx, p: Palette, str: string, x: number, y: number, px: number, a = 1, align: CanvasTextAlign = 'center', color = p.pale, weight = 500) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${weight} ${px}px ${SANS}`;
  c.fillStyle = color;
  cells(c, str, x, y, align);
  c.restore();
}

/**
 * What a count shows when it is `u` (0..1) of the way to `value`: it runs up through the
 * sizes of number (thousands, millions, billions), so the last digits are never a blur and
 * the viewer feels each size go by. Ease `u` out: `counted(n, ease.quadOut(seg(t, a, b)))`.
 * Source: pilot 1.6, "336 billion" (s16.ts, `number16`).
 */
export const counted = (value: number, u: number) => (u >= 1 ? value : Math.max(1, value ** (clamp(u) ** 0.6) * 0.999));

/**
 * The one big number of a shot: the serif, white, in its own light. Its digits sit in fixed
 * places and it grows leftwards from `x + half its final width`, like a counter, so nothing
 * jumps sideways as it gets longer. `lit` is 0 while it runs (it is dimmer then) and 1 once
 * it has landed. `final` is the value it will reach, which fixes where it stands.
 * Source: pilot 1.6 (s16.ts, `number16`, and `.house-number` in src/engine/house.css, where
 * it is real text over the picture with its halo painted beneath; here both are painted).
 */
export function bigNumber(c: Ctx, p: Palette, value: number, final: number, x: number, y: number, px = 96, a = 1, lit = 1) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  // its halo: wide, soft and in the palette's coloured light
  haze(c, x, y - px * 0.34, px * 6.5, px * 1.56, p.halo, 0.5);
  c.font = `440 ${px}px ${SERIF}`;
  c.letterSpacing = `${-0.012 * px}px`;
  const cell = c.measureText('0').width;
  const width = [...withCommas(final)].reduce((sum, ch) => sum + (/\d/.test(ch) ? cell : c.measureText(ch).width), 0);
  c.globalAlpha *= 0.5 + 0.5 * clamp(lit);
  c.shadowColor = p.pale;
  c.shadowBlur = 0.15 * px * c.getTransform().a;
  c.fillStyle = '#FFFFFF';
  cells(c, withCommas(value), x + width / 2, y, 'right');
  c.restore();
}
