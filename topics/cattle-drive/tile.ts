/**
 * The cattle drive's card on the Question Wall (src/home). Only this: the film itself knows nothing of it.
 * The scene is the film's own shot 1.1, walking on for ever, so the card grows straight into the film.
 */
import type { Easel, Paint, Tile } from '../../src/home/tile';
import { glow, haze, mod } from '../../src/home/paint';
import { lerp, prng } from '../../src/engine/draw';
import { paint11 } from './scenes/ch1/s11';

/** Shot 1.1 comes up out of the dark for this long. From the wall it is already light, so that is left out. */
const OPEN = 1.9;

const MOTES = (() => {
  const r = prng(61);
  return Array.from({ length: 60 }, () => [r() * 1700, r() * 420, r(), r()]);
})();
function cattle({ k }: Easel): Paint {
  return (c, t, v, g) => {
    // what the card adds to the film's picture is gone by the time the card has grown into it
    const own = 1 - g;
    // (the film's camera leans in over the shot; here it holds where the still has it, and only walks)
    paint11(c, { t: lerp(5, OPEN, g), duration: 20, life: 5 + t, film: 5 + t, k, scale: 1, reduced: false, live: false });
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    // dust thickening and thinning in front of the sun; under the pointer, the sun comes through it
    haze(c, 1010 + 60 * Math.sin(t * 0.19), 470, 620, 260, '#ff8a40', (0.07 * (0.5 - 0.5 * Math.cos(t * 0.42)) + 0.12 * v) * own);
    glow(c, 1030, 480, 620, '#ffb060', 0.3 * v * own);
    if (v * own > 0.01)
      for (const [x0, y0, q, w] of MOTES) {
        const x = mod(x0 - t * (14 + q * 26), 1700) - 50;
        const y = 640 - mod(y0 + t * (6 + w * 12), 420);
        const a = Math.sin((Math.PI * (640 - y)) / 420) * v * own * (0.35 + 0.5 * q);
        glow(c, x, y + 6 * Math.sin(t * 0.6 + w * 9), 5 + q * 9, '#ffcf94', a);
      }
    return -0.13 * Math.cos(t * 0.42);
  };
}

export const tile: Tile = {
  face: '#0c0610',
  lit: '#ffae70',
  ring: '#ff7a3c',
  big: { lines: 'How did a cattle\ndrive work?', s: 0.66, at: 0.74, hy: 334, dark: 0.12 },
  scene: cattle,
  first: { from: OPEN, life: (t) => 5 + t },
};
