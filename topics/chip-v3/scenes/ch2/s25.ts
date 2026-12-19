/**
 * 2.5: each clerk is made of transistors. One clerk, close up, is a small cluster of switches;
 * wired in the right pattern it adds, and adding again and again is multiplying. Then the
 * camera pulls back: the clusters tile into a vast, fine pattern, and the pattern is the
 * drawing on the blueprint sheet.
 *
 * The sums are plain arithmetic (2 + 3 = 5; 3 + 3 + 3 + 3 = 12; 4 × 3 = 12).
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, rr, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { handover, hairline, plan, serif, size, stage, waiting } from '../kit';
import { sheet, SHEET } from '../symbols';
import { SHEET_Y } from './s21';

export const T25 = plan('2.5', { lead: 0.3, tail: 1.4 });
/**
 * While the shot waits, the line of light that crossed the finished drawing goes on crossing
 * it, slowly, one crossing after another. It comes from nothing at the left edge and goes to
 * nothing at the right, so there is no moment at which it starts again.
 */
export const CROSSING = 4.4;
const wait = waiting();
/** How far across the line was when the viewer moved on: 2.6 cuts in on this sheet, and lets it finish. */
export const crossing25 = handover<number>();
/** The line of light on the sheet (drawn around the sheet's middle), `u` of the way across. */
export function crossingLine(c: Ctx, u: number, a = 1) {
  if (u <= 0 || u >= 1) return;
  streak(c, -SHEET.w / 2 + SHEET.w * u, 0, 50, SHEET.h * 0.62, CHIP.pale, 0.3 * a * Math.sin(Math.PI * u));
}

/** The cluster: switches on a small grid, and the wires between them. Origin: its middle. */
const COLS = 5;
const ROWS = 3;
const PX = 74;
const PY = 70;
const CELL = 30;
const at = (i: number, j: number): [number, number] => [(i - (COLS - 1) / 2) * PX, (j - (ROWS - 1) / 2) * PY];
/** Wires: each a path of grid points, drawn through the gaps (left to right, so a signal can run along it). */
const WIRES: [number, number][][] = [
  [[-1, 0], [0, 0], [1, 0], [1, 1], [2, 1]],
  [[-1, 2], [0, 2], [1, 2], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[2, 1], [3, 1], [3, 0], [4, 0]],
  [[2, 1], [2, 2], [3, 2], [4, 2]],
  [[2, 0], [3, 0]],
  [[3, 1], [4, 1], [5, 1]],
  [[4, 0], [4, 1]],
  [[4, 2], [4, 1]],
];
/** How far along the cluster (0 at its left, 1 at its right) each switch sits: when a signal reaches it. */
const reach = (i: number) => (i + 0.5) / COLS;
const SWITCHES = (() => {
  const rand = prng(25);
  return Array.from({ length: COLS * ROWS }, (_, n) => ({ i: n % COLS, j: (n / COLS) | 0, beat: 1.2 + rand() * 2.4, ph: rand() * 6.28, keeps: rand() < 0.45 }));
})();

/**
 * One cluster. `wired` draws the wires in; `signal` is a wave of work crossing it, 0..1 (or
 * less than 0 for none); `detail` fades the fine parts for when it is small.
 */
