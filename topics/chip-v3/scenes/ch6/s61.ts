/**
 * 6.1: the army, waiting. The finished wafer is cut along its grid. One chip lifts out and
 * comes close: its face is the army of clerks from 2.4, thousands of points, idle. One stirs
 * here, one there. A trickle of paper arrives, a sheet at a time, and only a corner works.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, put, rrect, sprite, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { hairline, onward, plan, size, stage, stroke } from '../kit';
import { chip510 } from '../ch5/s57';
import { DIES, wafer, WAFER } from '../symbols';

export const T61 = plan('6.1', { lead: 0.4, tail: 1.9 });
const [S1, S2, S3] = T61.cues;

/** The wafer, as 5.10 leaves it. */
const WAF = { x: CX, y: 306, r: 214 };
const K = WAF.r / WAFER.r;
const ONE = DIES.reduce((best, d) => (Math.hypot(d.x - 15, d.y - 15) < Math.hypot(best.x - 15, best.y - 15) ? d : best), DIES[0]);
/** The chip, close: a square face. */
export const FACE = { x: CX + 60, y: 300, s: 420 };
const CUT: [number, number] = [0.25, 1.25];
const LIFT: [number, number] = [1.15, 2.5];

/** The army: points on a fine lattice, filling the chip's face. */
const CLERKS = (() => {
  const rand = prng(24);
  const STEP = 8;
  const ROW = 7;
  const half = FACE.s / 2 - 22;
  const pts: number[] = [];
  for (let j = -Math.floor(half / ROW); j <= half / ROW; j++)
    for (let i = -Math.floor(half / STEP); i <= half / STEP; i++) {
      const x = i * STEP + (j & 1 ? STEP / 2 : 0);
      if (Math.abs(x) > half) continue;
      pts.push(x, j * ROW, 0.74 + rand() * 0.26);
    }
  return { pts, n: pts.length / 3, half };
})();

/** The chip's face and its dormant army, about (0, 0). */
export function armyFace(c: Ctx, k: number, a: number) {
  if (a <= 0.003) return;
  const h = FACE.s / 2;
  c.save();
  c.globalAlpha *= a;
  glow(c, 0, 0, FACE.s * 0.9, CHIP.violet, 0.2);
  rrect(c, -h, -h, FACE.s, FACE.s, 16);
  const body = c.createLinearGradient(0, -h, 0, h);
  body.addColorStop(0, '#1B1A5E');
  body.addColorStop(1, '#0C0C38');
  c.fillStyle = body;
  c.fill();
  hairline(c, 0.8, 1.5, CHIP.line);
  c.stroke();
  put(
    c,
    sprite('v3-army-face', k, [-h, -h, FACE.s, FACE.s], (g) => {
      g.fillStyle = rgba(CHIP.line, 0.85);
      g.beginPath();
      for (let i = 0; i < CLERKS.n; i++) g.rect(CLERKS.pts[i * 3] - 0.8, CLERKS.pts[i * 3 + 1] - 0.8, 1.6, 1.6);
      g.fill();
    }),
  );
  c.restore();
}

/** One sheet of paper on its way in: when it leaves, and where on the chip's left edge it lands. */
const LANDS_AT = [-60, 40, -110, 90, -10, 60];
const EVERY = 1.35;
const SHEETS = [0, 1, 2, 3, 4, 5].map((i) => ({ at: S2 + 1.2 + i * EVERY, y: LANDS_AT[i] }));
const FLIGHT = 1.5;
/**
 * The shot's clock runs on while it waits: the army goes on idling (one clerk or another
 * stirs), and the trickle goes on being a trickle. After the six sheets the shot is timed to,
 * more follow at the same slow pace, each to its own corner; none of them before the shot's
 * own time is up.
 */
const clock = onward();
const MORE = Math.max(T61.seconds + 0.3, SHEETS[5].at + EVERY);
const sheet = (i: number) => (i < SHEETS.length ? SHEETS[i] : { at: MORE + (i - SHEETS.length) * EVERY, y: LANDS_AT[i % LANDS_AT.length] });

