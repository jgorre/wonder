/**
 * Two ways of setting a caption so that it belongs to the frame (art direction v0, principle 9).
 *
 * Both are drawn under the grain, so the type sits in the picture and not on top of it.
 * The words are placeholders that only describe what is on screen: the bank topic has no
 * approved script yet, so nothing here may claim anything.
 */
import { clamp, ease, H, W, type Ctx } from '../canvas';
import { css, mixc, scl, type RGB } from './iso';
import type { Mood } from './moods';
import { pool } from './post';

export const SERIF = '"Newsreader Variable", "Iowan Old Style", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

export const CAPTION = {
  kicker: 'Inside a bank',
  lines: ['Counters, customers, a vault,', 'and money moving through it.'],
};

const PAPER: RGB = [0.98, 0.95, 0.89];
const BRASS: RGB = [0.93, 0.74, 0.36];

/** 0 → 1 as the caption arrives; it leaves again just before the loop closes. */
const arrive = (t: number) => ease.out(clamp((t - 0.5) / 0.9)) * (1 - ease.io(clamp((t - 9.3) / 0.6)));

/**
 * (a) Refined type on a soft scrim inside the frame. The scrim is the frame's own shadow
 * colour, deepened: a long gradient with no edge, so there is no card and no box.
 */
export function captionScrim(c: Ctx, t: number, m: Mood) {
  const a = arrive(t);
  if (a <= 0.004) return;
  const ink = scl(mixc(m.gradeBottom, [0.05, 0.03, 0.1], 0.72), 0.5);
  c.save();
  const gr = c.createLinearGradient(0, 560, 0, H);
  gr.addColorStop(0, css(ink, 0));
  gr.addColorStop(0.42, css(ink, 0.42 * a));
  gr.addColorStop(0.75, css(ink, 0.8 * a));
  gr.addColorStop(1, css(ink, 0.9 * a));
  c.fillStyle = gr;
  c.fillRect(0, 560, W, H - 560);

  const rise = (1 - a) * 10;
  c.globalAlpha = a;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  // the kicker: small capitals, widely spaced, between two hairlines
  c.font = `600 15px ${SANS}`;
  c.letterSpacing = '3.2px';
  const kw = c.measureText(CAPTION.kicker.toUpperCase()).width;
  c.fillStyle = css(BRASS);
  c.fillText(CAPTION.kicker.toUpperCase(), W / 2 + 1.6, 742 + rise);
  c.fillRect(W / 2 - kw / 2 - 58, 736.5 + rise, 40, 1);
  c.fillRect(W / 2 + kw / 2 + 18, 736.5 + rise, 40, 1);
  // the line itself
  c.font = `440 44px ${SERIF}`;
  c.letterSpacing = '-0.3px';
  c.fillStyle = css(PAPER);
  c.shadowColor = css(ink, 0.6);
  c.shadowBlur = 14;
  CAPTION.lines.forEach((line, i) => c.fillText(line, W / 2, 797 + i * 53 + rise));
  c.restore();
}

/**
 * (b) The alternative: the caption set in the scene's own haze. A soft bank of the mood's
 * air gathers in the out-of-focus corner, and the type is set into it, ranged left against
 * a brass rule, in the mood's own ink: dark on a light sky, pale on a dark one.
 */
export function captionHaze(c: Ctx, t: number, m: Mood) {
  const a = arrive(t);
  if (a <= 0.004) return;
  const light = m.hazeTop[0] + m.hazeTop[1] + m.hazeTop[2] > 1.5;
  const air = light ? mixc(m.hazeTop, [1, 0.97, 0.9], 0.25) : scl(mixc(m.hazeTop, m.zenith, 0.6), 0.5);
  const ink: RGB = light ? [0.17, 0.09, 0.2] : PAPER;
  c.save();
  // the bank of air: three soft pools, wider than the words, with no edge anywhere
  c.globalAlpha = a;
  const op: GlobalCompositeOperation = 'source-over';
  pool(c, 330, 150, 620, 330, air, 0.92, op);
  pool(c, 500, 120, 470, 235, air, 0.66, op);
  pool(c, 180, 210, 420, 300, air, 0.7, op);

  const x = 108;
  const slide = (1 - a) * -14;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  // the rule
  c.fillStyle = css(light ? [0.72, 0.42, 0.1] : BRASS);
  c.fillRect(x - 26, 92, 2.5, 152 * a);
  c.font = `600 15px ${SANS}`;
  c.letterSpacing = '3.2px';
  c.fillText(CAPTION.kicker.toUpperCase(), x + slide, 106);
  c.font = `420 50px ${SERIF}`;
  c.letterSpacing = '-0.5px';
  c.fillStyle = css(ink);
  CAPTION.lines.forEach((line, i) => c.fillText(line, x + slide, 170 + i * 60));
  c.restore();
}
