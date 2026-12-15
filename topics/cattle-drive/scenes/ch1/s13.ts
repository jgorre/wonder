/**
 * 1.3: the railroad comes west from Chicago and stops in Kansas, seen across the whole
 * country; then the camera eases closer, until Texas, Kansas and Chicago fill the picture.
 * One steer stands in Texas, worth about $2. And up north?
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { CATTLE, figure } from '../../look';
import { CHICAGO, PICKED, closerBy, letteringAt, lookCloser, type MapState } from './map';
import { MAP_AFTER_12, mapShot } from './s12';
import { standingSteer } from './steer';
import { cuesFor, saidBy, wordsOf } from './timing';

const CUES = cuesFor('1.3', 0.4, [0.55, 0.6]);
export const T13 = { cues: CUES, seconds: saidBy('1.3', CUES) + 1.2 };
const at = wordsOf('1.3', CUES);

/** The map with everything 1.3 leaves on it (but not its one steer). */
export const MAP_AFTER_13: MapState = { ...MAP_AFTER_12, kansas: 1, rail: 1, chicago: 1, dim: 1.2, zoom: closerBy(1) };

/** How large the one steer stands on the map. */
const SIZE = 0.56;

export function paint13(c: Ctx, f: Frame) {
  const { t } = f;
  // "…stops hundreds of miles away, in Kansas": the track is laid as it is said, from Chicago
  // west across the whole country's width
  const rail = seg(t, at(0, 0.05), at(0, 0.8), ease.io);
  // once the country has been taken in, the camera eases closer, slowly, until Texas, Kansas
  // and Chicago fill the picture: it has arrived as the one steer does
  const near = seg(t, at(0, 0.3), at(1, 0.15), ease.sine);
  const zoom = closerBy(near);
  const small = letteringAt(zoom);
  const one = seg(t, CUES[1], CUES[1] + 1.1, ease.out);
  const price = seg(t, at(1, 0.5), at(1, 0.5) + 0.7, ease.out);
  const ask = seg(t, at(2, 0.46), at(2, 0.46) + 0.8, ease.out);
  mapShot(
    c,
    f,
    { ...MAP_AFTER_12, rail, chicago: seg(t, CUES[0] + 0.2, CUES[0] + 1.1), kansas: seg(t, at(0, 0.57), at(0, 0.8), ease.out), dim: 1.2 * one, zoom },
    (g) => {
      // one steer, standing in Texas
      if (one > 0) {
        const [x, y] = PICKED;
        glow(g, x, y - 16, 72, CATTLE.gold, 0.3 * one);
        g.save();
        g.globalAlpha = one;
        g.translate(x, y);
        standingSteer(g, SIZE * lerp(0.82, 1, one), f.film, { light: 0.34, shadow: 0.7 });
        g.restore();
      }
      // its price: a small tag on a hairline
      if (price > 0) {
        const [x, y] = PICKED;
        g.save();
        g.globalAlpha = price;
        g.strokeStyle = CATTLE.gold;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x - 40, y - 19);
        g.lineTo(x - 40 - 72 * price, y - 19);
        g.stroke();
        g.restore();
        figure(g, '$2', x - 122, y - 7 * small, 36 * small, CATTLE.hot, price, 'right');
      }
      // "…up north?": the same question, hung on Chicago
      if (ask > 0) {
        const [x, y] = CHICAGO;
        glow(g, x, y, 56, CATTLE.gold, 0.5 * ask * (0.8 + 0.2 * Math.sin(f.film * 2.2)));
        // (in the lake's dark, beside its light: the city's name is on its other side)
        figure(g, '?', x + 27, y + 14 * small, 36 * small, CATTLE.hot, ask, 'center');
      }
    },
    undefined,
    (g) => lookCloser(g, near),
  );
}