function cluster(c: Ctx, clock: number, wired: number, signal: number, detail: number, px: number) {
  const hair = Math.max(1.3 / px, 1);
  if (wired > 0 && detail > 0.01) {
    hairline(c, 0.55 * detail, hair * 1.2, CHIP.line);
    for (const [n, wire] of WIRES.entries()) {
      const u = clamp(wired * 1.6 - n * 0.07);
      if (u <= 0) continue;
      // each wire grows along its length
      const total = wire.length - 1;
      c.beginPath();
      c.moveTo(...at(...wire[0]));
      for (let s = 1; s <= total; s++) {
        const part = clamp(u * total - (s - 1));
        if (part <= 0) break;
        const a = at(...wire[s - 1]);
        const b = at(...wire[s]);
        c.lineTo(lerp(a[0], b[0], part), lerp(a[1], b[1], part));
      }
      c.stroke();
    }
  }
  for (const s of SWITCHES) {
    const [x, y] = at(s.i, s.j);
    // on or off, on its own slow beat; a passing signal flicks it, and some stay on behind it
    const idle = 0.5 + 0.5 * Math.sin(clock * s.beat + s.ph) > 0.72 ? 0.55 : 0;
    const d = signal < 0 ? -1 : signal * 1.5 - reach(s.i);
    const hit = d < 0 ? 0 : d < 0.12 ? d / 0.12 : s.keeps ? Math.max(0.6, 1 - (d - 0.12) * 1.5) : Math.max(0, 1 - (d - 0.12) * 3);
    const on = Math.max(idle * (1 - clamp(wired)), hit, idle * 0.5);
    c.fillStyle = rgba('#141452', 0.95);
    rr(c, x - CELL / 2, y - CELL / 2, CELL, CELL, 5);
    c.fill();
    if (on > 0.02) {
      c.fillStyle = rgba(on > 0.8 ? '#FFFFFF' : CHIP.pale, 0.25 + 0.75 * on);
      rr(c, x - CELL / 2 + 5, y - CELL / 2 + 5, CELL - 10, CELL - 10, 3);
      c.fill();
      if (detail > 0.3) glow(c, x, y, CELL * 1.5, CHIP.violet, 0.5 * on * detail);
    }
    c.strokeStyle = rgba(CHIP.pale, 0.35 + 0.5 * on);
    c.lineWidth = hair;
    rr(c, x - CELL / 2, y - CELL / 2, CELL, CELL, 5);
    c.stroke();
  }
}

/** The sums, each a line of serif over the cluster: when it is up, what it says, and how many signals it sets off. */
const sums = (s2: number) => [
  { from: s2 + 1.5, to: s2 + 4.3, parts: ['2', ' + ', '3', ' = ', '5'], fire: [s2 + 2.0] },
  { from: s2 + 4.6, to: s2 + 7.2, parts: ['3', ' + 3', ' + 3', ' + 3', ' = 12'], fire: [s2 + 5.0, s2 + 5.45, s2 + 5.9] },
  { from: s2 + 7.35, to: s2 + 9.6, parts: ['4 × 3', ' = 12'], fire: [] as number[] },
];

