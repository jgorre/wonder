/**
 * 2.7: a blueprint is only a drawing. The sheet is alone again; it tips back until it is
 * edge-on, a single line of light with nothing behind it. Then it rolls up, the chain of
 * stations comes back, and the roll flies to the second: what is a chip built out of?
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, streak } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { chain, CHAIN } from '../ch1/s17';
import { plan, stage, waiting } from '../kit';
import { roll, sheet, SHEET } from '../symbols';
import { SHEET_Y } from './s21';

export const T27 = plan('2.7', { lead: 0.5, tail: 2.2 });
/** When the roll reaches the second station. */
export const LANDS_27 = T27.cues[1] + 2.9;
/**
 * While the shot waits, the station the roll went to goes on calling: its light swells and
 * sinks, and each swell sends out the same soft ring of light the roll's landing did.
 */
const CALL = 4.2;
const wait = waiting();

export function paint27(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T27;
  const s2 = T.cues[1];
  const tip = seg(t, 0.7, 2.5, ease.io);
  const furl = seg(t, s2 + 0.1, s2 + 1.1, ease.io);
  const links = seg(t, s2 + 0.5, s2 + 1.6, ease.out);
  const fly = seg(t, s2 + 1.2, LANDS_27, ease.io);
  const landed = seg(t, LANDS_27 - 0.1, LANDS_27 + 0.5, ease.out);
  const w = wait(f);
  const call = (w / CALL) % 1;
  // (it swells from where the shot left it, and comes back to exactly that)
  const swell = w > 0 ? Math.sin(Math.PI * call) ** 2 : 0;

  stage(c, f, { glow: lerp(0.6, 0.95, landed) }, () => {
    if (links > 0) {
      c.save();
      c.globalAlpha = links;
      const hot = landed * (0.55 + 0.45 * Math.max(swell * 0.9, 1 - seg(t, LANDS_27 + 0.5, LANDS_27 + 1.8)));
      chain(c, f, 1, () => 1, (i) => (i === 1 ? hot : 0), (i) => (i === 1 ? 1 : 0));
      c.restore();
    }
    if (furl < 1) {
      // edge-on: all there is of it is a line
      const flat = lerp(1, 0.012, tip);
      c.save();
      c.translate(CX, SHEET_Y);
      c.scale(1 - 0.86 * furl, flat);
      sheet(c, f.k, { drawn: 1, lit: 0.9, px: Math.max(0.05, flat) });
      c.restore();
      streak(c, CX, SHEET_Y, (SHEET.w / 2) * (1 - 0.86 * furl) * 1.1, 5 + 10 * (1 - tip), CHIP.pale, 0.75 * seg(tip, 0.7, 1));
    } else if (fly < 1) {
      const x = lerp(CX, CHAIN.xs[1], fly);
      const y = lerp(SHEET_Y, CHAIN.y, fly) + 90 * Math.sin(Math.PI * fly);
      const s = lerp(1, 0.4, seg(fly, 0.5, 1));
      c.save();
      c.translate(x, y);
      roll(c, 120 * s, 9 * s + 1, 1 - seg(fly, 0.92, 1));
      c.restore();
      glow(c, x, y, 60, CHIP.violet, 0.4);
    }
    if (landed > 0 && landed < 1) glow(c, CHAIN.xs[1], CHAIN.y, 60 + 130 * landed, CHIP.pale, 0.6 * (1 - landed));
    if (w > 0) {
      const ring = seg(call, 0.36, 1, ease.out);
      if (ring > 0 && ring < 1) glow(c, CHAIN.xs[1], CHAIN.y, 60 + 130 * ring, CHIP.pale, 0.34 * Math.sin(Math.PI * ring) ** 1.2 * (1 - ring) ** 0.5);
    }
  });
}
