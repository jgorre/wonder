/**
 * 1.3: one continuous zoom, from the building to a single chip. Building, row after row of
 * racks, one rack, one computer, one chip: five pictures of a few shapes each, every one
 * sitting inside one small part of the picture before it.
 *
 * The zoom is about scale, so the camera never stops: it only eases a little as each picture
 * fills the frame, and what was a detail a moment ago is the whole subject now.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, withAffine, zoomCamera, type Ctx, type Portal } from '../../../../src/engine/draw';
import { camera, haze } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { airAt, chapterAir, CHIP, CX, CY } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { handover, settle, waiting } from '../kit';
import { GROUND, landed, work12, working } from './s12';
import { script, timing } from './timing';
import { BUILDING, chip, CHIP_SIZE, RACK, rack, rackTrayY, ROWS, rows, rowsAt, slitX, TRAY, tray, trayChipX } from './symbols';

/** When things happen, in seconds. */
const FLOW = {
  seconds: 16.0,
  cues: [0.25, 6.6, 10.15],
  beats: undefined as Beat[] | undefined,
  /**
   * The four legs of the zoom, each from one picture filling the frame to the next: the
   * building to the hall, the hall to one rack, the rack to one computer, the computer to the chip.
   */
  legs: [[0.6, 3.5], [3.5, 6.1], [6.9, 9.5], [12.9, 15.4]],
  /** True if the camera rests between legs (then each leg eases from and to wherever it rests). */
  rests: true,
};
/**
 * The same, in beats. The first sentence is about the servers, so the camera goes in as far
 * as one server and rests there while the next two are read; then it goes in to the chip.
 */
const BEATS: typeof FLOW = (() => {
  const b = script('1.3');
  b.move(0.4); // the building, found
  b.say(); // "Inside are rows and rows of servers: powerful computers, stacked in tall racks."
  const z = b.move(7.0); // through a slit of light: the hall, one rack, one server
  b.move(0.2);
  b.say(); // "Your answer was worked out by AI chips inside them."
  b.move(1.6); // the chips on the board, working together
  b.say(); // "It usually takes several of these chips, working together, just to answer one question."
  const chip = b.move(2.5); // in to one chip
  b.move(0.4);
  return { seconds: b.now, cues: b.beats.map((s) => s.at), beats: b.beats, legs: [[z, z + 2.7], [z + 2.7, z + 5.0], [z + 5.0, z + 7.0], [chip, chip + 2.5]], rests: true };
})();
export const T13 = () => timing(FLOW, BEATS);

/**
 * While the shot waits, the chip the camera came to rest on goes on working: the light inside
 * it rises and falls, slowly, on the beat the chips on the board were working to. It starts
 * from the chip at rest and grows from nothing.
 */
const wait = waiting();
/** How long 1.3 had waited when the viewer moved on: 1.4 cuts in on this chip, and lets its light settle. */
export const glow13 = handover<number>();
/** How brightly the chip burns `w` seconds into the wait (1 is its resting glow). */
export const glowAt = (w: number) => (w <= 0 ? 1 : 1 + 0.26 * settle(w, 2.2) * Math.sin(w * 1.7));

/** Which small part of each picture the camera goes into. */
export const SLIT = 12;
export const HOT_RACK: [number, number] = [1, 8];
export const HOT_TRAY = 3;
export const HOT_CHIP = 1;

/** A portal that puts the next picture's point `to` on this picture's point `at`, `times` smaller. */
export const portal = (at: [number, number], to: [number, number], times: number): Portal => ({ x: at[0] - to[0] / times, y: at[1] - to[1] / times, w: 1600 / times });

export const HALL: [number, number] = [CX, CY];
const [rackX, rackY] = rowsAt(...HOT_RACK);
const TIMES = [16, RACK.w / ROWS.rack, TRAY.w / RACK.tray, CHIP_SIZE / TRAY.chip];
export const PORTALS: Portal[] = [
  portal([GROUND[0] + slitX(SLIT), GROUND[1] + BUILDING.slitTop + BUILDING.slitH / 2], HALL, TIMES[0]),
  portal([HALL[0] + rackX, HALL[1] + rackY], [CX, CY - 5], TIMES[1]),
  portal([CX, CY - 5 + rackTrayY(HOT_TRAY)], [CX, CY], TIMES[2]),
  portal([CX + trayChipX(HOT_CHIP), CY], [CX, CY], TIMES[3]),
];
/** A curve from 0 to 1 that leaves with slope `m0` and arrives with slope `m1` (0 for a standstill). */
const hermite = (u: number, m0: number, m1: number) => m0 * (u ** 3 - 2 * u * u + u) + (3 * u * u - 2 * u ** 3) + m1 * (u ** 3 - u * u);

