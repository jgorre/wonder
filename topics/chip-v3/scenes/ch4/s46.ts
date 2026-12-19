/**
 * 4.6 and 4.7: droplet, pancake, plasma. The stream at full speed; then slow motion, close on
 * one drop. A first pulse of laser light flattens it. A second, far stronger, turns it to
 * plasma: the flash. Then the film runs at speed again and the flashes come one after
 * another (never more than three a second). In 4.7 they run together into a steady glow.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, streak, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, figures, hairline, plan, size, stage, stroke, WARM } from '../kit';
import { nozzle, plasma, tinDrop } from './parts';
import { FOCUS, NOZ, STREAM } from './s45';

export const T46 = plan('4.6', { lead: 0.4, tail: 1.7 });
export const T47 = plan('4.7', { lead: 0.5, tail: 2.3 });
const [, S2, S3, S4] = T46.cues;

/** The laser comes in from the upper right. */
const BEAM = (27 * Math.PI) / 180;
const BX = Math.cos(BEAM);
const BY = -Math.sin(BEAM);
/** Slow motion: from when, how slow, and when the film runs at speed again. */
const SLOW: [number, number] = [3.3, 5.3];
const CRAWL = 0.05;
const FAST: [number, number] = [S4 + 1.2, S4 + 2.4];
const CLOSE = 3;
/** The two pulses: when each arrives. */
const PRE = S2 + 1.25;
const MAIN = S3 + 1.65;

/** How fast the film runs at shot-time t (1 is life speed), and how much stream-time has passed by then. */
const rate = (t: number) => lerp(lerp(1, CRAWL, seg(t, SLOW[0], SLOW[1], ease.io)), 1, seg(t, FAST[0], FAST[1], ease.io));
const STEP = 0.02;
const CLOCK: number[] = (() => {
  const out = [0];
  for (let t = 0; t < T46.seconds + 1; t += STEP) out.push(out[out.length - 1] + rate(t + STEP / 2) * STEP);
  return out;
})();
const clockAt = (t: number) => {
  const i = clamp(t / STEP, 0, CLOCK.length - 1.001);
  return lerp(CLOCK[Math.floor(i)], CLOCK[Math.floor(i) + 1], i % 1);
};
/** Drop `i` (0 is the one we watch; higher numbers follow it) is this far along at shot-time t. */
const dropX = (i: number, t: number) => FOCUS.x + STREAM.speed * (clockAt(t) - clockAt(MAIN) - i * STREAM.every);
/** When drop `i` reaches the focus. */
const HITS: number[] = (() => {
  const out: number[] = [];
  for (let i = 0; i < 12; i++) {
    let t = MAIN;
    while (t < T46.seconds + 2 && dropX(i, t) < FOCUS.x) t += STEP;
    out.push(i === 0 ? MAIN : t);
  }
  return out;
})();

/** One pulse of the laser, on its way in to (x, y): `p` 0 far off, 1 arrived. */
function laser(c: Ctx, x: number, y: number, p: number, strong: number) {
  if (p <= 0 || p >= 1.25) return;
  const far = 900 * (1 - Math.min(1, p));
  const len = lerp(120, 260, strong);
  const a = p < 1 ? 1 : 1 - (p - 1) / 0.25;
  const hx = x + BX * far;
  const hy = y + BY * far;
  c.save();
  c.lineCap = 'round';
  for (const [w, col, al] of [[lerp(10, 26, strong), CHIP.violet, 0.3], [lerp(4, 11, strong), CHIP.pale, 0.7], [lerp(1.6, 4.5, strong), CHIP.hot, 1]] as [number, string, number][]) {
    c.strokeStyle = rgba(col, al * a);
    c.lineWidth = w;
    stroke(c, hx, hy, hx + BX * len, hy + BY * len);
  }
  c.restore();
}

/** The chamber at one moment: the stream, the drop at the focus, the fire. */
function chamber(c: Ctx, f: Frame, o: { xs: number[]; flat: (x: number) => number; power: number; line?: number; dropA?: number }) {
  // the stream so fast it is a line
  if (o.line) {
    hairline(c, 0.8 * o.line, 2.4, WARM.gold);
    stroke(c, NOZ.x, NOZ.y, FOCUS.x, FOCUS.y);
    glow(c, (NOZ.x + FOCUS.x) / 2, NOZ.y, 300, WARM.amber, 0.1 * o.line);
  }
  c.save();
  c.translate(NOZ.x, NOZ.y);
  nozzle(c);
  c.restore();
  for (const x of o.xs) tinDrop(c, x, NOZ.y, STREAM.r, o.flat(x), 0, clamp((x - NOZ.x) / 30) * (o.dropA ?? 1));
  plasma(c, FOCUS.x, FOCUS.y, o.power, f.film);
}

/** The fire's strength a time `since` after a drop is hit, when they come one after another. */
const burst = (since: number) => (since < 0 ? 0 : since < 0.07 ? since / 0.07 : Math.exp(-(since - 0.07) * 6.5));

