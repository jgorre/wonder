/**
 * 1.6: the map again. A dotted path draws itself from the cattle of Texas to the end of the
 * track; the herd appears at its start and sets out.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { MAP_AT, RAILHEAD, TRAIL_START } from './map';
import { mapShot } from './s12';
import { MAP_AFTER_13 } from './s13';
import { cuesFor, saidBy } from './timing';

const CUES = cuesFor('1.6', 0.5, [0.55]);
export const T16 = { cues: CUES, seconds: saidBy('1.6', CUES) + 1.3 };

/**
 * The camera eases a little towards the way north: how much closer, and towards what. Only a
 * little: the whole country stays in the picture, with air round it.
 */
const CLOSER = 1.05;
const ONTO: [number, number] = [lerp(TRAIL_START[0], RAILHEAD[0], 0.5), MAP_AT[1] - 30];

export function paint16(c: Ctx, f: Frame) {
  const { t } = f;
  const u = seg(t, 0.2, T16.seconds - 0.4, ease.io);
  const z = lerp(1, CLOSER, u);
  mapShot(c, f, { ...MAP_AFTER_13, show: 1, trail: seg(t, CUES[0] + 0.5, CUES[0] + 3.4, ease.io), herd: seg(t, CUES[1] + 0.2, CUES[1] + 1.8) }, undefined, undefined, (g) => {
    // about a point on the way north, so that is what holds still while the rest opens out
    g.translate(ONTO[0], ONTO[1]);
    g.scale(z, z);
    g.translate(-ONTO[0], -ONTO[1]);
  });
}
