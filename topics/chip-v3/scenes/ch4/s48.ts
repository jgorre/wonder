/**
 * 4.8: the way to the wafer. The glow is the source now, small, in its chamber. Its light
 * goes into glass and does not come out. So: mirrors, in a vacuum. The beam leaves, bounces
 * from mirror to mirror up to the mask, comes off it carrying the pattern, and bounces down
 * to the coated wafer, where the pattern is drawn.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { during, hairline, plan, size, stage, waiting } from '../kit';
import { wafer } from '../symbols';
import { motif, plasma, plate } from './parts';
import { COAT } from './s42';
import { FOCUS } from './s45';

export const T48 = plan('4.8', { lead: 0.4, tail: 1.9 });
const S2 = T48.cues[1];

/** The beam's way: the source, two mirrors, the mask, two mirrors, the wafer. */
export const WAY: [number, number][] = [
  [190, 470],
  [440, 150],
  [610, 440],
  [800, 112],
  [985, 410],
  [1150, 160],
  [1290, 492],
];
const MASK = 3;
const MIRRORS = [1, 2, 4, 5];
const LEAVES = S2 + 1.1;
const LANDS = S2 + 5.3;
const GLASS = { x: 520, y: 470 };

const LENGTHS = WAY.slice(1).map(([x, y], i) => Math.hypot(x - WAY[i][0], y - WAY[i][1]));
const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
/** When the head of the beam reaches point `i`. */
export const reaches = (i: number) => LEAVES + ((LANDS - LEAVES) * LENGTHS.slice(0, i).reduce((a, b) => a + b, 0)) / TOTAL;

/**
 * While the shot waits, light keeps travelling the way: pulse after pulse leaves the source,
 * goes from mirror to mirror, off the mask and down on to the wafer. Each comes out of the
 * source's own glow and is gone into the wafer, so the next is simply the next. A mirror
 * glints as one passes it; the wafer brightens as one lands.
 */
