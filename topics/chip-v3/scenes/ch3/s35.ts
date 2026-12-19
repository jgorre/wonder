/**
 * 3.5: the size of the problem. TSMC has the blueprint and the wafer: both go into the
 * factory. Then the blueprint alone, its billions of transistors. A single hair comes down
 * the frame; the camera goes in until its width fills the picture, and a row of transistors
 * is laid across it from edge to edge, counted as it goes: 1,700.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, rr, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { figures, hairline, plan, serif, size, stage, stroke, waiting } from '../kit';
import { FAB, fab, sheet, SHEET, wafer } from '../symbols';
import { WAFER_AT } from './s34';

export const T35 = plan('3.5', { lead: 0.4, tail: 1.9 });
const [, S2, S3] = T35.cues;

/** What TSMC has, held up over its factory. */
const HELD = { y: 196, dx: 235, sheet: 0.37, wafer: 88 };
const WORKS = { x: CX, y: 474 };
/** The hair's width, once the camera is in: a bar from edge to edge. */
const HAIR = { x0: 100, x1: 1500, y: 326, h: 104, thin: 3 };
const COUNT = 1700;
const STRAND: [number, number] = [S2 + 3.0, S2 + 3.9];
const ZOOM: [number, number] = [S2 + 4.1, S2 + 5.9];
const FILL: [number, number] = [S2 + 6.2, S2 + 9.6];
/** The glass the row is seen through, and how much it enlarges. */
const LENS = { r: 94, by: 13 };
/**
 * While the shot waits, light goes on running along the row, from one edge of the hair to the
 * other, as it did when the row was laid; under the glass the transistors brighten as it goes
 * by. It rises from nothing at one edge and sinks to nothing at the other, so one crossing
 * follows another with no start to see.
 */
const RUN = { from: 0.2, takes: 6.4, half: 120 };
const wait = waiting();

const TWINKLES = (() => {
  const rand = prng(35);
  return Array.from({ length: 320 }, () => [rand() - 0.5, rand() - 0.5, rand() * TAU, 2 + rand() * 3]);
})();

