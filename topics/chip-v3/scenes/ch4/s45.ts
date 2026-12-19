/**
 * 4.5: the light nature keeps. The tight wave from 4.4, across the whole frame, with its
 * name. Then the same light coming down from the sky and dying in the air, long before the
 * ground. Then nothing: dark, for a beat. Then a nozzle, and a thin stream: tin, going so fast
 * that each drop is a dash of light (4.6 slows it down).
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { figures, onward, plan, serif, size, stage, stroke, WARM } from '../kit';
import { nozzle, SHORT, wave } from './parts';

export const T45 = plan('4.5', { lead: 0.4, tail: 1.6 });
const [, S2, S3] = T45.cues;

/** The chamber: where the tin comes from, and where it is hit. */
export const NOZ = { x: 230, y: 320 };
export const FOCUS = { x: 800, y: 320 };
/** The stream at its true-feeling pace: how far apart the drops are, how large one is, how fast it runs. */
export const FLOW = { gap: 110, r: 6.5, speed: 2400 };
/** Dark, from the last of the sky going to the nozzle showing: under a second and a half. */
const DARK: [number, number] = [S3 + 0.05, S3 + 1.2];
export const STREAM_FROM = DARK[1] + 0.35;
const GROUND = 532;
/** The stream's clock runs on while the shot waits: the tin keeps coming (and 4.6 cuts in on it still running). */
const clock = onward();

/** A drop going too fast to be seen as one: a dash of light, `len` long. */
export function dash(c: Ctx, x: number, y: number, r: number, len: number, a: number) {
  if (a <= 0.003) return;
  const tail = c.createLinearGradient(x - len, 0, x, 0);
  tail.addColorStop(0, rgba(WARM.gold, 0));
  tail.addColorStop(0.7, rgba(CHIP.pale, 0.55 * a));
  tail.addColorStop(1, rgba(CHIP.hot, a));
  c.strokeStyle = tail;
  c.lineWidth = r * 1.5;
  c.lineCap = 'round';
  stroke(c, x - len, y, x, y);
  glow(c, x, y, r * 3, WARM.gold, 0.35 * a);
}

export function paint45(c: Ctx, f: Frame) {
  const { t } = f;
  const wide = seg(t, 0.2, 1.8, ease.io);
  const sky = seg(t, S2 - 0.5, S2 + 0.5, ease.io);
  const dark = seg(t, DARK[0] - 0.7, DARK[0], ease.io);
  const lit = seg(t, DARK[1], DARK[1] + 0.5, ease.out);
  const ink = '#B9B4E8';

  stage(c, f, { glow: lerp(0.6, 0.12, dark) + 0.4 * lit }, () => {
    // the finest light we have, as 4.4 left it: now across the whole frame
    const first = (1 - sky) * (1 - dark);
    if (first > 0.003) {
      wave(c, lerp(110, 130, wide), lerp(760, 1470, wide), lerp(262, 250, wide), 72, SHORT * 0.5, f.film * 2.2, ink, 0.55 * first, 1.6);
      const x = lerp(435, CX, wide);
      figures(c, '13.5 nm', x, lerp(458, 440, wide), size(f, 66, 24), CHIP.hot, first, 'center', 500);
      serif(c, 'Extreme ultraviolet', x, lerp(512, 500, wide), size(f, 38, 16), CHIP.hot, first);
    }
    // in nature: it comes down from the sky and the air takes it
    const nature = sky * (1 - dark);
    if (nature > 0.003) {
      c.save();
      c.globalAlpha = nature;
      haze(c, CX, GROUND - 90, 900, 190, CHIP.blue, 0.2);
      // the ground: the curve of the Earth
      c.beginPath();
      c.arc(CX, GROUND + 3000, 3000, 0, TAU);
      c.fillStyle = '#0B0B36';
      c.fill();
      c.strokeStyle = rgba(CHIP.pale, 0.6);
      c.lineWidth = 1.5;
      c.stroke();
      const fs = size(f, 14, 10.5);
      tag(c, 'the ground', CX, GROUND + 34, CHIP.pale, 0.8, 'center', fs);
      tag(c, 'air', 250, GROUND - 120, CHIP.pale, 0.6, 'center', fs);
      // the rays: each dies in the air, well short of the ground
      const come = seg(t, S2 - 0.2, S2 + 1.3);
      for (let i = 0; i < 9; i++) {
        const x = 320 + i * 120;
        const dies = 250 + 60 * Math.sin(i * 2.3) + 26 * Math.sin(f.film * 0.9 + i);
        const head = lerp(-40, dies, clamp(come * 1.2 - i * 0.02));
        if (head <= -30) continue;
        const fade = c.createLinearGradient(0, dies - 190, 0, dies);
        fade.addColorStop(0, rgba(ink, 0.75));
        fade.addColorStop(1, rgba(ink, 0));
        c.strokeStyle = fade;
        c.lineWidth = 1.5;
        c.beginPath();
        for (let y = -40; y <= head; y += 1.2) {
          const xx = x + 11 * Math.sin((y / (SHORT * 0.5)) * TAU - f.film * 9 + i);
          if (y === -40) c.moveTo(xx, y);
          else c.lineTo(xx, y);
        }
        c.stroke();
        haze(c, x, dies - 30, 60, 70, CHIP.violet, 0.14 * seg(come, 0.6, 1));
      }
      c.restore();
    }
    // so a machine has to make it: a nozzle, and a thin stream
    if (lit > 0) {
      c.save();
      c.translate(NOZ.x, NOZ.y);
      nozzle(c, lit);
      c.restore();
      // the stream: its head crosses the dark in well under a second
      const gone = Math.max(0, clock(f) - STREAM_FROM) * FLOW.speed;
      for (let d = gone % FLOW.gap; d <= gone && d < 1500; d += FLOW.gap) dash(c, NOZ.x + d, NOZ.y, FLOW.r, FLOW.speed / 34, clamp(d / 24));
    }
  });
}
