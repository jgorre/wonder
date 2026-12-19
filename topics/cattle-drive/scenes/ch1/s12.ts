/**
 * 1.2: the map. The war is over; Texas fills with cattle; far to the north, the cities light up.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { LOW } from '../../../../src/engine/atmosphere';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { camera } from '../../../../src/engine/house';
import { airAt, mapAir } from '../../look';
import { paintMap, type MapState } from './map';
import { broughtIn, cuesFor, saidBy, waiting } from './timing';

const CUES = cuesFor('1.2', 0.5, [0.5, 0.95]);
export const T12 = { cues: CUES, seconds: saidBy('1.2', CUES) + 0.9 };

/** The map with everything 1.2 leaves on it. */
export const MAP_AFTER_12: MapState = { show: 1, cattle: 1, cities: 1, kansas: 0, rail: 0, chicago: 0, trail: 0, herd: 0 };

/**
 * One frame of a map shot: the air, the map through the breathing camera, anything the shot
 * adds, the lens. `move` is the shot's own camera move on the map (the air stays where it is).
 */
export function mapShot(c: Ctx, f: Frame, state: MapState, extra?: (c: Ctx) => void, dial = LOW, move?: (c: Ctx) => void) {
  const air = mapAir();
  const now = airAt(f, dial, 1);
  camera(c, f.film, () => {
    air.behind(c, now);
    c.save();
    move?.(c);
    paintMap(c, f, state, f.film);
    extra?.(c);
    c.restore();
    air.over(c, now);
  });
  air.grain(c, now);
}

/** While the shot waits, the cities' lights go on breathing, each in its own time, and deeper: they are what is hungry. */
const wait12 = waiting();

export function paint12(c: Ctx, f: Frame) {
  const { t } = f;
  mapShot(c, f, {
    ...MAP_AFTER_12,
    show: seg(t, 0.15, 1.5, ease.out),
    cattle: seg(t, CUES[1] - 0.1, CUES[1] + 3.0),
    cities: seg(t, CUES[2] + 0.1, CUES[2] + 2.6),
    deep: broughtIn(wait12(f), 2.5),
  });
}
