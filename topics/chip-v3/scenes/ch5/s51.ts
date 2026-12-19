/**
 * 5.1 and 5.2: the ring.
 * 5.1  The machine, alone in an empty hall. Nothing happens. It does one thing. Then the
 *      others fade in round it, one by one, and it takes its place among them.
 * 5.2  One wafer goes round. Each station lights and is named as it arrives, and in the
 *      middle we watch what that station did to the layer.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, hairline, plan, size, stage } from '../kit';
import { wafer } from '../symbols';
import { FILM, layerDemo, PRINT, ring, RING, SMALL, stationAt, trackAt } from './parts';

export const T51 = plan('5.1', { lead: 0.4, tail: 2.0 });
export const T52 = plan('5.2', { lead: 0.4, tail: 2.0 });

const ALONE = { x: CX, y: 300, s: 0.86 };
/** The others arrive in this order: round the ring from the light machine. */
const ARRIVE = [2, 3, 4, 0];

/** The empty hall: a floor, going away, and a pool of light on it. */
function hall(c: Ctx, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  haze(c, CX, 470, 620, 70, CHIP.blue, 0.22);
  c.strokeStyle = rgba(CHIP.line, 0.22);
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -8; i <= 8; i++) {
    c.moveTo(CX + i * 46, 418);
    c.lineTo(CX + i * 150, 640);
  }
  for (const y of [418, 446, 490, 556]) {
    c.moveTo(CX - 8 * lerp(46, 150, (y - 418) / 222), y);
    c.lineTo(CX + 8 * lerp(46, 150, (y - 418) / 222), y);
  }
  c.stroke();
  c.restore();
}

export function paint51(c: Ctx, f: Frame) {
  const { t } = f;
  const [, S2, S3] = T51.cues;
  // the one thing it does
  const draws = during(t, S2 + 0.9, S3 - 0.1, 0.5, 0.6);
  // then it takes its place
  const place = seg(t, S3 + 0.1, S3 + 1.5, ease.io);
  const [px, py] = stationAt(PRINT);
  const a = [0, 1, 0, 0, 0];
  ARRIVE.forEach((i, n) => (a[i] = seg(t, S3 + 0.7 + n * 0.5, S3 + 1.3 + n * 0.5, ease.out)));
  const track = seg(t, S3 + 2.6, S3 + 3.4);

  stage(c, f, { glow: 0.55 }, () => {
    hall(c, 1 - place);
    ring(c, {
      a,
      lit: [0, 0.75 * draws, 0, 0, 0],
      named: [0, 0, 0, 0, 0],
      fs: size(f, 28, 15),
      film: f.film,
      track,
      print: { x: lerp(ALONE.x, px, place), y: lerp(ALONE.y, py, place), s: lerp(ALONE.s, SMALL, place) },
    });
  });
}

/** When the wafer reaches each station, and when it sets off again. */
const [, S2, S3, S4, S5] = T52.cues;
const ARRIVES = [S2 + 0.2, S3 + 0.2, S4 + 0.2, S5 + 0.25, S5 + 1.25];
const RIDE = 0.75;
const ENTERS = ARRIVES[0] - 1.0;
/** What each station does to the layer, in the middle: the time it takes. */
const WORKS = [1.5, 1.6, 2.4, 0.8, 0.8];

export function paint52(c: Ctx, f: Frame) {
  const { t } = f;
  // where the wafer is, in stations
  let at = -0.6;
  for (let i = 0; i < 5; i++) {
    const p = seg(t, i === 0 ? ENTERS : ARRIVES[i] - RIDE, ARRIVES[i], ease.io);
    if (p > 0) at = lerp(i === 0 ? -0.6 : i - 1, i, p);
  }
  const lit = [0, 1, 2, 3, 4].map((i) => during(t, ARRIVES[i] - 0.15, (ARRIVES[i + 1] ?? T52.seconds + 1) - RIDE + 0.2, 0.3, 0.5));
  const named = [0, 1, 2, 3, 4].map((i) => seg(t, ARRIVES[i] - 0.1, ARRIVES[i] + 0.4, ease.out));
  // the layer in the middle: each station's work begins as the wafer docks
  let s = 0;
  for (let i = 0; i < 5; i++) s = Math.max(s, i + seg(t, ARRIVES[i] + 0.1, ARRIVES[i] + 0.1 + WORKS[i]));
  const shown = seg(t, 0.2, 1.2, ease.out);
  const here = seg(t, ENTERS, ENTERS + 0.5);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 }, () => {
    ring(c, { a: [1, 1, 1, 1, 1], lit, named, fs: size(f, 28, 15), film: f.film, track: 1 });
    // one layer, close: what the station is doing to it
    layerDemo(c, RING.x, RING.y - 2, 330, s, shown);
    tag(c, 'one layer, from the side', RING.x, RING.y + 56, CHIP.pale, 0.7 * shown, 'center', fs);
    // the wafer
    const [wx, wy] = trackAt(at);
    c.save();
    c.translate(wx, wy);
    glow(c, 0, 0, 70, CHIP.pale, 0.3 * here);
    c.scale(1, 0.42);
    wafer(c, { r: 40, lit: 0.9, gleam: 0.3 + 0.2 * Math.sin(f.film), a: here });
    c.beginPath();
    c.arc(0, 0, 38, 0, TAU);
    c.fillStyle = rgba(FILM, 0.55 * clamp(s) * here);
    c.fill();
    hairline(c, here, 1.6, CHIP.hot);
    c.stroke();
    c.restore();
  });
}
