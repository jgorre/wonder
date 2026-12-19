/**
 * 2.6: NVIDIA designs; TSMC builds. The blueprint settles on the left, over NVIDIA's name. A
 * factory beside it never comes to be: there is none. Then the sheet rolls up and is handed
 * across the frame to a real factory, far to the right, which lights as it arrives.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, rgba, rr, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, plan, serif, size, stage, waiting } from '../kit';
import { FAB, fab, roll, sheet, SHEET } from '../symbols';
import { SHEET_Y } from './s21';
import { CROSSING, crossing25, crossingLine } from './s25';

export const T26 = plan('2.6', { lead: 0.4, tail: 1.5 });

/** Where the two companies stand. */
export const DESK = { x: 420, y: 290, s: 0.52 };
export const WORKS = { x: 1180, y: 392 };
const NAME_Y = 484;
/**
 * While the shot waits, the hand-over goes on: another design leaves NVIDIA, rolled up, and is
 * carried across on the same arc, and the factory burns up as it arrives. Each roll comes out
 * of nothing and is gone when it lands, so the next is simply the next.
 */
const AGAIN = { from: 0.4, cross: 2.3, period: 5.8 };
/** When a roll that set off at the start of a round has arrived. */
const ARRIVES = AGAIN.cross - 0.25;
const wait = waiting();

/** The outline of a factory that is not there. */
function ghost(c: Ctx, a: number) {
  if (a <= 0.003) return;
  const F = FAB;
  const pitch = F.w / F.teeth;
  c.save();
  c.strokeStyle = rgba(CHIP.line, 0.7 * a);
  c.lineWidth = 1.3;
  c.setLineDash([5, 7]);
  c.beginPath();
  c.moveTo(-F.w / 2, 0);
  c.lineTo(-F.w / 2, -F.h);
  for (let i = 0; i < F.teeth; i++) {
    c.lineTo(-F.w / 2 + i * pitch, -F.h - F.tooth);
    c.lineTo(-F.w / 2 + (i + 1) * pitch, -F.h);
  }
  c.lineTo(F.w / 2, 0);
  c.closePath();
  c.stroke();
  c.restore();
}

