/**
 * 2.1: someone has to design it. The chain from 1.7 is still up; its first station burns,
 * the others let go, and a roll of blueprint paper leaves it and opens across the frame: blank.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { CX, spark } from '../../look';
import { chain, CHAIN } from '../ch1/s17';
import { plan, stage, settle, waiting } from '../kit';
import { roll, sheet, SHEET } from '../symbols';

export const T21 = plan('2.1', { lead: 0.5, tail: 1.2 });
/** Where the sheet lies, in this chapter. */
export const SHEET_Y = 318;
/** The roll leaves the station, and lands where the sheet's left edge will be. */
const FLY = [1.7, 3.5];
const wait = waiting();

export function paint21(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T21;
  const wake = seg(t, 0.3, 1.2, ease.io);
  const gone = seg(t, 2.1, 3.3, ease.io);
  const fly = seg(t, FLY[0], FLY[1], ease.io);
  const open = seg(t, T.cues[1] + 0.15, T.cues[1] + 3.0, ease.io);
  const ready = seg(t, T.cues[1] + 2.9, T.cues[1] + 3.6, ease.out);
  // while it waits, the point of light goes on waiting: it breathes, a little larger, a little brighter
  const breath = settle(wait(f), 2) * (0.5 + 0.5 * Math.sin(f.film * 2.4));

  stage(c, f, { glow: lerp(1, 0.7, gone) }, () => {
    if (gone < 1) {
      c.save();
      c.globalAlpha = 1 - gone;
      chain(c, f, 1, () => 1, (i) => (i === 0 ? lerp(0.35, 1, wake) : 0.35 * (1 - wake)));
      c.restore();
    }
    if (fly > 0 && fly < 1) {
      // the roll: small as the station's sign, then the size of the sheet it holds
      const x = lerp(CHAIN.xs[0], CX - SHEET.w / 2, fly);
      const y = lerp(CHAIN.y, SHEET_Y, fly) - 70 * Math.sin(Math.PI * fly);
      c.save();
      c.translate(x, y);
      c.rotate((Math.PI / 2) * ease.io(fly));
      roll(c, lerp(40, SHEET.h + 16, fly), lerp(4, 26, fly), seg(fly, 0, 0.2));
      c.restore();
    } else if (fly >= 1) {
      c.save();
      c.translate(CX, SHEET_Y);
      sheet(c, f.k, { unrolled: open, lit: 0.8 });
      c.restore();
    }
    // nothing is drawn on it yet: one point of light waits where the first line will go
    if (ready > 0) spark(c, CX - SHEET.w / 2 + 84, SHEET_Y - SHEET.h / 2 + 84, 0.32 + 0.16 * breath, ready * (0.7 + 0.3 * Math.sin(f.film * 2.4)));
  });
}
