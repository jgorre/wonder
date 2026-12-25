/**
 * 1.1: the paycheck lands. Your phone, alone in the dark; the paycheck drops into it and the
 * number in the app counts up and burns. Then the question goes out from it in every
 * direction: where is that money, actually?
 */
import { rr } from '../../../../src/engine/draw';
import { glow, haze, SANS, streak } from '../../../../src/engine/house';
import { CX, CY, G } from '../../look';
import { breath, ease, lerp, onward, plan, rise, seg, size, stage, at, fade, type Ctx, type Frame } from '../kit';
import { ask, BALANCE, phone, thread } from '../symbols';

export const T11 = plan('1.1', { lead: 1.0, tail: 1.2 });
const now = onward();

/** Where the phone is, and how tall. */
export const PHONE = { x: CX, y: CY, h: 460 };
/** Where the questions hang. */
const ASKS: [number, number][] = [[318, 168], [282, 446], [1282, 168], [1318, 446]];

export function paint11(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T11;
  const land = T.at(0, 0.5);
  const fall = seg(t, 0.35, land, ease.in);
  const counted = seg(t, land, land + 1.0, ease.out);
  const flash = t < land ? 0 : Math.exp(-(t - land) * 2.2);
  const seen = rise(t, T.at(1, 0.15), 1.0);
  const where = T.at(2, 0.1);
  const asked = rise(t, where, 1.0);

  stage(c, f, { glow: 0.5 + 0.4 * counted, intensity: 0.3 + 0.08 * asked, rings: [{ ring: [CX, CY, 318] }] }, () => {
    // the question, going out from the phone
    ASKS.forEach(([x, y], i) => {
      const side = x < CX ? -1 : 1;
      const grown = rise(t, where + i * 0.22, 1.1);
      if (grown <= 0) return;
      thread(c, [CX + side * 128, CY - 30, (CX + x) / 2, y < 300 ? 150 : 470, x - side * 58, y], t + i * 0.4, { grown, a: 0.55, dashed: true, head: false, beads: 1, speed: 0.16 });
      at(c, x, y, () => ask(c, size(f, 76, 18), t + i * 1.3, rise(t, where + 0.5 + i * 0.22, 0.8)));
    });

    at(c, PHONE.x, PHONE.y, () => {
      phone(c, PHONE.h, { amount: BALANCE * counted, lit: 0.25 + 0.75 * counted * breath(t, 0.82, 1, 1.5) + 0.5 * flash, a: rise(t, 0.05, 0.8), fs: size(f, 12, 10) });
      // you can see the number right there: a soft frame of light round it
      if (seen > 0) {
        const w = PHONE.h * 0.4;
        const pulse = breath(t, 0.45, 0.9, 1.9);
        haze(c, 0, -PHONE.h * 0.075, w * 0.9, 80, G.jade, 0.22 * seen * pulse);
        c.strokeStyle = `rgba(189,247,222,${0.55 * seen * pulse})`;
        c.lineWidth = 1.3;
        rr(c, -w / 2, -PHONE.h * 0.215, w, PHONE.h * 0.225, 12);
        c.stroke();
      }
      // the paycheck landing in it
      if (flash > 0.01) {
        glow(c, 0, -PHONE.h * 0.07, 150 + 120 * (1 - flash), G.jade, 0.7 * flash);
        streak(c, 0, -PHONE.h * 0.07, 220, 5, G.hot, 0.8 * flash);
      }
    });

    // the paycheck, on its way down
    const going = rise(t, 0.3, 0.4) * (1 - seg(t, land - 0.12, land + 0.06));
    if (going > 0) {
      const y = lerp(-50, PHONE.y - PHONE.h * 0.07, fall);
      const s = 1 - 0.45 * seg(fall, 0.7, 1);
      at(c, PHONE.x, y, () =>
        fade(c, going, () => {
          streak(c, 0, -46, 4, 90, G.pale, 0.5 * fall);
          glow(c, 0, 0, 120, G.jade, 0.45);
          const g = c.createLinearGradient(0, -26, 0, 26);
          g.addColorStop(0, '#EFFFF8');
          g.addColorStop(1, '#8BF0C6');
          c.fillStyle = g;
          rr(c, -88, -26, 176, 52, 26);
          c.fill();
          c.font = `600 ${size(f, 17, 11)}px ${SANS}`;
          c.letterSpacing = '3.5px';
          c.textAlign = 'center';
          c.textBaseline = 'alphabetic';
          c.fillStyle = '#053325';
          c.fillText('PAYCHECK', 2, 6);
          c.letterSpacing = '0px';
        }),
      s);
    }
  });
}
