/**
 * 4.1: print it, with light; and the mask. The blueprint alone. A bar of light crosses it.
 * Then it tips back and comes apart into its layers, a stack of thin sheets; one of them
 * lifts out, turns to face us and hardens into a plate that holds its pattern: a mask.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, rgba, rr, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, streak, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { plan, pulse, size, stage, waiting } from '../kit';
import { sheet, SHEET } from '../symbols';
import { motif, plate, PLATE } from './parts';

export const T41 = plan('4.1', { lead: 0.4, tail: 1.7 });
const [, S2, S3] = T41.cues;

const LAYERS = 6;
const PICK = 2;
const GAP = 46;
const LAYER = { w: SHEET.w * 0.6, h: SHEET.h * 0.6 };
/** Where the mask ends up. */
export const MASK_AT = { x: 1130, y: 300 };
/**
 * While the shot waits, the band of light that lay across the new mask goes on crossing its
 * glass, slowly, again and again (and the layers beside it go on shimmering, as they did). The
 * band is off the plate at both ends of a crossing, so one crossing runs into the next unseen.
 */
const GLEAM = 4.4;
const wait = waiting();

/** One layer: a thin sheet of light carrying its own lines. */
function layer(c: Ctx, i: number, a: number, lit: number) {
  if (a <= 0.003) return;
  const { w, h } = LAYER;
  c.save();
  c.globalAlpha *= a;
  rr(c, -w / 2, -h / 2, w, h, 6);
  c.fillStyle = rgba('#20218A', 0.42 + 0.2 * lit);
  c.fill();
  c.strokeStyle = rgba(CHIP.pale, 0.55 + 0.4 * lit);
  c.lineWidth = 1.4;
  c.stroke();
  // (every layer's pattern is its own: the same lines, turned or flipped)
  c.scale(i % 2 ? -1 : 1, i % 3 === 0 ? -1 : 1);
  if (i % 3 === 1) c.rotate(Math.PI / 2);
  const turned = i % 3 === 1;
  motif(c, (turned ? h : w) * 0.84, (turned ? w : h) * 0.84, 3, CHIP.pale, 0.35 + 0.6 * lit);
  c.restore();
}

export function paint41(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 0.9, ease.out);
  const sweep = seg(t, S2 + 0.15, S2 + 1.75, ease.io);
  const tip = seg(t, S3 + 0.1, S3 + 1.3, ease.io);
  const split = seg(t, S3 + 0.5, S3 + 1.9, ease.io);
  const aside = seg(t, S3 + 1.9, S3 + 3.3, ease.io);
  const lift = seg(t, S3 + 2.1, S3 + 3.9, ease.io);
  const harden = seg(t, S3 + 3.9, S3 + 5.2, ease.io);
  const fs = size(f, 14, 10.5);
  const w = wait(f);

  stage(c, f, { glow: 0.65 }, () => {
    const cx = lerp(CX, 520, aside);
    const cy = lerp(318, 330, tip);
    const s = lerp(0.74, 0.82, seg(t, 0, S3, ease.io));
    const lean = (x: number, y: number, k = tip) => {
      c.translate(x, y);
      c.transform(1, 0, -0.5 * k, lerp(1, 0.44, k), 0, 0);
    };
    // the blueprint, whole
    if (split < 1) {
      c.save();
      lean(cx, cy);
      c.scale(s, s);
      c.globalAlpha = here * (1 - seg(split, 0.1, 0.6));
      sheet(c, f.k, { drawn: 1, lit: 0.85 + 0.5 * pulse(t, S2, S2 + 2.2), px: s });
      c.restore();
    }
    // printing it, with light: a bar of light crosses the sheet
    if (sweep > 0 && sweep < 1) {
      const x = cx + lerp(-0.56, 0.56, sweep) * SHEET.w * s;
      const a = Math.sin(Math.PI * sweep) ** 0.6;
      streak(c, x, cy, 26, SHEET.h * s * 0.62, CHIP.pale, 0.5 * a);
      streak(c, x, cy, 5, SHEET.h * s * 0.58, CHIP.hot, 0.95 * a);
      glow(c, x, cy, 190, CHIP.violet, 0.3 * a);
    }
    // its layers, a stack of thin sheets
    if (split > 0) {
      for (let i = 0; i < LAYERS; i++) {
        const up = (LAYERS - 1) / 2 - i;
        const y = cy - up * GAP * split;
        if (i === PICK) continue;
        c.save();
        lean(cx, y);
        layer(c, i, seg(split, 0.1, 0.5) * (1 - 0.35 * aside), 0.25 + 0.2 * Math.sin(f.film * 1.1 + i) ** 2);
        c.restore();
      }
      // the one that becomes the mask
      const up = (LAYERS - 1) / 2 - PICK;
      const x = lerp(cx, MASK_AT.x, lift);
      const y = lerp(cy - up * GAP * split, MASK_AT.y, lift) - 70 * Math.sin(Math.PI * lift);
      const k = lerp(1, PLATE.w / LAYER.w, lift);
      c.save();
      lean(x, y, tip * (1 - seg(lift, 0.2, 1, ease.io)));
      c.save();
      c.scale(k, (k * (PLATE.h / LAYER.h)) / (PLATE.w / LAYER.w) + (1 - lift) * (k - (k * (PLATE.h / LAYER.h)) / (PLATE.w / LAYER.w)));
      layer(c, PICK, seg(split, 0.1, 0.5) * (1 - harden), 0.5 + 0.5 * lift);
      c.restore();
      plate(c, { a: harden, hard: harden, lit: 0.6 + 0.4 * harden, gleam: w > 0 ? (w / GLEAM) % 1 : seg(t, S3 + 4.6, S3 + 6.4, ease.io) });
      c.restore();
      const set = pulse(t, S3 + 4.6, S3 + 6.0);
      if (set > 0.003) glow(c, MASK_AT.x, MASK_AT.y, 300, CHIP.pale, 0.2 * set);
      tag(c, 'a mask', MASK_AT.x, MASK_AT.y + PLATE.h / 2 + 40, CHIP.pale, 0.9 * seg(t, S3 + 4.9, S3 + 5.7), 'center', fs);
      tag(c, 'the layers', cx - 20, cy + ((LAYERS - 1) / 2) * GAP + LAYER.h * 0.3 + 40, CHIP.pale, 0.7 * seg(t, S3 + 1.6, S3 + 2.4), 'center', fs);
    }
  });
}
