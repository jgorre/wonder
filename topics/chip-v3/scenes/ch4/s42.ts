/**
 * 4.2: coat, expose, rinse. The wafer lies under the mask and gets its coating. Light comes
 * down through the mask, carries the pattern, is narrowed, and lands on the coating. Then
 * close in on where it landed: the lit lines change, a rinse carries them off, and the
 * pattern is left standing in the coating: a stencil.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, rr, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, hairline, handover, plan, pulse, stage, waiting } from '../kit';
import { wafer } from '../symbols';
import { motif, plate, PLATE, TRACKS } from './parts';

export const T42 = plan('4.2', { lead: 0.4, tail: 1.7 });
const [, S2, S3] = T42.cues;

/** The set-up, seen from a little above: mask, lens, wafer, down one line. */
const TILT = 0.34;
const MASK_Y = 96;
const LENS = { y: 286, rx: 132, ry: 26 };
const DISC = { y: 486, r: 262 };
const SPOT = { w: 78 };
/** The coating's colour, and what light turns it. */
export const COAT = '#7A54E8';
const CHANGED = '#DDF3FF';
/** The close view of where the light landed. */
export const PATCH = { x: CX, y: 318, w: 760, h: 400 };
/**
 * While the shot waits, the sheen that crossed the finished stencil goes on crossing it, one
 * slow crossing after another. It comes from nothing at one edge and goes to nothing at the
 * other, so there is no moment at which it starts again.
 */
export const SHEEN = 4.2;
const wait = waiting();
/** How far across the sheen was when the viewer moved on: 4.3 cuts in on this stencil, and lets it finish. */
export const sheen42 = handover<number>();
/** The sheen on the stencil, `u` of the way across (drawn in the close view's own space, about its middle). */
export function sheen(c: Ctx, u: number, a = 1) {
  if (u <= 0 || u >= 1) return;
  streak(c, lerp(-0.6, 0.6, u) * PATCH.w, 0, 60, PATCH.h * 0.6, CHIP.pale, 0.42 * a * Math.sin(Math.PI * u) ** 2, 0.3);
}

/** The close view: the coating, the lines the light drew, the rinse, the stencil. */
export function patch(c: Ctx, f: Frame, o: { lit: number; changed: number; rinse: number; a: number }) {
  if (o.a <= 0.003) return;
  const { w, h } = PATCH;
  c.save();
  c.globalAlpha *= o.a;
  haze(c, 0, 0, w * 0.7, h * 0.8, CHIP.violet, 0.18);
  // the wafer under it all
  rr(c, -w / 2, -h / 2, w, h, 10);
  c.fillStyle = '#0B0B34';
  c.fill();
  c.save();
  c.clip();
  // the coating
  const coat = c.createLinearGradient(0, -h / 2, 0, h / 2);
  coat.addColorStop(0, rgba(COAT, 0.62));
  coat.addColorStop(1, rgba('#5536B8', 0.62));
  c.fillStyle = coat;
  c.fillRect(-w / 2, -h / 2, w, h);
  const mw = w * 0.82;
  const mh = h * 0.84;
  const lw = 17;
  // where the rinse has been, the lit lines are gone: the wafer shows through
  const front = lerp(-w / 2 - 80, w / 2 + 80, o.rinse);
  if (o.rinse > 0) {
    c.save();
    c.beginPath();
    c.rect(-w / 2, -h / 2, front + w / 2, h);
    c.clip();
    motif(c, mw, mh, lw, '#07072A', 1);
    motif(c, mw, mh, lw + 2.5, CHIP.pale, 0.16);
    motif(c, mw, mh, lw, '#07072A', 1);
    c.restore();
  }
  // the lines the light drew, not yet rinsed
  if (o.lit > 0 || o.changed > 0) {
    c.save();
    c.beginPath();
    c.rect(front, -h / 2, w, h);
    c.clip();
    motif(c, mw, mh, lw, CHANGED, clamp(0.25 * o.lit + 0.9 * o.changed));
    if (o.lit > 0) {
      c.globalCompositeOperation = 'lighter';
      motif(c, mw, mh, lw + 10, CHIP.violet, 0.4 * o.lit);
      motif(c, mw, mh, lw, CHIP.hot, 0.9 * o.lit);
    }
    c.restore();
  }
  // the rinse itself: a sheet of water crossing
  if (o.rinse > 0 && o.rinse < 1) {
    const a = Math.sin(Math.PI * o.rinse) ** 0.5;
    streak(c, front, 0, 60, h * 0.75, CHIP.pale, 0.35 * a);
    streak(c, front + 8, 0, 7, h * 0.7, CHIP.hot, 0.8 * a);
    for (let i = 0; i < 16; i++) {
      const y = ((i * 0.618 + 0.13) % 1) * h - h / 2;
      const lag = 30 + 70 * ((i * 0.37) % 1);
      c.fillStyle = rgba(CHIP.hot, 0.55 * a);
      c.beginPath();
      c.arc(front - lag, y + 6 * Math.sin(f.film * 5 + i), 2.2 + ((i * 7) % 3), 0, TAU);
      c.fill();
    }
  }
  c.restore();
  hairline(c, 0.75, 1.4, CHIP.pale);
  rr(c, -w / 2, -h / 2, w, h, 10);
  c.stroke();
  c.restore();
}