export function paint26(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T26;
  const [, s2, s3] = T.cues;
  const settle = seg(t, 0.3, 2.0, ease.io);
  const named = seg(t, 1.3, 2.1, ease.out);
  /** The factory NVIDIA does not have: it starts to appear, and does not. */
  const none = during(t, s2 + 1.6, s2 + 5.6, 1.0, 1.3);
  const only = seg(t, s2 + 6.0, s2 + 7.0, ease.out);
  /** The hand-over: the sheet rolls up, crosses, and the factory wakes. */
  const works = seg(t, s3 + 0.1, s3 + 1.2, ease.out);
  const rollUp = seg(t, s3 + 0.5, s3 + 1.9, ease.io);
  const cross = seg(t, s3 + 1.9, s3 + 4.0, ease.io);
  const arrived = seg(t, s3 + 3.85, s3 + 4.7, ease.out);
  const w = wait(f);
  /** The roll on its way now, 0 to 1 across (0: none), and how many have landed while the shot waited. */
  const round = w > AGAIN.from ? (w - AGAIN.from) % AGAIN.period : -1;
  const again = round < 0 ? 0 : seg(round, 0, AGAIN.cross, ease.io);
  // the factory burns brightest as a design arrives, and settles to a working light between them
  const since = w < AGAIN.from + ARRIVES ? w + 0.6 : (w - AGAIN.from - ARRIVES) % AGAIN.period;
  const fed = seg(since, 0, 0.6, ease.out) * (1 - seg(since, 0.6, 3.6, ease.io));
  const burn = w > 0 ? 0.74 + 0.26 * fed : 1;
  const fs = size(f, 40, 15);
  const small = size(f, 13.5, 10.5);

  stage(c, f, { glow: 0.5 + 0.3 * arrived }, () => {
    const sx = lerp(CX, DESK.x, settle);
    const sy = lerp(SHEET_Y, DESK.y, settle);
    const ss = lerp(1, DESK.s, settle);

    // where the sheet lay, once it has gone: its outline stays with NVIDIA
    if (rollUp > 0) {
      c.save();
      c.translate(sx, sy);
      c.scale(ss, ss);
      c.strokeStyle = rgba(CHIP.line, 0.4 * rollUp);
      c.lineWidth = 1.2 / ss;
      c.setLineDash([6 / ss, 8 / ss]);
      rr(c, -SHEET.w / 2, -SHEET.h / 2, SHEET.w, SHEET.h, 6);
      c.stroke();
      c.restore();
    }
    // the factory that is not there
    if (none > 0) {
      c.save();
      c.translate(WORKS.x, WORKS.y);
      ghost(c, none * (0.55 + 0.45 * Math.sin(f.film * 3.1) ** 2));
      c.restore();
    }
    // the real one, far across the frame
    if (works > 0) {
      c.save();
      c.translate(WORKS.x, WORKS.y);
      fab(c, 1, (0.12 + 0.88 * arrived) * burn, works);
      c.restore();
      serif(c, 'TSMC', WORKS.x, NAME_Y, fs, CHIP.ink, works);
      tag(c, 'builds', WORKS.x, NAME_Y + 34, CHIP.pale, 0.8 * arrived, 'center', small);
    }
    // the blueprint
    if (cross <= 0) {
      c.save();
      c.translate(sx, sy);
      c.scale(ss, ss);
      sheet(c, f.k, { drawn: 1, unrolled: 1 - rollUp, lit: 0.8 + 0.5 * only, px: ss });
      // (2.5's line of light, if it was part-way across when the viewer moved on: it finishes its crossing)
      const was = crossing25.take(f);
      if (was) crossingLine(c, was + f.life / CROSSING);
      c.restore();
    } else if (cross < 1) {
      // handed across: the roll turns to lie along its way and is carried over in one arc
      const x = lerp(sx - (SHEET.w / 2) * ss, WORKS.x, cross);
      const y = lerp(sy, WORKS.y - FAB.h - 70, cross) - 120 * Math.sin(Math.PI * cross);
      c.save();
      c.translate(x, y);
      c.rotate((Math.PI / 2) * (1 - seg(cross, 0, 0.35, ease.io)));
      const s = lerp(1, 0.55, seg(cross, 0.5, 1));
      roll(c, (SHEET.h + 16) * ss * s, 26 * ss * s + 3, 1 - seg(cross, 0.9, 1));
      c.restore();
    } else if (again > 0 && again < 1) {
      // (while the shot waits) the next design, on the same way over
      const x = lerp(sx - (SHEET.w / 2) * ss, WORKS.x, again);
      const y = lerp(sy, WORKS.y - FAB.h - 70, again) - 120 * Math.sin(Math.PI * again);
      c.save();
      c.translate(x, y);
      c.rotate((Math.PI / 2) * (1 - seg(again, 0, 0.35, ease.io)));
      const s = lerp(1, 0.55, seg(again, 0.5, 1));
      roll(c, (SHEET.h + 16) * ss * s, 26 * ss * s + 3, seg(again, 0, 0.14) * (1 - seg(again, 0.9, 1)));
      c.restore();
    }
    // designing: a point of light works its way across the drawing, line after line
    const pen = seg(t, 1.6, 2.4) * (1 - seg(t, s3 + 0.2, s3 + 0.7));
    if (pen > 0) {
      const lines = 7;
      const u = ((t - 1.6) / 2.6) % lines;
      const row = Math.floor(u);
      const along = ease.io(u - row);
      const px = sx + (lerp(-0.44, 0.44, row % 2 ? 1 - along : along)) * SHEET.w * ss;
      const py = sy + ((row + 0.5) / lines - 0.5) * SHEET.h * ss * 0.86;
      glow(c, px, py, 46, CHIP.violet, 0.55 * pen);
      glow(c, px, py, 13, CHIP.hot, 0.9 * pen);
    }
    serif(c, 'NVIDIA', DESK.x, NAME_Y, fs, CHIP.ink, named);
    tag(c, 'designs', DESK.x, NAME_Y + 34, CHIP.pale, 0.8 * seg(t, 1.9, 2.6) * (0.75 + 0.25 * only), 'center', small);
  });
}
