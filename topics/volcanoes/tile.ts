/**
 * The volcano's card on the Question Wall (src/home). Only this: the film itself knows nothing of it.
 *
 * The scene is the film's own shot 1.1, the mountain under the night sky, at the moment it is all there, on the
 * film's clock. So the card grows straight into the film. Asleep, the mountain is quiet: the night drifts, and a
 * faint ring runs out along the ground now and then. Under the pointer it wakes: the ground shakes, and a warm
 * light rises inside it. What the card adds to 1.1's picture is gone by the time the card has grown into it: the
 * film opens on a cold, quiet mountain, as written.
 */
import type { Frame } from '../../src/engine/canvas';
import { lerp, type Ctx } from '../../src/engine/draw';
import { glow } from '../../src/engine/house-kit';
import type { Easel, Paint, Tile } from '../../src/home/tile';
import { stage, V } from './look';
import { AIR11, HERE11, place } from './scenes/ch1/shots';
import { outline } from './scenes/mountain';

/** The film's clock when the card's own is at 0. */
const CLOCK = 5;
/** How strongly the ground shakes while the card is asleep (the film's own tremor is 1), and how slowly against the film's. */
const REST = 0.3;
const SLOW = 0.6;

const OUTLINE = outline();
/**
 * The warm light inside the mountain, about the middle of its foot: no shape, only a glow that rises from under
 * the ground and stays inside the outline, below the snow. Light means heat (look.ts).
 */
function warmth(c: Ctx, a: number, clock: number) {
  if (a <= 0.003) return;
  const breath = 0.9 + 0.1 * Math.sin(clock * 1.1);
  const y = lerp(60, -104, a);
  c.save();
  c.beginPath();
  OUTLINE.forEach(([x, py], i) => (i ? c.lineTo(x, py) : c.moveTo(x, py)));
  c.closePath();
  c.clip();
  glow(c, 6, y, 430, V.halo, 0.8 * a * breath);
  glow(c, 6, y + 16, 210, V.pale, 0.6 * a * breath);
  glow(c, 6, y + 20, 64, V.hot, 0.36 * a * breath);
  c.restore();
}

function volcano({ k }: Easel): Paint {
  return (c, t, v, g) => {
    // what the card adds to the film's picture is gone by the time the card has grown into it
    const own = 1 - g;
    const awake = v * own;
    const film = CLOCK + t;
    const f: Frame = { t: HERE11, duration: 1, life: film, film, k, scale: 1, reduced: false, live: false };
    stage(c, f, { ...AIR11, glow: lerp(AIR11.glow, 0.5, awake) }, () => {
      // (the rings keep a slower clock than the night: a card's clock runs faster under the pointer)
      place(c, { ...f, film: film * SLOW }, {}, { rings: lerp(REST, 1, v) * own, shaking: 0.55 * awake }, () => warmth(c, awake, film));
    });
    return 0.07 * Math.sin(film * 0.5) * (1 - v);
  };
}

export const tile: Tile = {
  face: '#040817',
  lit: '#ffc878',
  ring: '#3e5fc4',
  small: { lines: 'Why do\nvolcanoes\nerupt?', s: 0.35, at: 0.75, hy: 156 },
  scene: volcano,
  first: { from: HERE11, life: (t) => CLOCK + t },
};
