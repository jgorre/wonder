/**
 * Solid things. Objects are symbols, not models (docs/art-direction.md): nearly every symbol
 * in the sources is built from one dark slab with a lit edge, and the light inside it.
 * A topic draws its own symbols; these are the two parts they are drawn from.
 */
import { clamp, hexMix, lerp, rgba, type Ctx } from '../draw';
import { glow, rrect } from '../house';
import type { Palette } from './palette';

/**
 * A solid thing: a rounded slab, lighter at its top edge and sinking into the dark below,
 * with a hairline rim. `lit` (0..1) tints it with the palette's light and turns its rim hot:
 * the one the eye should rest on. `px` is how many stage units one of its own covers right
 * now, so the rim stays a hairline however far a camera has zoomed.
 * Source: chip-v3 chapter 4, the machine's parts (ch4/machine.ts, `block`); the same build
 * as the pilot's building, rack and chip package (scenes/ch1/symbols.ts).
 */
export function slab(c: Ctx, p: Palette, x: number, y: number, w: number, h: number, lit = 0, r = 7, px = 1) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hexMix(p.mid, p.hi, 0.4));
  g.addColorStop(0.12, hexMix(p.body, p.mid, 0.5));
  g.addColorStop(1, hexMix(p.bg1, p.body, 0.3));
  rrect(c, x, y, w, h, r);
  c.fillStyle = g;
  c.fill();
  if (lit > 0) {
    c.fillStyle = rgba(p.halo, 0.3 * clamp(lit));
    c.fill();
  }
  c.strokeStyle = rgba(lit > 0 ? hexMix(p.line, p.hot, clamp(lit * 4)) : p.line, lerp(0.75, 1, clamp(lit)));
  c.lineWidth = lerp(1.3, 2, clamp(lit)) / Math.max(px, 0.05);
  c.stroke();
}

/**
 * A light inside a solid thing: a dark opening, and `v` (0..1) of light in it, hot at the
 * top, with its glow on the air in front.
 * Source: pilot 1.2 and 1.3, the building's slits of light (scenes/ch1/symbols.ts, `building`).
 */
export function lamp(c: Ctx, p: Palette, x: number, y: number, w: number, h: number, v: number) {
  c.fillStyle = hexMix(p.bg1, p.body, 0.1);
  rrect(c, x - w / 2, y - h / 2, w, h, Math.min(3, w / 3));
  c.fill();
  v = clamp(v);
  if (v <= 0) return;
  const fill = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  fill.addColorStop(0, rgba(p.hot, v));
  fill.addColorStop(1, rgba(hexMix(p.halo, p.pale, 0.4), v));
  c.fillStyle = fill;
  c.fill();
  glow(c, x, y, h, p.halo, 0.42 * v);
}
