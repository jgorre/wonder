/**
 * 1.6: the map again, from as close as 1.3 left it. A dotted path draws itself from the cattle of Texas to the end of the
 * track; the herd appears at its start and sets out.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { MAP_AT, RAILHEAD, TRAIL_START, closerBy, lookCloser } from './map';
import { mapShot } from './s12';
import { MAP_AFTER_13 } from './s13';
import { cuesFor, saidBy, wordsOf } from './timing';

const CUES = cuesFor('1.6', 0.5, [0.55]);
export const T16 = { cues: CUES, seconds: saidBy('1.6', CUES) + 1.3 };
const at = wordsOf('1.6', CUES);

/**
 * The camera is where 1.3 left it (Texas, Kansas and Chicago filling the picture), and eases a
 * very little closer still over the whole shot, towards the way north.
 */
const CLOSER = 1.05;
const ONTO: [number, number] = [lerp(TRAIL_START[0], RAILHEAD[0], 0.5), MAP_AT[1] - 30];

export function paint16(c: Ctx, f: Frame) {
  const { t } = f;
  const u = seg(t, 0, T16.seconds, ease.sine);
  const z = lerp(1, CLOSER, u);
  const trail = seg(t, at(0, 0.15), at(0, 1.02), ease.io);
  mapShot(c, f, { ...MAP_AFTER_13, show: 1, trail, herd: seg(t, CUES[1] + 0.2, CUES[1] + 1.8), zoom: closerBy(1) * z }, undefined, undefined, (g) => {
    lookCloser(g, 1);
    // about a point on the way north, so that is what holds still while the rest opens out
    g.translate(ONTO[0], ONTO[1]);
    g.scale(z, z);
    g.translate(-ONTO[0], -ONTO[1]);
  });
}
