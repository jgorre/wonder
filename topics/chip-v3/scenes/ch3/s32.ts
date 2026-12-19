/**
 * 3.2: purity. The grain opens into silicon: a lattice of atoms with strangers among them.
 * The percentage gains a nine at a time, each landing slower and heavier, and each sweeps
 * more of the strangers out, until one is left. The camera pulls back: one, in a slab of
 * silicon too fine to see. Then current runs through the slab, and bends where a few
 * strangers sit.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, rr, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, SERIF, streak } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { hairline, plan, size, stage, WARM } from '../kit';
import { sand, T31 } from './s31';

export const T32 = plan('3.2', { lead: 0.3, tail: 1.6 });
const [, S2, S3] = T32.cues;

/** The slab of silicon the lattice is seen in. */
const FIELD = { x: CX, y: 404, w: 1144, h: 286, pitch: 26 };
const COLS = FIELD.w / FIELD.pitch;
const ROWS = FIELD.h / FIELD.pitch;
const NUMBER_Y = 176;

/** The nines after the point, and when each starts to fall and has landed. */
const NINES = 9;
const DROP = Array.from({ length: NINES }, (_, n) => S2 + 1.9 + (0.42 * (1.14 ** n - 1)) / 0.14);
const FALL = (n: number) => 0.26 + 0.045 * n;
const LAND = DROP.map((at, n) => at + FALL(n));
const SWEEP = (n: number) => 0.45 + 0.06 * n;
/** The pull back, once the last has landed. */
const BACK: [number, number] = [LAND[NINES - 1] + 0.7, LAND[NINES - 1] + 3.0];

interface Stray {
  i: number;
  j: number;
  /** Which nine's sweep takes it out (never, for the last). */
  out: number;
}
/** The one that is left sits in the middle. */
const LAST = { i: Math.floor(COLS / 2), j: Math.floor(ROWS / 2) };
const STRAYS: Stray[] = (() => {
  const rand = prng(77);
  const taken = new Set<string>([`${LAST.i}/${LAST.j}`]);
  const share = [15, 10, 7, 5, 3, 2, 1, 1, 1];
  const out: Stray[] = [];
  share.forEach((count, n) => {
    for (let k = 0; k < count; k++) {
      let i = 0;
      let j = 0;
      do {
        i = Math.floor(rand() * COLS);
        j = Math.floor(rand() * ROWS);
      } while (taken.has(`${i}/${j}`));
      taken.add(`${i}/${j}`);
      out.push({ i, j, out: n });
    }
  });
  out.push({ ...LAST, out: -1 });
  return out;
})();
const STRAY_AT = new Map(STRAYS.map((s) => [`${s.i}/${s.j}`, s]));
/** The few that come back for the last sentence, from the slab's middle. */
const FEW: [number, number][] = [[0, 0], [-318, -62], [286, 70]];

const siteX = (i: number) => (i - (COLS - 1) / 2) * FIELD.pitch;
const siteY = (j: number) => (j - (ROWS - 1) / 2) * FIELD.pitch;