const TRAVEL = { speed: 430, apart: TOTAL / 3, len: 130 };
const wait = waiting();
/** How far along the way each point is. */
const REACH = WAY.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
/** The point `d` along the way. */
function along(d: number): [number, number] {
  let i = 0;
  while (i < LENGTHS.length - 1 && d > REACH[i + 1]) i++;
  const p = clamp((d - REACH[i]) / LENGTHS[i]);
  return [lerp(WAY[i][0], WAY[i + 1][0], p), lerp(WAY[i][1], WAY[i + 1][1], p)];
}
/** Where the pulses on the way are, `w` seconds into the wait: how far along each has got. */
function travelling(w: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < 3; k++) {
    const d = w * TRAVEL.speed - k * TRAVEL.apart;
    if (d > 0) out.push(d % TOTAL);
  }
  return out;
}
/** How near a pulse is to the point `at` along the way: 1 on it, 0 well away. */
const passing = (at: number, pulses: number[], reach = 80) => pulses.reduce((most, d) => Math.max(most, Math.exp(-(((d - at) / reach) ** 2))), 0);
/** One pulse on the beam, its head `d` along the way: a length of brighter light with a tail. */
function pulseOn(c: Ctx, d: number) {
  const a = seg(d, 0, 110) * (1 - seg(d, TOTAL - 60, TOTAL));
  if (a <= 0.003) return;
  const N = 13;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  for (let j = 0; j < N; j++) {
    const d0 = Math.max(0, d - TRAVEL.len * (1 - j / N));
    const d1 = Math.max(0, d - TRAVEL.len * (1 - (j + 1) / N));
    if (d1 <= d0) continue;
    const fade = ((j + 1) / N) ** 2 * a;
    const [x0, y0] = along(d0);
    const [x1, y1] = along(d1);
    for (const [lw, col, al] of [[9, CHIP.pale, 0.3], [3, '#FFFFFF', 0.9]] as [number, string, number][]) {
      c.strokeStyle = rgba(col, al * fade);
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
  }
  c.restore();
  const [hx, hy] = along(d);
  glow(c, hx, hy, 40, CHIP.hot, 0.5 * a);
}

/** A curved mirror at point `i` of the way, turned to send the beam on. */
export function mirror(c: Ctx, i: number, lit: number, a = 1, size = 1) {
  if (a <= 0.003) return;
  const [x, y] = WAY[i];
  const back = [WAY[i - 1][0] - x, WAY[i - 1][1] - y];
  const on = [WAY[i + 1][0] - x, WAY[i + 1][1] - y];
  const lb = Math.hypot(back[0], back[1]);
  const lo = Math.hypot(on[0], on[1]);
  const nx = back[0] / lb + on[0] / lo;
  const ny = back[1] / lb + on[1] / lo;
  const L = 62 * size;
  const sag = 9 * size;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.rotate(Math.atan2(ny, nx));
  glow(c, 0, 0, 90, CHIP.pale, 0.5 * lit);
  c.beginPath();
  c.moveTo(sag, -L);
  c.quadraticCurveTo(-sag, 0, sag, L);
  c.lineTo(-20 * size, L);
  c.lineTo(-20 * size, -L);
  c.closePath();
  const body = c.createLinearGradient(-20 * size, 0, sag, 0);
  body.addColorStop(0, '#101044');
  body.addColorStop(1, '#3A3AA6');
  c.fillStyle = body;
  c.fill();
  hairline(c, 0.5, 1.1, CHIP.line);
  c.stroke();
  // its face
  hairline(c, 0.8 + 0.2 * lit, 2.4, CHIP.hot);
  c.beginPath();
  c.moveTo(sag, -L);
  c.quadraticCurveTo(-sag, 0, sag, L);
  c.stroke();
  c.restore();
}

/** The beam along its way, as far as its head has got (in points of the way). `carries` is where it starts to hold the pattern. */
export function beamAlong(c: Ctx, head: number, a = 1) {
  if (head <= 0 || a <= 0.003) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const trace = (from: number, to: number) => {
    c.beginPath();
    c.moveTo(...WAY[from]);
    for (let i = from + 1; i <= Math.min(to, Math.floor(head)); i++) c.lineTo(...WAY[i]);
    const whole = Math.floor(head);
    if (whole < to && whole >= from) {
      const p = head - whole;
      c.lineTo(lerp(WAY[whole][0], WAY[whole + 1][0], p), lerp(WAY[whole][1], WAY[whole + 1][1], p));
    }
  };
  for (const [w, col, al] of [[16, CHIP.violet, 0.2], [6, CHIP.pale, 0.45], [2, CHIP.hot, 1]] as [number, string, number][]) {
    c.strokeStyle = rgba(col, al * a);
    c.lineWidth = w;
    trace(0, Math.min(MASK, WAY.length - 1));
    c.stroke();
    if (head > MASK) {
      // past the mask the light is the pattern: drawn as a bundle, not one line
      if (w === 2) c.setLineDash([9, 5]);
      trace(MASK, WAY.length - 1);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
}

export function paint48(c: Ctx, f: Frame) {
  const { t } = f;
  const moved = seg(t, 0.15, 1.5, ease.io);
  const [sx, sy] = [lerp(FOCUS.x, WAY[0][0], moved), lerp(FOCUS.y, WAY[0][1], moved)];
  // glass swallows it
  const glass = during(t, 0.7, S2 + 0.5, 0.6, 0.6);
  const tried = seg(t, 1.3, 2.2, ease.out) * (1 - seg(t, S2 - 0.1, S2 + 0.5));
  // so: mirrors, in a vacuum
  const mirrors = seg(t, S2 + 0.2, S2 + 1.1, ease.out);
  const head = WAY.findIndex((_, i) => t < reaches(i));
  const at = head < 0 ? WAY.length - 1 : head <= 0 ? 0 : head - 1 + seg(t, reaches(head - 1), reaches(head));
  const landed = seg(t, LANDS, LANDS + 0.5, ease.out);
  const drawn = seg(t, LANDS + 0.1, LANDS + 1.9, ease.io);
  const fs = size(f, 14, 10.5);
  const pulses = travelling(wait(f));

  stage(c, f, { glow: lerp(0.9, 0.55, moved) }, () => {
    // the wafer, coated, waiting
    const [wx, wy] = WAY[WAY.length - 1];
    c.save();
    c.translate(wx, wy + 26);
    c.scale(1, 0.32);
    wafer(c, { r: 190, lit: 0.5, gleam: 0.3, a: mirrors });
    c.beginPath();
    c.arc(0, 0, 184, 0, TAU);
    c.fillStyle = rgba(COAT, 0.5 * mirrors);
    c.fill();
    // the pattern, drawn where the light lands
    if (drawn > 0) {
      c.save();
      c.beginPath();
      c.rect(-70, -70, 140 * drawn, 140);
      c.clip();
      motif(c, 120, 120, 7, CHIP.hot, 1);
      c.restore();
    }
    c.restore();
    tag(c, 'the wafer', wx, wy + 118, CHIP.pale, 0.75 * mirrors, 'center', fs);
    // the mask, face down
    const [mx, my] = WAY[MASK];
    c.save();
    c.translate(mx, my - 22);
    c.scale(0.72, 0.72 * 0.4);
    plate(c, { a: mirrors, lit: 0.5 + 0.5 * seg(t, reaches(MASK) - 0.1, reaches(MASK) + 0.3), gleam: 0.4 });
    c.restore();
    tag(c, 'the mask', mx, my - 76, CHIP.pale, 0.75 * mirrors, 'center', fs);
    for (const i of MIRRORS) mirror(c, i, during(t, reaches(i) - 0.05, reaches(i) + 0.9, 0.1, 0.7) * 0.6 + 0.4 * seg(t, reaches(i), reaches(i) + 0.2) + 0.55 * passing(REACH[i], pulses), mirrors);

    // the glass that would swallow it
    if (glass > 0) {
      c.save();
      c.globalAlpha = glass;
      c.translate(GLASS.x, GLASS.y);
      c.beginPath();
      c.moveTo(0, -92);
      c.quadraticCurveTo(64, 0, 0, 92);
      c.quadraticCurveTo(-64, 0, 0, -92);
      c.fillStyle = rgba(CHIP.pale, 0.12);
      c.fill();
      hairline(c, 0.75, 1.4, CHIP.pale);
      c.stroke();
      c.restore();
      tag(c, 'glass', GLASS.x, GLASS.y + 124, CHIP.pale, 0.75 * glass, 'center', fs);
      if (tried > 0) {
        // the beam goes in, and is gone before the far side
        const x1 = lerp(sx, GLASS.x + 26, clamp(seg(t, 1.3, 2.2) * 1.05));
        for (const [w, col, al] of [[16, CHIP.violet, 0.2], [6, CHIP.pale, 0.45], [2, CHIP.hot, 1]] as [number, string, number][]) {
          const g = c.createLinearGradient(GLASS.x - 34, 0, GLASS.x + 26, 0);
          g.addColorStop(0, rgba(col, al * tried));
          g.addColorStop(1, rgba(col, 0));
          c.strokeStyle = g;
          c.lineWidth = w;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(x1, sy);
          c.stroke();
        }
        glow(c, GLASS.x - 10, GLASS.y, 70, CHIP.violet, 0.4 * tried * seg(t, 1.9, 2.3));
      }
    }
    // the beam
    beamAlong(c, at);
    for (const d of pulses) pulseOn(c, d);
    if (landed > 0) {
      // (the wafer takes each pulse as it lands)
      const takes = passing(TOTAL, pulses, 110);
      glow(c, wx, wy + 26, 150, CHIP.violet, (0.45 + 0.2 * takes) * landed);
      glow(c, wx, wy + 26, 46, CHIP.hot, (0.7 * (1 - 0.5 * drawn) + 0.35 * takes) * landed);
    }
    const off = Math.max(during(t, reaches(MASK) - 0.05, reaches(MASK) + 0.8, 0.1, 0.6), 0.6 * passing(REACH[MASK], pulses));
    if (off > 0) glow(c, mx, my, 120, CHIP.hot, 0.5 * off);
    // the source, in its chamber
    c.strokeStyle = rgba(CHIP.line, 0.5 * moved);
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(sx, sy, 74, 0.5, TAU - 0.5);
    c.stroke();
    plasma(c, sx, sy, lerp(0.78, 0.3, moved), f.film);
  });
}