/** Where the camera is at a moment: 0 is the building, 4 the chip, 1.5 halfway from the hall to the rack. */
function zoomAt(t: number): number {
  const { legs, rests } = T13();
  if (t <= legs[0][0]) return 0;
  let j = 0;
  while (j < legs.length - 1 && t >= legs[j + 1][0]) j++;
  const u = seg(t, legs[j][0], legs[j][1]);
  if (!rests) {
    // it never stops: it eases as each picture fills the frame, and hurries between them
    const soft = j === 0 ? lerp(u, ease.quadIn(u), 0.5) : u;
    return j + lerp(soft, ease.sine(soft), j === legs.length - 1 ? 0.9 : 0.62);
  }
  // With rests: a leg leaves a standstill gently and comes to one gently; where two legs meet
  // without a rest the camera only eases a little, and is going the same speed on both sides.
  const len = (k: number) => legs[k][1] - legs[k][0];
  const through = (k: number) => (0.76 * 2) / (len(k) + len(k + 1));
  const m0 = j === 0 || legs[j - 1][1] < legs[j][0] - 0.01 ? 0 : through(j - 1) * len(j);
  const m1 = j === legs.length - 1 || legs[j][1] < legs[j + 1][0] - 0.01 ? 0 : through(j) * len(j);
  return j + hermite(u, m0, m1);
}

export function paint13(c: Ctx, f: Frame) {
  // Reduced motion shows one still for each sentence. The first sentence is about the rows,
  // so its still is the hall, not wherever the zoom happens to be when the second arrives.
  const T = T13();
  const t = f.reduced && f.t < (T.rests ? T.legs[0][0] : T.cues[1]) ? T.legs[0][1] : f.t;
  const z = zoomAt(t);
  const w = wait(f);
  glow13.leave(f, w);
  // (1.2's wave of light, if the viewer moved on while the building was working: it dies away under the first words)
  const was = work12.take(f);
  const work = was ? working(was + f.life, settle(was, 1.6) * (1 - seg(f.life, 0, 1.1, ease.io))) : null;
  const { j, f: into, m } = zoomCamera(PORTALS, z);
  const air = chapterAir(11);
  const at = airAt(f, LOW, 0.95 - 0.2 * seg(z, 0.2, 1) + 0.25 * seg(z, 3.2, 4));
  /** How much of picture `i` is there: the one the camera is leaving thins out as the next gathers. */
  const shown = (i: number) => (i === j ? 1 - seg(into, 0.42, 0.9) : i === j + 1 ? seg(into, 0.18, 0.62) : i < j ? 0 : 0);
  const pictures: ((px: number, a: number) => void)[] = [
    // the light leads the eye: every slit but the one the camera is heading for goes dim, the
    // far ones first (and a row of bright bars is not swept across the frame)
    (_, a) =>
      landed(
        c,
        (i) => {
          const from = T.legs[0][0] + 0.45 * (1 - Math.min(1, Math.abs(i - SLIT) / 11));
          return (i === SLIT ? 1 : 1 - 0.9 * seg(t, from - 0.1, from + 0.5, ease.io)) * (work ? work.lit(i) : 1);
        },
        a,
        work && work.amount > 0 ? work.halo : undefined,
      ),
    (px) => {
      c.translate(...HALL);
      // the racks arrive from the one the camera is heading for, outwards
      rows(c, px, HOT_RACK, (row, col) => seg(z, 0.3 + 0.035 * Math.hypot(row - HOT_RACK[0], (col - HOT_RACK[1]) * 0.5), 0.62 + 0.035 * Math.hypot(row - HOT_RACK[0], (col - HOT_RACK[1]) * 0.5), ease.out));
    },
    (px) => {
      c.translate(CX, CY - 5);
      rack(c, px, HOT_TRAY, seg(px, 0.5, 1));
    },
    (px) => {
      c.translate(CX, CY);
      // "several of these chips, working together": while the camera rests on the board, the
      // work passes along the chips, and every one of them is plainly alight
      const together = T.rests ? seg(t, T.legs[2][1] - 0.4, T.legs[2][1] + 0.6, ease.io) * (1 - seg(t, T.legs[3][0] + 0.2, T.legs[3][0] + 1.4, ease.io)) : 0;
      tray(c, px, HOT_CHIP, (i) => lerp(0.5 + 0.5 * Math.sin(f.film * 1.7 + i * 1.9), 1.55 + 0.75 * Math.sin(f.film * 3.4 - i * 1.25) ** 2, together), seg(px, 0.45, 1), together);
    },
    (px) => {
      c.translate(CX, CY);
      chip(c, CHIP_SIZE, px, glowAt(w), 1);
    },
  ];

  camera(c, f.film, () => {
    air.behind(c, at);
    pictures.forEach((draw, i) => {
      const a = shown(i);
      if (a <= 0.003) return;
      c.save();
      c.globalAlpha = i === 0 ? 1 : a;
      withAffine(c, m[i], () => draw(m[i].s, a));
      c.restore();
    });
    // through the slit of light: for a moment the light is all there is
    if (j === 0) haze(c, CX, CY + 40, 900, 520, CHIP.violet, 0.34 * Math.sin(Math.PI * seg(into, 0.25, 0.95)) ** 1.5);
    air.over(c, at);
  });
  air.grain(c, at);
}
