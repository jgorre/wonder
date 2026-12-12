/**
 * 1.4: one chip. It turns slowly, the way you would turn something small in your hand; then
 * its surface comes alive with points of light, switching on and off.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, rrect, streak } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { airAt, chapterAir, CHIP, CX, CY } from '../../look';
import { chip, CHIP_SIZE, switches, turned } from './symbols';

/** When things happen, in seconds. */
export const T14 = {
  seconds: 10.6,
  cues: [0.3, 2.7, 5.1, 8.9],
  /** It turns one way, then the other, and comes back to face us. */
  turn: [0.5, 6.5],
  /** The switches appear, and the camera leans in. */
  alive: 5.1,
  /** "How many?" */
  ask: 8.9,
};
/** How much larger the chip is once the camera has leaned in. 1.5 opens on this. */
export const LEAN = 1.2;

const bell = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)) ** 2;

/**
 * The chip, alive: its switches over its die. Shared with the shots that follow, so the chip
 * is the same chip, on the same beat, on both sides of every cut.
 */
export function liveChip(c: Ctx, size: number, px: number, clock: number, o: { lit?: number; alive?: number; busy?: number; detail?: number } = {}) {
  const alive = o.alive ?? 1;
  chip(c, size, px, (o.lit ?? 1) * (1 - 0.22 * alive), o.detail ?? 1);
  switches(c, size, clock, alive, o.busy ?? 0.5);
}

export function paint14(c: Ctx, f: Frame) {
  const { t } = f;
  const yaw = 0.52 * bell(t, T14.turn[0], 3.5) - 0.4 * bell(t, 3.1, T14.turn[1]);
  const pitch = 0.2 * bell(t, T14.turn[0], T14.turn[1]);
  const alive = seg(t, T14.alive, T14.alive + 1.7);
  const lean = lerp(1, LEAN, seg(t, T14.alive - 0.2, T14.ask - 0.4, ease.io));
  const ask = seg(t, T14.ask, T14.ask + 1.4, ease.out);
  const air = chapterAir(11);
  const at = airAt(f, lerp(LOW, 0.42, ask), 1);

  camera(c, f.film, () => {
    air.behind(c, at);
    c.save();
    c.translate(CX, CY);
    c.scale(lean, lean);
    turned(c, CHIP_SIZE, yaw, pitch, () => {
      // "How many?": for a moment they all work at once
      liveChip(c, CHIP_SIZE, lean, f.film, { lit: 1 + 0.2 * Math.sin(Math.PI * ask), alive, busy: 0.5 + 0.4 * Math.sin(Math.PI * ask) });
      // a glint crosses the lid as it turns
      const glint = Math.abs(yaw) / 0.52;
      if (glint > 0.01) {
        c.save();
        rrect(c, -CHIP_SIZE / 2, -CHIP_SIZE / 2, CHIP_SIZE, CHIP_SIZE, CHIP_SIZE * 0.075);
        c.clip();
        streak(c, (yaw / 0.52) * CHIP_SIZE * 0.62, 0, CHIP_SIZE * 0.3, CHIP_SIZE * 1.3, CHIP.pale, 0.2 * glint, 0.42);
        c.restore();
      }
    });
    c.restore();
    air.over(c, at);
  });
  air.grain(c, at);
}