export function paint35(c: Ctx, f: Frame) {
  const { t } = f;
  // 1: the blueprint and the wafer, into the factory
  const hold = seg(t, 0.3, 1.7, ease.io);
  const works = seg(t, 0.3, 1.3, ease.out) * (1 - seg(t, S2 - 0.3, S2 + 0.6, ease.io));
  const inside = seg(t, 3.5, 5.2, ease.io);
  // 2: the blueprint, alone
  const alone = seg(t, S2 + 0.1, S2 + 1.4, ease.io);
  const sheetOut = seg(t, S2 + 2.7, S2 + 3.5, ease.io);
  // 3: the hair
  const strand = seg(t, STRAND[0], STRAND[1], ease.io);
  const zoom = seg(t, ZOOM[0], ZOOM[1], ease.io);
  const bar = seg(t, ZOOM[1] - 0.5, ZOOM[1] + 0.3, ease.out);
  const fill = seg(t, FILL[0], FILL[1], ease.io);
  const home = seg(t, S3 + 0.2, S3 + 1.5, ease.io);
  const w = wait(f);
  /** How far along the row the light is (0 to 1), and how bright. */
  const run = w > RUN.from ? ((w - RUN.from) / RUN.takes) % 1 : 0;
  const shine = Math.sin(Math.PI * run) ** 0.8;

  stage(c, f, { glow: 0.6 }, () => {
    // ---- the factory, and what it has
    if (works > 0) {
      c.save();
      c.translate(WORKS.x, WORKS.y);
      fab(c, 1, 0.2 + 0.8 * seg(inside, 0.55, 1), works);
      c.restore();
      serif(c, 'TSMC', WORKS.x, WORKS.y + 62, size(f, 40, 15), CHIP.ink, works);
      const landed = seg(inside, 0.6, 1) * (1 - seg(t, 5.2, 6.2));
      if (landed > 0) glow(c, WORKS.x, WORKS.y - FAB.h * 0.6, 260, CHIP.pale, 0.25 * landed * works);
    }
    if (inside < 1) {
      const a = 1 - seg(inside, 0.7, 1);
      const sink = (x: number, y: number): [number, number] => [lerp(x, WORKS.x + Math.sign(x - CX) * 60, inside), lerp(y, WORKS.y - FAB.h * 0.55, inside)];
      // the wafer, as 3.4 left it
      const [wx, wy] = sink(lerp(WAFER_AT.x, CX + HELD.dx, hold), lerp(WAFER_AT.y, HELD.y, hold));
      c.save();
      c.translate(wx, wy);
      wafer(c, { r: lerp(WAFER_AT.r, HELD.wafer, hold) * lerp(1, 0.32, inside), lit: 0.9, gleam: 0.3, dies: 1, a });
      c.restore();
      // the blueprint, handed over in 2.6
      const come = seg(t, 0.5, 1.9, ease.out);
      const [sx, sy] = sink(lerp(-240, CX - HELD.dx, come), HELD.y);
      const ss = HELD.sheet * lerp(1, 0.32, inside);
      c.save();
      c.globalAlpha = a * seg(come, 0, 0.2);
      c.translate(sx, sy);
      c.scale(ss, ss);
      sheet(c, f.k, { drawn: 1, lit: 0.9, px: ss });
      c.restore();
    }
    // ---- the blueprint alone: billions of transistors
    if (alone > 0 && sheetOut < 1) {
      const ss = lerp(0.1, 0.86, alone) * (1 + 0.1 * sheetOut);
      const a = seg(alone, 0, 0.3) * (1 - sheetOut);
      c.save();
      c.translate(CX, lerp(WORKS.y - FAB.h * 0.55, 318, alone));
      c.scale(ss, ss);
      c.globalAlpha = a;
      sheet(c, f.k, { drawn: 1, lit: 1.1, px: ss });
      const many = seg(t, S2 + 0.9, S2 + 1.9) * a;
      c.fillStyle = CHIP.hot;
      for (const [x, y, phase, speed] of TWINKLES) {
        const on = Math.max(0, Math.sin(f.film * speed + phase)) ** 5 * many;
        if (on < 0.02) continue;
        c.globalAlpha = on;
        const r = 1.7 / ss;
        c.fillRect(x * (SHEET.w - 40) - r, y * (SHEET.h - 40) - r, r * 2, r * 2);
      }
      c.restore();
    }
    // ---- the hair
    if (strand > 0) {
      const by = (HAIR.x1 - HAIR.x0) / HAIR.thin;
      const scale = by ** zoom;
      const w = HAIR.thin * scale;
      const sway = (y: number) => 30 * scale * (Math.cos((y - HAIR.y) / scale / 150) - 1);
      const top = -30;
      const bottom = lerp(top, 940, strand);
      // (close up it is only a presence behind the bar: brightest across the middle, gone above and below)
      const near = seg(zoom, 0.45, 1);
      const body = c.createLinearGradient(CX - w / 2, 0, CX + w / 2, 0);
      body.addColorStop(0, rgba('#23236E', 0.95 * (1 - near)));
      body.addColorStop(0.5, rgba(zoom > 0.2 ? '#3F3EA8' : CHIP.pale, 0.95 * (1 - near)));
      body.addColorStop(1, rgba('#23236E', 0.95 * (1 - near)));
      const behind = c.createLinearGradient(0, HAIR.y - 330, 0, HAIR.y + 330);
      behind.addColorStop(0, rgba('#34339A', 0));
      behind.addColorStop(0.5, rgba('#34339A', 0.42 * near));
      behind.addColorStop(1, rgba('#34339A', 0));
      for (const paint of [body, behind]) {
        c.beginPath();
        for (let y = top; y <= bottom; y += 20) c.lineTo(CX + sway(y) - w / 2, y);
        for (let y = bottom; y >= top; y -= 20) c.lineTo(CX + sway(y) + w / 2, y);
        c.closePath();
        c.fillStyle = paint;
        c.fill();
      }
      // its two edges
      const edge = c.createLinearGradient(0, HAIR.y - 330, 0, HAIR.y + 330);
      edge.addColorStop(0, rgba(CHIP.pale, 0.85 * (1 - near)));
      edge.addColorStop(0.5, rgba(CHIP.pale, 0.85));
      edge.addColorStop(1, rgba(CHIP.pale, 0.85 * (1 - near)));
      c.strokeStyle = edge;
      c.lineWidth = 1.3;
      for (const side of [-1, 1]) {
        c.beginPath();
        for (let y = top; y <= bottom; y += 20) c.lineTo(CX + sway(y) + (side * w) / 2, y);
        c.stroke();
      }
      if (zoom < 1) glow(c, CX + sway(bottom), bottom, 26, CHIP.pale, 0.5 * (1 - strand));
    }
    // ---- its width, and the row laid across it
    if (bar > 0) {
      const { x0, x1, y, h } = HAIR;
      const wide = x1 - x0;
      haze(c, CX, y, wide * 0.55, h * 1.6, CHIP.violet, 0.16 * bar);
      rr(c, x0, y - h / 2, wide, h, 6);
      c.fillStyle = rgba('#0D0D3C', 0.7 * bar);
      c.fill();
      hairline(c, 0.7 * bar, 1.2, CHIP.pale);
      c.stroke();
      // how wide: the hair, edge to edge
      const dimY = y + h / 2 + 64;
      hairline(c, 0.6 * bar, 1.2, CHIP.line);
      stroke(c, x0, dimY, CX - 150, dimY);
      stroke(c, CX + 150, dimY, x1, dimY);
      stroke(c, x0, dimY - 8, x0, dimY + 8);
      stroke(c, x1, dimY - 8, x1, dimY + 8);
      tag(c, 'the width of one human hair', CX, dimY + 5, CHIP.pale, 0.9 * bar, 'center', size(f, 14, 10.5));
      // the row: too fine to see from here, so it reads as light filling the bar
      const front = lerp(x0, x1, fill);
      if (fill > 0) {
        c.save();
        c.beginPath();
        c.rect(x0, y - h / 2, front - x0, h);
        c.clip();
        const laid = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
        laid.addColorStop(0, rgba(CHIP.pale, 0.2));
        laid.addColorStop(0.5, rgba(CHIP.pale, 0.62));
        laid.addColorStop(1, rgba(CHIP.pale, 0.2));
        c.fillStyle = laid;
        rr(c, x0 + 4, y - h / 2 + 16, wide - 8, h - 32, 2);
        c.fill();
        if (shine > 0.003) {
          // (while the shot waits) the light that runs along it
          const lit = lerp(x0, x1, run);
          const band = c.createLinearGradient(lit - RUN.half, 0, lit + RUN.half, 0);
          band.addColorStop(0, rgba(CHIP.hot, 0));
          band.addColorStop(0.5, rgba(CHIP.hot, 0.48 * shine));
          band.addColorStop(1, rgba(CHIP.hot, 0));
          c.fillStyle = band;
          c.fill();
        }
        c.restore();
      }
      // the glass: the same row, enlarged until one transistor can be told from the next
      const seen = seg(t, FILL[0] - 0.5, FILL[0] + 0.1, ease.out);
      if (seen > 0) {
        const lx = lerp(lerp(x0, x1, fill), CX, home);
        const pitch = (wide / COUNT) * LENS.by;
        const laidTo = fill * COUNT;
        c.save();
        c.globalAlpha = seen;
        glow(c, lx, y, LENS.r * 1.9, CHIP.violet, 0.4);
        c.beginPath();
        c.arc(lx, y, LENS.r, 0, TAU);
        c.fillStyle = '#080826';
        c.fill();
        c.save();
        c.clip();
        const mid = ((lx - x0) / wide) * COUNT;
        const reach = Math.ceil(LENS.r / pitch) + 1;
        for (let k = Math.floor(mid - reach); k <= Math.ceil(mid + reach); k++) {
          if (k < 0 || k >= COUNT) continue;
          const x = lx + (k + 0.5 - mid) * pitch;
          const on = clamp(laidTo - k);
          // (once the row is laid, one of them is picked out: something that small)
          const picked = home * (k === Math.floor(COUNT / 2) ? 1 : 0);
          // (and, while the shot waits, the light running along the row goes by under the glass)
          const passing = shine * Math.exp(-(((x0 + ((k + 0.5) / COUNT) * wide - lerp(x0, x1, run)) / RUN.half) ** 2));
          c.fillStyle = rgba(CHIP.line, 0.22);
          c.fillRect(x - 2.2, y - 40, 4.4, 80);
          if (on > 0) {
            c.fillStyle = rgba(picked > 0 ? CHIP.hot : CHIP.pale, on * (lerp(0.92, 0.5, home * (1 - picked)) + 0.3 * passing * home * (1 - picked)));
            c.fillRect(x - 2.2, y - 40 * on, 4.4, 80 * on);
            if (picked > 0) glow(c, x, y, 34 + 8 * Math.sin(f.film * 3), CHIP.hot, 0.7 * picked);
          }
        }
        c.restore();
        hairline(c, 0.9, 2, CHIP.pale);
        c.beginPath();
        c.arc(lx, y, LENS.r, 0, TAU);
        c.stroke();
        c.restore();
      }
      // the count
      const counted = seg(t, FILL[0] - 0.4, FILL[0] + 0.2, ease.out);
      if (counted > 0) {
        const fs = size(f, 88, 28);
        const n = Math.round(fill * COUNT);
        figures(c, n.toLocaleString('en-US'), CX, 168, fs, CHIP.ink, counted, 'center', 480);
        const done = seg(t, FILL[1], FILL[1] + 0.5);
        serif(c, 'about', CX - fs * 1.55, 168, fs * 0.42, CHIP.pale, 0.9 * done, 'right');
        tag(c, 'transistors, side by side', CX, 204, CHIP.pale, 0.85 * counted, 'center', size(f, 14, 10.5));
      }
    }
  });
}