export function paint42(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.0, ease.out);
  const coated = seg(t, 1.1, 3.4, ease.io);
  // the light comes down: to the mask, through it, through the lens, onto the coating
  const beam = seg(t, S2 + 0.2, S2 + 2.6);
  const landed = seg(t, S2 + 2.5, S2 + 3.2, ease.out);
  const close = seg(t, S3 - 0.5, S3 + 0.9, ease.io);
  const lightOff = seg(t, S3 + 1.5, S3 + 2.5, ease.io);
  const changed = seg(t, S3 + 0.4, S3 + 2.0, ease.io);
  const rinse = seg(t, S3 + 3.1, S3 + 5.0, ease.io);
  const left = pulse(t, S3 + 5.3, S3 + 7.2);

  stage(c, f, { glow: 0.6 + 0.2 * landed * (1 - lightOff) }, () => {
    if (close < 1) {
      const z = lerp(1, 3.4, close);
      c.save();
      c.translate(CX, DISC.y);
      c.scale(z, z);
      c.translate(-CX, -DISC.y + (close * (PATCH.y - DISC.y)) / z);
      c.globalAlpha = here * (1 - seg(close, 0.35, 1));
      // the wafer, and its coating spreading from the middle
      c.save();
      c.translate(CX, DISC.y);
      c.scale(1, TILT);
      wafer(c, { r: DISC.r, lit: 0.6, gleam: 0.3, dies: 0.5 * (1 - coated) });
      if (coated > 0) {
        c.beginPath();
        c.arc(0, 0, (DISC.r - 5) * ease.out(clamp(coated * 1.15)), 0, TAU);
        c.fillStyle = rgba(COAT, 0.5);
        c.fill();
        const edge = during(coated, 0, 1, 0.1, 0.25);
        if (edge > 0) {
          hairline(c, 0.8 * edge, 2.5 / TILT, CHIP.hot);
          c.stroke();
        }
      }
      c.restore();
      // the mask, over it
      const up = seg(t, 2.6, 3.8, ease.out);
      c.save();
      c.translate(CX, MASK_Y);
      c.scale(0.84, 0.84 * TILT * 1.5);
      plate(c, { a: up, lit: 0.6 + 0.4 * seg(beam, 0.2, 0.35), gleam: 0.35 });
      c.restore();
      // the lens that narrows it
      const glass = seg(t, 3.2, 4.2, ease.out);
      if (glass > 0) {
        c.save();
        c.globalAlpha *= glass;
        c.beginPath();
        c.ellipse(CX, LENS.y, LENS.rx, LENS.ry, 0, 0, TAU);
        c.fillStyle = rgba(CHIP.pale, 0.1 + 0.12 * seg(beam, 0.5, 0.65));
        c.fill();
        hairline(c, 0.7, 1.3, CHIP.pale);
        c.stroke();
        c.restore();
      }
      // the light
      if (beam > 0) {
        const mw = PLATE.w * 0.84 * 0.82;
        const off = 1 - lightOff;
        const span = (y0: number, half0: number, y1: number, half1: number, from: number, to: number, a: number) => {
          const p = seg(beam, from, to);
          if (p <= 0) return;
          const y = lerp(y0, y1, p);
          const half = lerp(half0, half1, p);
          const fill = c.createLinearGradient(0, y0, 0, y1);
          fill.addColorStop(0, rgba(CHIP.pale, a * off));
          fill.addColorStop(1, rgba(CHIP.pale, a * 1.6 * off));
          c.fillStyle = fill;
          c.beginPath();
          c.moveTo(CX - half0, y0);
          c.lineTo(CX + half0, y0);
          c.lineTo(CX + half, y);
          c.lineTo(CX - half, y);
          c.closePath();
          c.fill();
        };
        span(-30, mw * 0.5, MASK_Y, mw * 0.5, 0, 0.22, 0.2);
        span(MASK_Y, mw * 0.5, LENS.y, LENS.rx * 0.82, 0.3, 0.58, 0.07);
        span(LENS.y, LENS.rx * 0.82, DISC.y, SPOT.w / 2, 0.66, 1, 0.07);
        // below the mask the light is the pattern: one ray for each of its lines
        c.lineCap = 'butt';
        for (const x of TRACKS) {
          const a = lerp(-1, 1, (x + 0.42) / 0.84);
          const p1 = seg(beam, 0.3, 0.58);
          const p2 = seg(beam, 0.66, 1);
          if (p1 <= 0) continue;
          hairline(c, 0.75 * off, 2.2, CHIP.hot);
          c.beginPath();
          c.moveTo(CX + x * mw, MASK_Y);
          c.lineTo(CX + lerp(x * mw, a * LENS.rx * 0.7, p1), lerp(MASK_Y, LENS.y, p1));
          if (p2 > 0) c.lineTo(CX + lerp(a * LENS.rx * 0.7, (a * SPOT.w) / 2.4, p2), lerp(LENS.y, DISC.y, p2));
          c.stroke();
        }
        if (landed > 0) {
          glow(c, CX, DISC.y, 150, CHIP.violet, 0.5 * landed * off);
          glow(c, CX, DISC.y, 50, CHIP.hot, 0.9 * landed * off);
        }
      }
      c.restore();
    }
    // close on where it landed
    if (close > 0) {
      c.save();
      c.translate(PATCH.x, PATCH.y);
      const s = lerp(0.3, 1, close);
      c.scale(s, s);
      patch(c, f, { lit: 1 - lightOff, changed, rinse, a: seg(close, 0.25, 0.9) });
      c.restore();
      if (left > 0.003) streak(c, PATCH.x + lerp(-0.6, 0.6, seg(t, S3 + 5.3, S3 + 7.2)) * PATCH.w, PATCH.y, 60, PATCH.h * 0.6, CHIP.pale, 0.3 * left, 0.3);
      // and, while the shot waits, again and again
      const w = wait(f);
      const again = w > 0.2 ? ((w - 0.2) / SHEEN) % 1 : 0;
      sheen42.leave(f, again);
      c.save();
      c.translate(PATCH.x, PATCH.y);
      sheen(c, again);
      c.restore();
    }
  });
}