export function paint32(c: Ctx, f: Frame) {
  const { t } = f;
  const opens = (d: number) => seg(t, 0.35 + d / 950, 0.8 + d / 950, ease.out);
  const back = seg(t, BACK[0], BACK[1], ease.io);
  const z = 0.13 ** back;
  const pitch = FIELD.pitch * z;
  const dots = seg(pitch, 6, 10);
  const flow = seg(t, S3 - 0.5, S3 + 0.4, ease.io);
  const few = seg(t, S3 + 0.9, S3 + 1.8, ease.io);

  stage(c, f, { glow: 0.7 }, () => {
    // the sand it came from, drifting off
    sand(c, f, T31.seconds, 1 - seg(t, 0.1, 0.9), 1 - seg(t, 0.45, 1.2));

    c.save();
    c.translate(FIELD.x, FIELD.y);
    const { w, h } = FIELD;
    // the slab: there from the moment the camera has pulled back far enough to see its edges
    if (back > 0) {
      haze(c, 0, 0, w * 0.62, h * 0.9, CHIP.blue, 0.16 * back);
      rr(c, -w / 2, -h / 2, w, h, 10);
      const body = c.createLinearGradient(0, -h / 2, 0, h / 2);
      body.addColorStop(0, rgba('#2A2A86', back * (1 - dots) + 0.25 * back * dots));
      body.addColorStop(1, rgba('#15154E', back * (1 - dots) + 0.25 * back * dots));
      c.fillStyle = body;
      c.fill();
      hairline(c, 0.55 * back, 1.2, CHIP.line);
      c.stroke();
    }
    // the lattice: every atom the same, in rows, with the bonds between them
    if (dots > 0) {
      c.save();
      if (back > 0) {
        c.beginPath();
        rr(c, -w / 2, -h / 2, w, h, 10);
        c.clip();
      }
      const reachI = back > 0 ? Math.ceil(w / 2 / pitch) + 1 : COLS / 2;
      const reachJ = back > 0 ? Math.ceil(h / 2 / pitch) + 1 : ROWS / 2;
      const midI = (COLS - 1) / 2;
      const midJ = (ROWS - 1) / 2;
      // (the camera pulls back from the one that is left, bringing it to the middle)
      const r = Math.max(1.1, 3.3 * z ** 0.7);
      if (back <= 0) {
        hairline(c, 0.13 * seg(t, 0.9, 1.8), 1, CHIP.line);
        c.beginPath();
        for (let i = 0; i < COLS; i++) {
          c.moveTo(siteX(i), siteY(0));
          c.lineTo(siteX(i), siteY(ROWS - 1));
        }
        for (let j = 0; j < ROWS; j++) {
          c.moveTo(siteX(0), siteY(j));
          c.lineTo(siteX(COLS - 1), siteY(j));
        }
        c.stroke();
      }
      c.fillStyle = rgba(CHIP.pale, 0.78 * dots);
      for (let j = Math.floor(midJ - reachJ); j <= Math.ceil(midJ + reachJ); j++)
        for (let i = Math.floor(midI - reachI); i <= Math.ceil(midI + reachI); i++) {
          const x = (siteX(i) - siteX(LAST.i)) * z + siteX(LAST.i) * (1 - back);
          const y = (siteY(j) - siteY(LAST.j)) * z + siteY(LAST.j) * (1 - back);
          const stray = STRAY_AT.get(`${i}/${j}`);
          let here = back > 0 ? 1 : opens(Math.hypot(x, y));
          if (stray) {
            // a stranger's place is taken by silicon once it has been swept out
            const when = LAND[Math.max(0, stray.out)] + SWEEP(stray.out) * ((siteX(stray.i) + w / 2) / w);
            here *= stray.out < 0 ? 0 : seg(t, when + 0.15, when + 0.6);
          }
          if (here <= 0.003) continue;
          const rr2 = r * here;
          c.fillRect(x - rr2, y - rr2, rr2 * 2, rr2 * 2);
        }
      c.restore();
    }
    // the sweeps: a line of light crosses the slab as each nine lands
    for (let n = 0; n < NINES; n++) {
      const p = seg(t, LAND[n], LAND[n] + SWEEP(n));
      if (p <= 0 || p >= 1) continue;
      const x = lerp(-w / 2, w / 2, p);
      const a = Math.sin(Math.PI * p) ** 0.5;
      streak(c, x, 0, 16 + 2 * n, h * 0.62, CHIP.pale, (0.32 + 0.03 * n) * a);
      streak(c, x, 0, 3.5, h * 0.56, CHIP.hot, 0.8 * a);
    }
    // the strangers
    for (const s of STRAYS) {
      const x0 = siteX(s.i);
      const y0 = siteY(s.j);
      const when = LAND[Math.max(0, s.out)] + SWEEP(s.out) * ((x0 + w / 2) / w);
      const leaving = s.out < 0 ? 0 : seg(t, when, when + 0.55, ease.out);
      const a = opens(Math.hypot(x0, y0)) * seg(t, 1.0, 1.7) * (1 - leaving);
      if (a <= 0.003) continue;
      const x = s.out < 0 ? x0 * (1 - back) : x0;
      const y = (s.out < 0 ? y0 * (1 - back) : y0) - 26 * leaving;
      const beat = 0.85 + 0.15 * Math.sin(f.film * 2.1 + s.i);
      const lone = s.out < 0 ? seg(t, LAND[NINES - 1], BACK[1]) : 0;
      glow(c, x, y, (34 + 22 * lone) * beat, WARM.amber, (0.75 + 0.15 * lone) * a);
      c.fillStyle = rgba(WARM.gold, a);
      c.beginPath();
      c.arc(x, y, 6.2 + 1.5 * lone, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgba(WARM.hot, a);
      c.beginPath();
      c.arc(x - 1.2, y - 1.4, 2.6, 0, Math.PI * 2);
      c.fill();
    }
    // current: lines of light running through the slab, bending where a stranger sits
    if (flow > 0) {
      c.save();
      c.beginPath();
      rr(c, -w / 2, -h / 2, w, h, 10);
      c.clip();
      for (const [k, [sx, sy]] of FEW.entries()) {
        if (k === 0) continue;
        glow(c, sx, sy, 50 * few, WARM.amber, 0.8 * few);
        c.fillStyle = rgba(WARM.gold, few);
        c.beginPath();
        c.arc(sx, sy, 7.4 * few, 0, Math.PI * 2);
        c.fill();
      }
      const bend = (x: number, y: number) => {
        let dy = 0;
        let hit = 0;
        FEW.forEach(([sx, sy], k) => {
          const m = k === 0 ? 1 : few;
          const near = Math.exp(-(((y - sy) / 58) ** 2));
          dy += m * 30 * Math.sign(y - sy + 0.01) * Math.exp(-(((x - sx) / 74) ** 2)) * near;
          hit += m * near * seg(x, sx - 30, sx + 70);
        });
        return [dy, clamp(hit)];
      };
      c.lineCap = 'round';
      const LINES = 8;
      for (let l = 0; l < LINES; l++) {
        const y = ((l + 0.5) / LINES - 0.5) * (h - 30);
        const speed = 470;
        const space = 230;
        const head0 = ((f.film * speed + l * 97) % space) - space;
        for (let head = head0; head < w + 140; head += space) {
          const hx = -w / 2 + head;
          const [, hit] = bend(hx, y);
          for (let sgm = 0; sgm < 9; sgm++) {
            const x0 = hx - sgm * 11;
            const x1 = x0 - 11;
            const [dy0] = bend(x0, y);
            const [dy1] = bend(x1, y);
            // (past a stranger the current is weaker, and wanders)
            const wander = hit * 5 * Math.sin(f.film * 9 + l * 2 + sgm * 0.8);
            c.strokeStyle = rgba(hit > 0.3 ? CHIP.line : CHIP.hot, flow * (1 - sgm / 9) * lerp(0.85, 0.4, hit));
            c.lineWidth = lerp(2.6, 1.6, hit);
            c.beginPath();
            c.moveTo(x0, y + dy0 + wander);
            c.lineTo(x1, y + dy1 + wander);
            c.stroke();
          }
        }
      }
      c.restore();
    }
    c.restore();

    // the number
    const shown = seg(t, S2 + 0.25, S2 + 1.0, ease.out);
    if (shown > 0) {
      const fs = size(f, 104, 30);
      c.save();
      c.font = `420 ${fs}px ${SERIF}`;
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      const w99 = c.measureText('99').width;
      const wDot = c.measureText('.').width;
      const w9 = c.measureText('9').width;
      const wPct = c.measureText('%').width;
      // how many decimals there is room for right now (each makes room as it falls)
      let room = 0;
      let thud = 0;
      for (let n = 0; n < NINES; n++) {
        room += (n === 0 ? wDot + w9 : w9) * seg(t, DROP[n] - 0.22, DROP[n] + 0.12, ease.io);
        const since = t - LAND[n];
        if (since > 0) thud += (1.6 + 0.55 * n) * Math.exp(-since * 7) * Math.sin(Math.min(Math.PI, since * 14));
      }
      const total = w99 + room + wPct;
      const x0 = CX - total / 2;
      const y = NUMBER_Y + thud;
      c.globalAlpha = shown;
      c.fillStyle = CHIP.ink;
      c.fillText('99', x0, y);
      let x = x0 + w99;
      for (let n = 0; n < NINES; n++) {
        const p = seg(t, DROP[n], LAND[n]);
        if (p <= 0) break;
        const fall = (1 - ease.in(p)) * (34 + 7 * n);
        const since = t - LAND[n];
        c.globalAlpha = shown * seg(p, 0.05, 0.5);
        if (n === 0) {
          c.fillText('.', x, y - fall);
          x += wDot;
        }
        if (since > 0 && since < 1.2) {
          c.globalAlpha = 1;
          glow(c, x + w9 / 2, y - fs * 0.3, fs * (0.7 + 0.07 * n), CHIP.violet, (0.45 + 0.04 * n) * Math.exp(-since * 3.2));
          c.globalAlpha = shown;
        }
        c.fillStyle = CHIP.ink;
        c.fillText('9', x, y - fall);
        x += w9;
      }
      c.globalAlpha = shown;
      c.fillStyle = rgba(CHIP.pale, 0.9);
      c.fillText('%', x0 + w99 + room, y);
      c.restore();
    }
  });
}
