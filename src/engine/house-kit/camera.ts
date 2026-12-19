/**
 * The camera's own moves. It is a patient narrator (BIBLE.md, "Calm camera"): it breathes
 * (that is in the stage), it leans in, and when the lesson is scale it goes in through one
 * small part of the picture until that part is the whole subject.
 */
import { seg, withAffine, zoomCamera, type Ctx, type Portal } from '../draw';
import { haze } from '../house';
import type { Palette } from './palette';
import { CX, CY } from './stage';

/**
 * Lean in: the picture grows a little about the point the eye is on. Ease it in and out
 * over seconds, not frames: `lean(c, CX, CY, lerp(1, 1.2, seg(t, 4.9, 8.5, ease.io)), draw)`.
 * Source: pilot 1.4, the camera leaning in to the chip as its switches appear (s14.ts,
 * `LEAN`); chip-v3 3.1, in to the one grain (ch3/s31.ts).
 */
export function lean(c: Ctx, x: number, y: number, s: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.translate(-x, -y);
  draw();
  c.restore();
}

/**
 * A step of a zoom through scale: the next picture's point `to` sits on this picture's point
 * `at`, `times` smaller. Source: pilot 1.3 (s13.ts).
 */
export const portal = (at: [number, number], to: [number, number], times: number): Portal => ({ x: at[0] - to[0] / times, y: at[1] - to[1] / times, w: 1600 / times });

/** A curve from 0 to 1 that leaves with slope `m0` and arrives with slope `m1` (0 for a standstill). */
const hermite = (u: number, m0: number, m1: number) => m0 * (u ** 3 - 2 * u * u + u) + (3 * u * u - 2 * u ** 3) + m1 * (u ** 3 - u * u);

/**
 * Where a zoom is at moment `t`: 0 is the first picture full frame, 1 the second, 1.5 halfway
 * from the second to the third. `legs` are the times of each step, one after the other.
 * The camera never stops between two legs that touch: it eases a little as each picture
 * fills the frame and is going the same speed on both sides. Where there is a gap between
 * two legs it comes to rest, gently, and leaves gently.
 * Source: pilot 1.3 (s13.ts, `zoomAt`).
 */
export function zoomLegs(t: number, legs: [number, number][]): number {
  if (t <= legs[0][0]) return 0;
  let j = 0;
  while (j < legs.length - 1 && t >= legs[j + 1][0]) j++;
  const u = seg(t, legs[j][0], legs[j][1]);
  const len = (k: number) => legs[k][1] - legs[k][0];
  const through = (k: number) => (0.76 * 2) / (len(k) + len(k + 1));
  const m0 = j === 0 || legs[j - 1][1] < legs[j][0] - 0.01 ? 0 : through(j - 1) * len(j);
  const m1 = j === legs.length - 1 || legs[j][1] < legs[j + 1][0] - 0.01 ? 0 : through(j) * len(j);
  return j + hermite(u, m0, m1);
}

/**
 * One continuous zoom through nested pictures: a few shapes each, every one sitting inside
 * one small part of the picture before it. The picture the camera is leaving thins out as
 * the next gathers, so what was a detail a moment ago is the whole subject now. Each picture
 * is drawn in its own 1600×900 frame and is told `px` (stage units to one of its own, so a
 * hairline can stay a hairline) and how much of it is there. Returns which picture the camera
 * is in and how far it is towards the next.
 * Source: pilot 1.3 (s13.ts); chip-v3 6.4, the same zoom in the viewer's hand (ch6/s62.ts).
 */
export function zoomThrough(c: Ctx, portals: Portal[], z: number, pictures: ((px: number, a: number) => void)[]) {
  const { j, f: into, m } = zoomCamera(portals, z);
  pictures.forEach((draw, i) => {
    const a = i === j ? 1 - seg(into, 0.42, 0.9) : i === j + 1 ? seg(into, 0.18, 0.62) : 0;
    if (a <= 0.003) return;
    c.save();
    c.globalAlpha *= a;
    withAffine(c, m[i], () => draw(m[i].s, a));
    c.restore();
  });
  return { j, into };
}

/**
 * Going in through something bright: for a moment, between two pictures, the light is all
 * there is. `into` is how far the camera is towards the next picture.
 * Source: pilot 1.3, through the slit of light (s13.ts); chip-v3 6.4 (ch6/s62.ts).
 */
export function throughLight(c: Ctx, p: Palette, into: number, a = 0.34) {
  haze(c, CX, CY + 40, 900, 520, p.halo, a * Math.sin(Math.PI * seg(into, 0.25, 0.95)) ** 1.5);
}
