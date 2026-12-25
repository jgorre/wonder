/**
 * 1.7: only the sliver was ever printed. A press over the three gold columns, feeding them.
 * All the rest goes dark and unexplained: where did it come from?
 */
import { haze, tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { at, ease, fade, lerp, noise, onward, plan, rgba, rise, seg, size, stage, stream, type Ctx, type Frame } from '../kit';
import { ask, column, field, FIELD, note, press } from '../symbols';
import { calm, CASH, cashLight, MID } from './field';
import { accounts, cashCallout, restCallout } from './s16';
import { rr } from '../../../../src/engine/draw';

export const T17 = plan('1.7', { lead: 0.8, gap: 0.7, tail: 1.6 });
const now = onward();

const PRESS = { x: column(CASH / 2) + 6, y: 118 };

export function paint17(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T17;
  const printed = rise(t, T.at(0, 0.1), 0.9);
  const dark = seg(t, T.at(1, 0.0), T.at(1, 0.0) + 1.6, ease.io);
  const asked = rise(t, T.at(1, 0.25), 1.0);

  stage(c, f, { glow: lerp(0.8, 0.5, dark), intensity: lerp(0.4, 0.32, dark) }, () => {
    haze(c, CX, MID + FIELD.h / 2, 700, 170, G.jade, 0.24 * (1 - dark) + 0.04);
    cashLight(c, MID, 1);
    field(
      c,
      MID,
      (i, j) => {
        if (i < CASH) return 0.9 + 0.1 * Math.sin(t * 2 + j);
        // gone dark, with a light here and there that comes and goes
        const n = noise(i * 16 + j);
        const twinkle = Math.max(0, Math.sin(t * (0.5 + n) + n * 50)) ** 14;
        return lerp(accounts(i, j, t), 0.08 + 0.02 * calm(i, j, t) + 0.5 * twinkle, dark);
      },
      (i) => i < CASH,
    );
    cashCallout(c, f, 1 - printed);
    restCallout(c, f, 1 - dark);

    // the press, and the cash it prints
    stream(t, T.at(0, 0.2), 0.62, 1.5, (u, k) => {
      const x = column(k % CASH) + FIELD.pitch / 2;
      const y = lerp(PRESS.y + 46, MID + 14, ease.in(u));
      at(c, lerp(PRESS.x, x, ease.out(u)), y, () => note(c, lerp(56, 16, u), { a: printed * seg(u, 0, 0.12) * (1 - seg(u, 0.82, 1)) }), 1, 0.3 * (noise(k) - 0.5));
    });
    at(c, PRESS.x, PRESS.y, () => press(c, t, { a: printed }), 0.86);
    tag(c, 'printed', PRESS.x + 104, PRESS.y + 6, WARM.gold, printed, 'left', size(f, 14, 10.5));

    // all the rest: where did it come from?
    fade(c, asked, () => {
      const x0 = column(CASH) + 8;
      const x1 = column(FIELD.cols) + 10;
      c.strokeStyle = rgba(G.pale, 0.5);
      c.lineWidth = 1.4;
      c.setLineDash([9, 10]);
      c.lineDashOffset = -t * 16;
      rr(c, x0, MID - 12, x1 - x0, FIELD.h + 24, 12);
      c.stroke();
      c.setLineDash([]);
      at(c, (x0 + x1) / 2, MID + FIELD.h / 2, () => {
        haze(c, 0, 0, 150, 110, G.bg0, 0.9);
        ask(c, size(f, 150, 40), t, 1);
      });
    });
  });
}
