/**
 * 5.5 and 5.6: dust.
 * 5.5  The wafer, months of work on it. One speck of dust drifts down and lands. Close up:
 *      it lies across a wire, and the wire is broken. The chip under it turns red.
 * 5.6  Two cubes of air. City air: a dense swarm. A clean room: almost nothing.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { hairline, plan, serif, size, slowing, stage, stroke, waiting, WARM } from '../kit';
import { DIES, wafer, WAFER } from '../symbols';

export const T55 = plan('5.5', { lead: 0.4, tail: 1.9 });
export const T56 = plan('5.6', { lead: 0.4, tail: 2.0 });

/** A chip that does not work. */
export const BAD = '#FF4F64';
/** A chip that does. */
export const GOOD = '#3FE0A0';

const AT = { x: 540, y: 306, r: 204 };
const CLOSE = { x: 1160, y: 292, r: 156 };
const K = AT.r / WAFER.r;
/** The unlucky chip: a little up and right of the middle. */
const HIT = DIES.reduce((best, d) => (Math.hypot(d.x - 48, d.y + 44) < Math.hypot(best.x - 48, best.y + 44) ? d : best), DIES[0]);
const LAND = { x: AT.x + HIT.x * K + 3, y: AT.y + HIT.y * K - 2 };

/** A speck of dust: a small warm crumb. */
function speck(c: Ctx, x: number, y: number, r: number, a: number, turn = 0) {
  if (a <= 0.003) return;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  glow(c, 0, 0, r * 5, WARM.amber, 0.5 * a);
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * TAU;
    const rr = r * (0.75 + 0.35 * Math.sin(i * 2.4 + 1));
    c.lineTo(rr * Math.cos(ang), rr * Math.sin(ang));
  }
  c.closePath();
  c.fillStyle = rgba(WARM.gold, a);
  c.fill();
  c.restore();
}

/**
 * While 5.5 waits, the wires in the close-up go on carrying their light, a little more
 * calmly, and on the broken one it still stops at the speck.
 */
const wait55 = waiting();

export function paint55(c: Ctx, f: Frame) {
  const { t } = f;
  const flow = t + slowing(wait55(f), 0.7);
  const S2 = T55.cues[1];
  const shown = seg(t, 0.1, 1.0, ease.out);
  // hundreds of steps: light passing over the chips, again and again
  const steps = seg(t, 0.4, S2);
  // the speck comes down, slowly, and lands
  const fall = seg(t, S2 + 0.2, S2 + 2.9, ease.io);
  const landed = seg(t, S2 + 2.9, S2 + 3.2);
  const close = seg(t, S2 + 3.2, S2 + 4.0, ease.out);
  const broken = seg(t, S2 + 4.3, S2 + 5.0, ease.io);
  const ruined = seg(t, S2 + 5.7, S2 + 6.4, ease.io);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 }, () => {
    c.save();
    c.translate(AT.x, AT.y);
    wafer(c, {
      r: AT.r,
      a: shown,
      lit: 0.7,
      gleam: 0.2 + 0.6 * steps,
      dies: (d) => 1 + 0.5 * Math.max(0, Math.sin((d.x + d.y) / 60 - t * 2.2)) * (1 - landed),
      tint: (d) => (d === HIT && ruined > 0 ? rgba(BAD, 0.25 + 0.7 * ruined) : null),
    });
    c.restore();
    if (ruined > 0) glow(c, LAND.x, LAND.y, 60, BAD, 0.6 * ruined);
    // the speck
    const sx = lerp(AT.x + 330, LAND.x, fall) + 40 * Math.sin(fall * 5) * (1 - fall);
    const sy = lerp(-20, LAND.y, fall);
    speck(c, sx, sy, lerp(8, 3.6, fall), seg(t, S2 + 0.2, S2 + 0.6), t * 0.8 * (1 - landed));

    // close up: the wires under it
    if (close > 0) {
      const { x: qx, y: qy, r: qr } = CLOSE;
      const R = qr * lerp(0.6, 1, close);
      hairline(c, 0.45 * close, 1.1, CHIP.pale);
      const ang = Math.atan2(qy - LAND.y, qx - LAND.x);
      for (const s of [-1, 1]) stroke(c, LAND.x, LAND.y, qx + R * Math.cos(ang + s * (Math.PI / 2 + 0.1)), qy + R * Math.sin(ang + s * (Math.PI / 2 + 0.1)));
      c.save();
      c.globalAlpha = close;
      c.beginPath();
      c.arc(qx, qy, R, 0, TAU);
      c.fillStyle = '#0A0A32';
      c.fill();
      c.save();
      c.clip();
      for (let i = -3; i <= 3; i++) {
        const y = qy + i * 40;
        const hit = i === 0;
        // each wire carries its light along; the one under the speck stops there
        const dead = hit ? broken : 0;
        c.fillStyle = rgba('#4A66E8', 0.9);
        c.fillRect(qx - R, y - 9, R * 2, 18);
        if (dead > 0) {
          c.fillStyle = rgba('#14143F', 0.9 * dead);
          c.fillRect(qx + 6, y - 9, R, 18);
          c.fillStyle = '#0A0A32';
          c.fillRect(qx - 9, y - 10, 14 * dead, 20);
        }
        for (let k = 0; k < 3; k++) {
          const px = qx - R + ((flow * 150 + k * 130 + i * 57) % (R * 2 + 60)) - 30;
          if (dead > 0 && px > qx - 12) continue;
          glow(c, px, y, 16, CHIP.hot, 0.8);
        }
      }
      speck(c, qx - 2, qy + 1, 30, 1, 0.5);
      c.restore();
      c.beginPath();
      c.arc(qx, qy, R, 0, TAU);
      hairline(c, 0.9, 1.6, CHIP.pale);
      c.stroke();
      c.restore();
      tag(c, 'a speck of dust on a wire', qx, qy + qr + 36, CHIP.pale, 0.8 * close, 'center', fs);
    }
  });
}