export function paint46(c: Ctx, f: Frame) {
  const { t } = f;
  const close = seg(t, SLOW[0], SLOW[1], ease.io) * (1 - seg(t, FAST[0] - 0.2, FAST[1] + 0.3, ease.io));
  const z = lerp(1, CLOSE, close);
  // the first pulse flattens it; the second is the end of it
  const flat0 = seg(t, PRE, PRE + 0.7, ease.out) * (1 + 0.12 * Math.exp(-(t - PRE) * 3) * Math.sin((t - PRE) * 16));
  const fire = t < MAIN ? 0 : seg(t, MAIN, MAIN + 0.14, ease.out) * lerp(1, 0.5, seg(t, MAIN + 0.3, MAIN + 2.6, ease.io));
  // afterwards, at speed: one after another
  let power = fire * (1 - seg(t, FAST[0], FAST[0] + 0.8));
  for (let i = 1; i < HITS.length; i++) power = Math.max(power, burst(t - HITS[i]));
  const xs: number[] = [];
  for (let i = -6; i < HITS.length; i++) {
    const x = dropX(i, t);
    if (x < NOZ.x || x > 1800) continue;
    if (i >= 0 && t >= HITS[i]) continue;
    xs.push(x);
  }
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.5 + 0.45 * clamp(power) }, () => {
    c.save();
    c.translate(FOCUS.x, FOCUS.y);
    c.scale(z, z);
    c.translate(-FOCUS.x, -FOCUS.y);
    chamber(c, f, {
      xs,
      // (at speed each drop is flattened just before it arrives)
      flat: (x) => (t < FAST[0] ? (Math.abs(x - dropX(0, t)) < 1 ? flat0 : 0) : seg(x, FOCUS.x - 110, FOCUS.x - 30)),
      power,
    });
    // the two pulses we watch
    const hero = dropX(0, PRE);
    laser(c, hero, FOCUS.y, seg(t, PRE - 0.55, PRE) + (t > PRE ? (t - PRE) / 1 : 0), 0);
    laser(c, FOCUS.x, FOCUS.y, seg(t, MAIN - 0.6, MAIN) + (t > MAIN ? (t - MAIN) / 1 : 0), 1);
    const struck = during(t, PRE - 0.02, PRE + 0.5, 0.06, 0.4);
    if (struck > 0) glow(c, hero + 4, FOCUS.y, 50, CHIP.hot, 0.7 * struck);
    // at speed, the pulses are only a flicker along the beam
    if (t > FAST[0]) {
      for (let i = 1; i < HITS.length; i++) {
        const a = during(t, HITS[i] - 0.16, HITS[i] + 0.1, 0.1, 0.1);
        if (a > 0) streak(c, FOCUS.x + BX * 260, FOCUS.y + BY * 260, 250, 3, CHIP.pale, 0.55 * a, -BEAM);
      }
    }
    c.restore();

    // how fast the drops fly
    const speed = during(t, 2.0, 4.6, 0.5, 0.6);
    if (speed > 0) {
      const y = NOZ.y - 62;
      figures(c, '250 km/h', 560, y, size(f, 30, 14), CHIP.ink, speed, 'center', 500);
      hairline(c, 0.7 * speed, 1.4, CHIP.pale);
      stroke(c, 470, y + 22, 650, y + 22);
      stroke(c, 650, y + 22, 640, y + 16);
      stroke(c, 650, y + 22, 640, y + 28);
    }
    tag(c, 'slow motion', CX, 64, CHIP.pale, 0.75 * close, 'center', fs);
    // the light we came for, leaving the fire in rings
    const euv = seg(t, S4 + 0.2, S4 + 1.0) * (1 - seg(t, FAST[0] + 0.2, FAST[0] + 1.0));
    if (euv > 0) {
      for (let k = 0; k < 3; k++) {
        const age = (f.film * 0.5 + k / 3) % 1;
        c.strokeStyle = rgba(CHIP.pale, 0.55 * euv * (1 - age));
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(FOCUS.x, FOCUS.y, 120 + 330 * age, 0, TAU);
        c.stroke();
      }
      tag(c, 'extreme ultraviolet light', FOCUS.x, FOCUS.y + 250, CHIP.hot, 0.9 * euv, 'center', fs);
    }
  });
}

export function paint47(c: Ctx, f: Frame) {
  const { t } = f;
  // the flashes keep their beat, and count for less and less, until the light is steady
  const steady = seg(t, 0.4, 2.5, ease.io);
  const beat = burst(((t % STREAM.every) + STREAM.every) % STREAM.every);
  const power = lerp(beat, 0.78 + 0.03 * Math.sin(f.film * 3.1), steady);
  const clock = t + 40;
  const xs: number[] = [];
  for (let x = FOCUS.x - ((clock % STREAM.every) * STREAM.speed); x > NOZ.x; x -= STREAM.every * STREAM.speed) xs.push(x);

  stage(c, f, { glow: 0.55 + 0.4 * power }, () => {
    chamber(c, f, { xs, flat: (x) => seg(x, FOCUS.x - 110, FOCUS.x - 30), power, line: steady, dropA: 1 - steady });
    const shown = seg(t, 1.2, 2.0, ease.out);
    figures(c, '50,000', CX, 128, size(f, 84, 28), CHIP.ink, shown, 'center', 500);
    tag(c, 'times every second', CX, 164, CHIP.pale, 0.85 * shown, 'center', size(f, 14, 10.5));
  });
}
