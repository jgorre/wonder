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
import { GROUND, landed } from './s12';
import { BUILDING, chip, CHIP_SIZE, RACK, rack, rackTrayY, ROWS, rows, rowsAt, slitX, TRAY, tray, trayChipX } from './symbols';

/** When things happen, in seconds. */
export const T13 = {
  seconds: 10.2,
  cues: [0.25, 5.5],
  /** When each picture fills the frame: the building, the hall, the rack, one computer, the chip. */
  fills: [0.5, 3.2, 5.5, 7.5, 9.3],
};

/** Which small part of each picture the camera goes into. */
const SLIT = 12;
const HOT_RACK: [number, number] = [1, 8];
const HOT_TRAY = 3;
const HOT_CHIP = 1;

/** A portal that puts the next picture's point `to` on this picture's point `at`, `times` smaller. */
const portal = (at: [number, number], to: [number, number], times: number): Portal => ({ x: at[0] - to[0] / times, y: at[1] - to[1] / times, w: 1600 / times });

const HALL: [number, number] = [CX, CY];
const [rackX, rackY] = rowsAt(...HOT_RACK);
const TIMES = [16, RACK.w / ROWS.rack, TRAY.w / RACK.tray, CHIP_SIZE / TRAY.chip];
const PORTALS: Portal[] = [
  portal([GROUND[0] + slitX(SLIT), GROUND[1] + BUILDING.slitTop + BUILDING.slitH / 2], HALL, TIMES[0]),
  portal([HALL[0] + rackX, HALL[1] + rackY], [CX, CY - 5], TIMES[1]),
  portal([CX, CY - 5 + rackTrayY(HOT_TRAY)], [CX, CY], TIMES[2]),
  portal([CX + trayChipX(HOT_CHIP), CY], [CX, CY], TIMES[3]),
];
/** Where the camera is at a moment: 0 is the building, 4 the chip, 1.5 halfway from the hall to the rack. */
function zoomAt(t: number): number {
  const K = T13.fills;
  if (t <= K[0]) return 0;
  let j = 0;
  while (j < K.length - 2 && t >= K[j + 1]) j++;
  const u = seg(t, K[j], K[j + 1]);
  // it never stops: it eases as each picture fills the frame, and hurries between them
  const soft = j === 0 ? lerp(u, ease.quadIn(u), 0.5) : u;
  return j + lerp(soft, ease.sine(soft), j === K.length - 2 ? 0.9 : 0.62);
}

export function paint13(c: Ctx, f: Frame) {
  // Reduced motion shows one still for each sentence. The first sentence is about the rows,
  // so its still is the hall, not wherever the zoom happens to be when the second arrives.
  const t = f.reduced && f.t < T13.cues[1] ? T13.fills[1] : f.t;
  const z = zoomAt(t);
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
          const from = T13.fills[0] + 0.45 * (1 - Math.min(1, Math.abs(i - SLIT) / 11));
          return i === SLIT ? 1 : 1 - 0.9 * seg(t, from - 0.1, from + 0.5, ease.io);
        },
        a,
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
      tray(c, px, HOT_CHIP, (i) => 0.5 + 0.5 * Math.sin(f.film * 1.7 + i * 1.9), seg(px, 0.45, 1));
    },
    (px) => {
      c.translate(CX, CY);
      chip(c, CHIP_SIZE, px, 1, 1);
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
