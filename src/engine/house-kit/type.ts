/**
 * Words in the picture. Two faces only: the caption's serif (Newsreader) for a name or a
 * number that is the subject, and the sans (Instrument Sans) in small, widely spaced capitals
 * for a label. Sizes are stage units; pass them through `size` so they can still be read on a
 * phone, and lay labels out with room to grow.
 */
import type { Frame } from '../canvas';
import { clamp, legible, rgba, type Ctx } from '../draw';
import { SANS, SERIF, tag } from '../house';
import type { Palette } from './palette';

/**
 * A short label: small capitals, widely spaced. The engine's (src/engine/house.ts).
 * Source: pilot 1.7, the stations' names (s17.ts); chip-v3, 44 times in 18 shots.
 */
export { tag };

/** A size for painted words that stays readable on a small screen. Source: chip-v3 scenes/kit.ts. */
export const size = (f: Frame, px: number, min = 11) => legible(px, f, min);

/**
 * Words in the caption's serif, in the picture: a name, a number being counted.
 * Source: chip-v3 scenes/kit.ts, `serif` (2.2's sum, 3.5 "TSMC", 4.4 "Extreme ultraviolet.").
 */
export function serif(c: Ctx, p: Palette, str: string, x: number, y: number, px: number, a = 1, align: CanvasTextAlign = 'center', color = p.ink, weight = 420) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${weight} ${px}px ${SERIF}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str, x, y);
  c.restore();
}

/**
 * A name, and under it what it is: the serif in the palette's hot light, then a tag.
 * `y` is the name's baseline.
 * Source: chip-v3 4.11, "ASML / the Netherlands", "ZEISS / mirrors · Germany" (ch4/s410.ts, `name`).
 */
export function named(c: Ctx, p: Palette, f: Frame, str: string, sub: string, x: number, y: number, a = 1, px = 46) {
  serif(c, p, str, x, y, size(f, px, 20), a, 'center', p.hot, 480);
  tag(c, sub, x, y + px * 0.74, p.pale, 0.85 * a, 'center', size(f, 14, 10.5));
}

/**
 * Set the stroke to a hairline of the palette's pale light, then draw any path with it:
 * a station's sign, a bracket, an outline.
 * Source: pilot 1.7 (s17.ts, `hairline`); chip-v3 scenes/kit.ts, 66 times in 18 shots.
 */
export function hairline(c: Ctx, p: Palette, a = 1, w = 1.4, color = p.pale) {
  c.strokeStyle = rgba(color, clamp(a));
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
/** A straight stroke in the current hairline. Source: chip-v3 scenes/kit.ts. */
export function stroke(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

export { SANS, SERIF };
