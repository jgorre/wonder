/**
 * 1.4: one chip. It turns slowly, the way you would turn something small in your hand; then
 * its surface comes alive with points of light, switching on and off.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, rrect, streak } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { airAt, chapterAir, CHIP, CX, CY } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { glow13, glowAt } from './s13';
import { chip, CHIP_SIZE, switches, turned } from './symbols';
import { script, timing } from './timing';

/** When things happen, in seconds. */
const FLOW = {
  seconds: 13.2,
  cues: [0.3, 2.95, 5.1, 10.5],
  beats: undefined as Beat[] | undefined,
  /** It turns one way, then the other, and comes back to face us. */
  turns: [[0.5, 3.5], [3.1, 6.5]],
  /** While it turns it also tips towards us: when, and how far. */
  tips: [[0.5, 6.5]],
  tip: 0.2,
  /** The switches appear, and the camera leans in. */
  alive: 5.4,
  lean: [5.2, 9.6],
  /** "How many?" */
  ask: 10.5,
};
/** The same, in beats: each sentence, then what it sets off. Each turn is its own motion, and it faces us squarely between them. */
const BEATS: typeof FLOW = (() => {
  const b = script('1.4');
  b.move(0.4); // the chip, where the zoom left it
  b.say(); // "This is one of the newest AI chips."
  const one = b.move(3.0); // it turns one way, and back
  b.move(0.15);
  b.say(); // "You could hold it in one hand."
  const other = b.move(3.4); // and the other way
  b.move(0.15);
  b.say(); // "Inside it are billions of tiny switches called transistors, flicking on and off."
  const alive = b.move(2.7); // the switches appear, and the camera leans in
  b.say(); // "How many?"
  const ask = b.move(1.7); // for a moment they all work at once
  return {
    seconds: b.now,
    cues: b.beats.map((s) => s.at),
    beats: b.beats,
    turns: [[one, one + 3.0], [other, other + 3.4]],
    tips: [[one, one + 3.0], [other, other + 3.4]],
    tip: 0.12,
    alive,
    lean: [alive, alive + 2.5],
    ask,
  };
})();
export const T14 = () => timing(FLOW, BEATS);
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
  const T = T14();
  const yaw = 0.52 * bell(t, T.turns[0][0], T.turns[0][1]) - 0.4 * bell(t, T.turns[1][0], T.turns[1][1]);
  const pitch = T.tip * T.tips.reduce((sum, [a, b]) => sum + bell(t, a, b), 0);
  const alive = seg(t, T.alive, T.alive + 1.7);
  const lean = lerp(1, LEAN, seg(t, T.lean[0], T.lean[1], ease.io));
  const ask = seg(t, T.ask, T.ask + 1.4, ease.out);
  // (1.3's chip, if its light was rising or falling when the viewer moved on: it settles under the first words)
  const was = glow13.take(f);
  const carried = was ? 1 + (glowAt(was + f.life) - 1) * (1 - seg(f.life, 0, 1.6, ease.io)) : 1;
  const air = chapterAir(11);
  const at = airAt(f, lerp(LOW, 0.42, ask), 1);

  camera(c, f.film, () => {
    air.behind(c, at);
    c.save();
    c.translate(CX, CY);
    c.scale(lean, lean);
    turned(c, CHIP_SIZE, yaw, pitch, () => {
      // "How many?": for a moment they all work at once
      liveChip(c, CHIP_SIZE, lean, f.film, { lit: (1 + 0.2 * Math.sin(Math.PI * ask)) * carried, alive, busy: 0.5 + 0.4 * Math.sin(Math.PI * ask) });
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