// ---------------------------------------------------------------- 5.6

const SIDE = 290;
const DEPTH: [number, number] = [84, -58];
const DUST = (() => {
  const rnd = prng(88);
  return Array.from({ length: 1500 }, () => ({ u: rnd(), v: rnd(), w: rnd(), ph: rnd() * TAU, sp: 0.3 + rnd() * 0.5, r: 0.9 + rnd() * 1.4 }));
})();

/** A cube of air, its front face's top-left corner at (x, y), with `n` specks adrift in it. */
function cube(c: Ctx, x: number, y: number, a: number, n: number, film: number, blink = 0) {
  if (a <= 0.003) return;
  const [dx, dy] = DEPTH;
  c.save();
  c.globalAlpha *= a;
  // the back and the sides first
  hairline(c, 0.35, 1.2, CHIP.line);
  c.strokeRect(x + dx, y + dy, SIDE, SIDE);
  for (const [cx, cy] of [[0, 0], [SIDE, 0], [0, SIDE], [SIDE, SIDE]]) stroke(c, x + cx, y + cy, x + cx + dx, y + cy + dy);
  c.fillStyle = rgba(CHIP.blue, 0.05);
  c.fillRect(x, y, SIDE, SIDE);
  // the dust
  for (let i = 0; i < n; i++) {
    const d = DUST[i];
    const u = d.u + 0.03 * Math.sin(film * d.sp + d.ph);
    const v = d.v + 0.03 * Math.cos(film * d.sp * 0.8 + d.ph * 1.7);
    const px = x + clamp(u) * SIDE + d.w * dx;
    const py = y + clamp(v) * SIDE + d.w * dy;
    const light = blink ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(film * 1.6 + d.ph)) ** 2 : 1;
    c.fillStyle = rgba(WARM.gold, lerp(0.85, 0.4, d.w) * light);
    c.beginPath();
    c.arc(px, py, d.r * (blink ? 2.2 : 1), 0, TAU);
    c.fill();
    if (blink) glow(c, px, py, 16, WARM.amber, 0.6 * light);
  }
  // the front
  hairline(c, 0.8, 1.5, CHIP.pale);
  c.strokeRect(x, y, SIDE, SIDE);
  c.restore();
}

export function paint56(c: Ctx, f: Frame) {
  const { t } = f;
  const [, S2, S3] = T56.cues;
  const shown = seg(t, 0.2, 1.1, ease.out);
  // the clean room first, alone; then city air beside it
  const aside = seg(t, S2 - 0.5, S2 + 0.5, ease.io);
  const city = seg(t, S2 - 0.1, S2 + 0.7, ease.out);
  const swarm = Math.round(DUST.length * seg(t, S2 + 0.3, S2 + 2.6, ease.out));
  const few = seg(t, S3 - 0.2, S3 + 0.4);
  const top = 160;
  const cleanX = lerp(CX - SIDE / 2 - 42, 940, aside);
  const cityX = 290;
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 }, () => {
    cube(c, cityX, top, city, swarm, f.film);
    cube(c, cleanX, top, shown, few > 0 ? 3 : 0, f.film, 1);
    if (few > 0) glow(c, cleanX + SIDE / 2 + 40, top + SIDE / 2 - 30, 260, CHIP.pale, 0.12 * few);
    const y = top + SIDE + 52;
    serif(c, 'City air', cityX + SIDE / 2, y, size(f, 32, 16), CHIP.ink, city);
    tag(c, 'one cubic metre', cityX + SIDE / 2, y + 30, CHIP.pale, 0.75 * city, 'center', fs);
    serif(c, 'A clean room', cleanX + SIDE / 2, y, size(f, 32, 16), CHIP.ink, shown);
    tag(c, 'one cubic metre', cleanX + SIDE / 2, y + 30, CHIP.pale, 0.75 * shown * aside, 'center', fs);
  });
}