export function paint61(c: Ctx, f: Frame) {
  const t = clock(f);
  const cut = seg(t, CUT[0], CUT[1]);
  const lift = seg(t, LIFT[0], LIFT[1], ease.io);
  const army = seg(t, LIFT[1] - 0.5, LIFT[1] + 0.4, ease.out);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.5 }, () => {
    // the wafer, cut along its grid
    const gone = seg(t, LIFT[0] + 0.2, LIFT[1] - 0.2, ease.io);
    if (gone < 1) {
      c.save();
      c.translate(WAF.x - 120 * gone, WAF.y);
      c.globalAlpha = 1 - gone;
      // (5.10's chip goes on pulsing while it waits: wherever the cut found it, it comes to rest from there)
      const was = chip510.take(f);
      const off = was === null ? 0 : (was - 0.32) * (1 - seg(t, 0, 0.4, ease.io));
      wafer(c, { r: WAF.r * lerp(1, 0.8, gone), lit: 0.8, gleam: 1, dies: (d) => (d === ONE ? (lift > 0 ? 0 : 1.3 + off) : 0.9), tint: (d) => (d === ONE && lift <= 0 ? rgba(CHIP.hot, 0.44 + 0.75 * off) : null) });
      // (and the soft light 5.10 holds around it goes out over the first moments, not at the cut)
      const halo = was === null ? 0 : 0.75 * was * (1 - seg(t, 0, 0.6, ease.io));
      if (halo > 0) glow(c, ONE.x * K, ONE.y * K, 70, CHIP.hot, halo);
      // the cuts: light running along every line of the grid, across and then down
      const R = WAF.r;
      c.beginPath();
      c.arc(0, 0, R - 2, 0, Math.PI * 2);
      c.clip();
      for (let i = -7; i <= 7; i++) {
        const o = (i + 0.5) * WAFER.die * K + (WAFER.die * K) / 2;
        const across = clamp(cut * 2 - Math.abs(i) * 0.03);
        const down = clamp(cut * 2 - 1 - Math.abs(i) * 0.03);
        hairline(c, 0.75, 1.2, CHIP.hot);
        if (across > 0) stroke(c, -R, o - (WAFER.die * K) / 2, lerp(-R, R, across), o - (WAFER.die * K) / 2);
        if (down > 0) stroke(c, o - (WAFER.die * K) / 2, -R, o - (WAFER.die * K) / 2, lerp(-R, R, down));
      }
      c.restore();
    }
    // one chip lifts out, and comes close
    if (lift > 0) {
      const x = lerp(WAF.x + ONE.x * K, FACE.x, lift);
      const y = lerp(WAF.y + ONE.y * K, FACE.y, lift) - 40 * Math.sin(Math.PI * lift);
      const s = lerp((WAFER.die * K) / FACE.s, 1, lift);
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      armyFace(c, f.k, 1);
      // (small, it is only a bright square: its army shows as it nears)
      rrect(c, -FACE.s / 2, -FACE.s / 2, FACE.s, FACE.s, 16);
      c.fillStyle = rgba(CHIP.hot, 0.5 * (1 - seg(lift, 0.1, 0.8)));
      c.fill();
      c.restore();
    }
    if (army <= 0) return;
    // idle: one clerk or another stirs
    for (let n = 0; n < 9; n++) {
      const beat = (t * 0.8 + n * 0.37) % 1;
      const i = (Math.floor(t * 0.8 + n * 0.37) * 131 + n * 977) % CLERKS.n;
      glow(c, FACE.x + CLERKS.pts[i * 3], FACE.y + CLERKS.pts[i * 3 + 1], 11, CHIP.pale, 0.7 * Math.sin(Math.PI * beat) ** 2 * army);
    }
    tag(c, 'waiting', FACE.x, FACE.y + FACE.s / 2 + 34, CHIP.pale, 0.75 * seg(t, S2 + 0.3, S2 + 0.9), 'center', fs);
    // the paperwork: a trickle. One sheet, then another.
    const left = FACE.x - FACE.s / 2;
    hairline(c, 0.3 * seg(t, S2 + 0.7, S2 + 1.3), 1.2, CHIP.line);
    c.setLineDash([3, 8]);
    stroke(c, 150, FACE.y, left - 14, FACE.y);
    c.setLineDash([]);
    // (the newest sheet on its way, and the few before it that are still being worked on)
    const newest = t < MORE ? SHEETS.length - 1 : SHEETS.length + Math.floor((t - MORE) / EVERY);
    for (let n = newest < SHEETS.length ? 0 : newest - 3; n <= newest; n++) {
      const sh = sheet(n);
      const p = seg(t, sh.at, sh.at + FLIGHT, ease.io);
      if (p <= 0) continue;
      if (p < 1) {
        const x = lerp(130, left - 6, p);
        const y = FACE.y + sh.y * seg(p, 0.5, 1, ease.io) - 14 * Math.sin(Math.PI * p);
        c.save();
        c.translate(x, y);
        c.rotate(-0.12 + 0.2 * Math.sin(p * 5));
        c.globalAlpha = seg(p, 0, 0.15) * (1 - seg(p, 0.9, 1));
        glow(c, 0, 0, 30, CHIP.pale, 0.4);
        rrect(c, -9, -12, 18, 24, 2);
        c.fillStyle = '#E4E2FF';
        c.fill();
        c.fillStyle = rgba('#3A39A4', 0.8);
        for (let k = 0; k < 4; k++) c.fillRect(-5.5, -7.5 + k * 4.6, k === 3 ? 6 : 11, 1.4);
        c.restore();
      }
      // where it lands, a handful of clerks work for a moment, and stop
      const worked = seg(t, sh.at + FLIGHT - 0.1, sh.at + FLIGHT + 0.15) * (1 - seg(t, sh.at + FLIGHT + 0.5, sh.at + FLIGHT + 1.3));
      if (worked > 0) {
        c.fillStyle = rgba(CHIP.hot, 0.95 * worked);
        for (let i = 0; i < CLERKS.n; i++) {
          const dx = CLERKS.pts[i * 3] + CLERKS.half;
          const dy = CLERKS.pts[i * 3 + 1] - sh.y;
          if (dx * dx + dy * dy > 46 * 46) continue;
          c.fillRect(FACE.x + CLERKS.pts[i * 3] - 1.1, FACE.y + CLERKS.pts[i * 3 + 1] - 1.1, 2.2, 2.2);
        }
        glow(c, left + 22, FACE.y + sh.y, 70, CHIP.violet, 0.5 * worked);
      }
    }
    void S1;
    void S3;
  });
}