export function paint25(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T25;
  const [, s2, s3, s4] = T.cues;
  /** In from the army: one clerk among the others, until it fills the frame. */
  const openUp = seg(t, 0.15, 2.0, ease.io);
  const CLOSE = 1.45;
  const wired = seg(t, s2 + 0.1, s2 + 1.5);
  /** The pull back: from the cluster filling the frame to the whole sheet. */
  const back = seg(t, s3 + 0.2, s3 + 5.2, ease.io);
  const far = seg(back, 0.45, 0.92);
  const lit = seg(t, s4, s4 + 0.9, ease.out);
  const zoom = CLOSE * 0.035 ** (1 - openUp) * (26 * CLOSE) ** -back;

  stage(c, f, { glow: 0.5 + 0.3 * lit }, () => {
    // the sheet, once the camera is far enough back to see it
    if (far > 0) {
      const s = lerp(2.6, 1, ease.out(seg(back, 0.45, 1)));
      c.save();
      c.translate(CX, SHEET_Y);
      c.scale(s, s);
      c.globalAlpha = far;
      sheet(c, f.k, { drawn: far, lit: 0.8 + 0.5 * lit, px: s });
      c.restore();
      if (lit > 0) {
        // the finished drawing: a line of light crosses it once
        const sweep = seg(t, s4 + 0.1, s4 + 1.6, ease.io);
        if (sweep > 0 && sweep < 1) streak(c, CX - SHEET.w / 2 + SHEET.w * sweep, SHEET_Y, 50, SHEET.h * 0.62, CHIP.pale, 0.3 * Math.sin(Math.PI * sweep));
        // and, while the shot waits, again and again
        const w = wait(f);
        const again = w > 0.2 ? ((w - 0.2) / CROSSING) % 1 : 0;
        crossing25.leave(f, again);
        c.save();
        c.translate(CX, SHEET_Y);
        crossingLine(c, again);
        c.restore();
      }
    }
    // the clusters: one, then (as the camera pulls back) row upon row of them
    const near = 1 - seg(back, 0.5, 0.8);
    if (near > 0) {
      const tileX = COLS * PX + 60;
      const tileY = ROWS * PY + 56;
      const nx = Math.min(30, Math.ceil(860 / (tileX * zoom)));
      const ny = Math.min(24, Math.ceil(400 / (tileY * zoom)));
      const signals = sums(s2).flatMap((s) => s.fire);
      let signal = -1;
      for (const at of signals) if (t >= at && t < at + 1.4) signal = (t - at) / 0.75;
      c.save();
      c.translate(CX, lerp(352, SHEET_Y, seg(back, 0, 0.5)));
      c.scale(zoom, zoom);
      c.globalAlpha = near;
      if (back <= 0) haze(c, 0, 0, 330, 220, CHIP.violet, 0.16 + 0.2 * clamp(1 - Math.abs(signal - 0.5) * 2));
      if (openUp < 1) {
        // the other clerks: points on the army's lattice, left behind as the camera goes in to one
        const D = 560;
        const others = 1 - seg(openUp, 0.55, 0.95);
        const reachX = Math.ceil(820 / (D * zoom));
        const reachY = Math.ceil(340 / (D * 0.875 * zoom));
        c.fillStyle = rgba(CHIP.pale, 0.9 * others);
        for (let j = -reachY; j <= reachY; j++)
          for (let i = -reachX; i <= reachX; i++) {
            if (i === 0 && j === 0) continue;
            const x = (i + (j & 1 ? 0.5 : 0)) * D;
            const y = j * D * 0.875;
            const r = Math.max(1.1 / zoom, 14);
            c.fillRect(x - r, y - r, r * 2, r * 2);
          }
        // and this one: a point of light until it is near enough to see what it is made of
        const dot = 1 - seg(openUp, 0.35, 0.8);
        if (dot > 0) {
          glow(c, 0, 0, 30 / zoom + 120, CHIP.violet, 0.6 * dot);
          glow(c, 0, 0, 9 / zoom + 30, CHIP.hot, dot);
        }
      }
      for (let j = -ny; j <= ny; j++)
        for (let i = -nx; i <= nx; i++) {
          const mine = i === 0 && j === 0;
          if (!mine && back <= 0) continue;
          c.save();
          c.translate(i * tileX, j * tileY);
          // the others come into being as the camera finds them
          if (!mine) c.globalAlpha *= seg(back, 0.02 + 0.02 * Math.hypot(i, j), 0.12 + 0.02 * Math.hypot(i, j));
          if (mine) c.globalAlpha *= seg(openUp, 0.3, 0.75);
          cluster(c, f.film + i * 1.7 + j * 2.9, mine ? wired : 1, mine ? signal : ((f.film * 0.5 + i * 0.37 + j * 0.61) % 1.6) / 0.8, seg(zoom, 0.12, 0.4), zoom);
          c.restore();
        }
      c.restore();
    }
    // what the cluster is doing, written over it
    const fs = size(f, 54, 15);
    for (const s of sums(s2)) {
      const up = seg(t, s.from, s.from + 0.35, ease.out) * (1 - seg(t, s.to, s.to + 0.3));
      if (up <= 0) continue;
      c.save();
      c.font = `420 ${fs}px "Newsreader Variable", Georgia, serif`;
      const widths = s.parts.map((p) => c.measureText(p).width);
      c.restore();
      let x = CX - widths.reduce((a, b) => a + b, 0) / 2;
      s.parts.forEach((part, n) => {
        // each part arrives with the signal that makes it
        const when = n === 0 ? s.from : n === s.parts.length - 1 ? (s.fire[s.fire.length - 1] ?? s.from) + 0.7 : s.fire.length > 1 ? (s.fire[n - 1] ?? s.from) - 0.3 : s.from + 0.15 * n;
        serif(c, part, x, 96, fs, n === s.parts.length - 1 ? CHIP.hot : CHIP.ink, up * seg(t, when, when + 0.3, ease.out), 'left');
        x += widths[n];
      });
    }
  });
}
