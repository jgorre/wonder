/**
 * 1.4: guess. The steer twice, the Texas price on one; an even line from $1 to $50 to drag for the
 * other. The higher the guess, the more the light makes of it; then the answer.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, streak } from '../../../../src/engine/house';
import { CATTLE } from '../../look';
import { paintPair } from './pair';
import { cuesFor, saidBy } from './timing';

const CUES = cuesFor('1.4', 0.7, []);
export const T14 = { cues: CUES, seconds: saidBy('1.4', CUES) + 0.9, line: [0.5, 1.3] };

/** Where the kit's moment sits on the stage; `track` is the height of its line. */
export const GUESS = { x: 300, y: 282, w: 1000, rows: { slider: 163, button: 250 }, track: 472 };

export interface GuessState {
  /** Where the guess is on the line, 0..1; and where the answer is. */
  pos: number;
  answer: number;
  /** The answer arriving, 0..1. */
  reveal: number;
}

export function paint14(c: Ctx, f: Frame, s: GuessState) {
  const { t } = f;
  const known = seg(s.reveal, 0.1, 0.7, ease.out);
  const burst = Math.sin(Math.PI * seg(s.reveal, 0, 1)) ** 2;
  paintPair(c, f, { stage: 0, show: seg(t, 0.1, 1.0, ease.out), worth: Math.max(0.1 + 0.6 * s.pos * (1 - known), known), known: 0, ask: 1 - seg(s.reveal, 0.05, 0.3), named: 0, coins: 0 });
  // the light on the line (outside the breathing camera, so it stays under the kit's own marks)
  const line = seg(t, T14.line[0], T14.line[1]);
  const bx = GUESS.x + s.pos * GUESS.w;
  const ax = GUESS.x + s.answer * GUESS.w;
  if (line > 0) glow(c, bx, GUESS.track, 110, CATTLE.gold, 0.36 * line * (1 - 0.6 * known));
  if (s.reveal > 0) {
    streak(c, ax, GUESS.track, 60 + 900 * ease.out(seg(s.reveal, 0, 0.5)), 5, CATTLE.hot, 0.7 * burst + 0.1 * known);
    glow(c, ax, GUESS.track, 130 + 220 * burst, CATTLE.gold, 0.45 * burst + 0.22 * known);
  }
}
