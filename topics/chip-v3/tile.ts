/**
 * chip-v3's card on the Question Wall (src/home), and its hand-off into the film.
 *
 * The card shows the topic's signature image: the glowing chip of 1.4, in Chapter 1's air. The film does not open
 * on it: it opens on a chat (1.1), and that hook is not bent to fit the card. So the hand-off is designed (BIBLE.md,
 * "The homepage"). The card's picture is 1.1's own dark canvas, on the film's clock, with the chip in it. As the
 * card grows round it the chip goes back into that dark: it draws back, its switches fall still, its light goes
 * down, and it sinks away. The film begins while it is still going, and 1.1 finishes it behind the chat as the
 * question arrives. One move on one clock, with no fade between two pictures anywhere in it.
 *
 * The film knows this much of its card: 1.1 asks `fromCard` whether it was entered that way.
 */
import type { Frame } from '../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../src/engine/draw';
import { camera, rrect, streak } from '../../src/engine/house';
import { LOW } from '../../src/engine/atmosphere';
import { aloft, grown, LAND, type Easel, type Paint, type Tile } from '../../src/home/tile';
import { airAt, chapterAir, CHIP, CX, CY } from './look';
import { liveChip } from './scenes/ch1/s14';
import { turned } from './scenes/ch1/symbols';

/** The film's clock when the card's own is at 0. */
const CLOCK = 5;
/** How large the chip is on its card, in the film's units: it stands where the chat will, a little smaller than in 1.4. */
const SIZE = 290;
/** How large a small card shows the film's picture, against the film itself. */
const NEAR = 0.45;

/**
 * The chip goes back into the dark on one clock, `s`: seconds since its card left the wall. The card grows round
 * it, and it does not: it stays as large as it hung on the wall and then sinks a little (to this share of that),
 * so in the film's picture it draws back. Meanwhile it faces us again, its switches fall still, the light inside
 * it goes down, and it is gone. It has stopped sinking by the time the film begins (aloft(LAND), 0.94 s): for a
 * moment then the card's picture and the film's are both up, and they must be one picture.
 */
const FACES = [0, 0.5];
const SINKS = [0.2, 0.92];
const STILL = [0.15, 0.95];
const DARK = [0.3, 1.6];
const GONE = [0.45, 1.75];
const SINK = 0.72;

/** How much of the chip's light is left, and how much of the chip. */
const light = (s: number) => 1 - seg(s, DARK[0], DARK[1], ease.io);
const left = (s: number) => 1 - seg(s, GONE[0], GONE[1], ease.io);

/**
 * The chip at one moment. `clock` is the film's clock; `v` is how awake the card is (0 in its gentle loop, 1 under
 * the pointer); `s` is 0 for as long as the card hangs on the wall.
 */
function chip(c: Ctx, clock: number, v: number, s: number) {
  const here = left(s);
  if (here <= 0.003) return;
  // (how large the picture is shown now, against the film: its hairlines stay hairlines all the way)
  const shown = NEAR + (1 - NEAR) * grown(s);
  const size = ((SIZE * NEAR) / shown) * lerp(1, SINK, seg(s, SINKS[0], SINKS[1], ease.io));
  // asleep it only breathes, with a few switches at work in its middle; awake it is turned slowly in the hand, every switch working
  const work = 1 - seg(s, STILL[0], STILL[1], ease.io);
  const breath = lerp(0.9 + 0.07 * Math.sin(clock * 0.55), 1.1 + 0.04 * Math.sin(clock * 0.9), v);
  const turn = Math.sin(clock * 0.4) * v * (1 - seg(s, FACES[0], FACES[1], ease.io));
  c.save();
  c.translate(CX, CY);
  c.globalAlpha *= here;
  turned(c, size, 0.3 * turn, 0.1 * turn * turn, () => {
    liveChip(c, size, shown, clock, { lit: breath * light(s), alive: lerp(0.36, 1, v) * work, busy: lerp(0.2, 0.56, v) });
    // a glint crosses the lid as it turns
    if (Math.abs(turn) > 0.01) {
      c.save();
      rrect(c, -size / 2, -size / 2, size, size, size * 0.075);
      c.clip();
      streak(c, turn * size * 0.62, 0, size * 0.3, size * 1.3, CHIP.pale, 0.2 * Math.abs(turn), 0.42);
      c.restore();
    }
  });
  c.restore();
}

function scene({ k }: Easel): Paint {
  const air = chapterAir(11);
  return (c, t, v, g) => {
    const s = aloft(g);
    const f: Frame = { t: 0, duration: 1, life: CLOCK + t, film: CLOCK + t, k, scale: 1, reduced: false, live: false };
    // the air is 1.1's, lit by the chip for as long as it burns: the film eases it on from wherever the card leaves it
    const lit = light(s) * left(s);
    const at = airAt(f, lerp(LOW, 0.44, v * lit), lerp(0.2, 1, lit));
    camera(c, f.film, () => {
      air.behind(c, at);
      chip(c, f.film, v, s);
      air.over(c, at);
    });
    air.grain(c, at);
    return 0.1 * Math.sin(f.film * 0.55) * (1 - v);
  };
}

/** When the card last grew into the film (performance.now()). */
let landed = -1e9;
/**
 * For 1.1: if the film has just been entered from its card, the painter of what the card leaves behind, the chip
 * on the rest of its way into the dark. Null otherwise (the film opened by its address, or 1.1 come back to).
 */
export function fromCard(): ((c: Ctx, f: Frame) => void) | null {
  const now = performance.now() - landed < 250;
  landed = -1e9;
  return now ? (c, f) => chip(c, f.film, 1, aloft(LAND) + f.t) : null;
}

export const tile: Tile = {
  face: '#080826',
  lit: '#b3a8ff',
  ring: '#7c6aff',
  small: { lines: 'How are\nAI chips\nmade?', s: 0.42, hy: 193 },
  big: { lines: 'How are AI\nchips made?', s: 0.95, at: 0.81, hy: 435 },
  scene,
  first: { from: 0, life: (t) => CLOCK + t, landing: () => (landed = performance.now()) },
};
