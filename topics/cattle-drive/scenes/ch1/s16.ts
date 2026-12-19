/**
 * 1.6: the map again, from as close as 1.3 left it. A dotted path draws itself from the cattle of Texas to the end of the
 * track; the herd appears at its start and sets out.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { CATTLE } from '../../look';
import { MAP_AT, RAILHEAD, TRAIL, TRAIL_START, closerBy, lookCloser, pointOn } from './map';
import { mapShot } from './s12';
import { MAP_AFTER_13 } from './s13';
import { cuesFor, saidBy, waiting, wordsOf } from './timing';

const CUES = cuesFor('1.6', 0.5, [0.55]);
export const T16 = { cues: CUES, seconds: saidBy('1.6', CUES) + 1.3 };
const at = wordsOf('1.6', CUES);

/**
 * The camera is where 1.3 left it (Texas, Kansas and Chicago filling the picture), and eases a
 * very little closer still over the whole shot, towards the way north.
 */
const CLOSER = 1.05;
const ONTO: [number, number] = [lerp(TRAIL_START[0], RAILHEAD[0], 0.5), MAP_AT[1] - 30];

/**
 * While the shot waits, the light that drew the trail goes up it again, and again: from the
 * herd to the end of the track, the way the herd has to go. It comes out of nothing where the
 * herd is and is gone into the track's end, so one journey follows another with no start to see.
 */
const GOES = { from: 0.4, takes: 6.5, sets: 62 };
const wait16 = waiting();

export function paint16(c: Ctx, f: Frame) {
  const { t } = f;
  const u = seg(t, 0, T16.seconds, ease.sine);
  const z = lerp(1, CLOSER, u);
  const trail = seg(t, at(0, 0.15), at(0, 1.02), ease.io);
  const w = wait16(f);
  const going = (g: Ctx) => {
    if (w <= GOES.from) return;
    const u = ((w - GOES.from) / GOES.takes) % 1;
    const p = pointOn(TRAIL, lerp(GOES.sets, TRAIL.length, u));
    const lit = Math.sin(Math.PI * u) ** 0.6;
    glow(g, p.x, p.y, 28, CATTLE.gold, 0.7 * lit);
    glow(g, p.x, p.y, 9, CATTLE.hot, 0.95 * lit);
  };
  mapShot(c, f, { ...MAP_AFTER_13, show: 1, trail, herd: seg(t, CUES[1] + 0.2, CUES[1] + 1.8), zoom: closerBy(1) * z }, going, undefined, (g) => {
    lookCloser(g, 1);
    // about a point on the way north, so that is what holds still while the rest opens out
    g.translate(ONTO[0], ONTO[1]);
    g.scale(z, z);
    g.translate(-ONTO[0], -ONTO[1]);
  });
}
