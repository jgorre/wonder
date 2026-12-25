/**
 * 1.5: guess. The field steps up out of the way and a line of light runs under it, from
 * nothing to all of it. The words on the line are the kit's (real text above the picture);
 * the light is painted here: the field fills as far as your guess, and the answer arrives
 * as three columns of gold.
 */
import { glow, haze, streak, tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { ease, lerp, onward, plan, seg, size, stage, type Ctx, type Frame } from '../kit';
import { field, FIELD } from '../symbols';
import { calm, CASH, cashLight, HIGH, MID, sweep } from './field';

export const T15 = plan('1.5', { lead: 0.3, tail: 1.3 });
/** When the field steps up, and when the line appears. */
export const RISE: [number, number] = [0.1, 1.15];
export const LINE: [number, number] = [0.55, 1.25];
const now = onward();

/** Where the moment sits on the stage: the kit's box, its line and its number. */
export const GUESS = { x: FIELD.x, y: 300, w: FIELD.w, rows: { slider: 163, button: 250 }, track: 490, number: 362 };

/** What the viewer has done: read by the painter, written by the kit's callbacks. */
export interface GuessState {
  /** Where the bead is on the line, 0..1. */
  pos: number;
  /** Whether it has been moved yet. */
  touched: boolean;
  /** 0 until the guess is locked in, then 0..1 as the answer arrives. */
  reveal: number;
}

export function paint15(c: Ctx, f: Frame, s: GuessState) {
  const t = now(f);
  const up = seg(t, RISE[0], RISE[1], ease.io);
  const line = seg(t, LINE[0], LINE[1], ease.out);
  /** The burst: up in a sixth of the reveal, then a long settle. */
  const burst = s.reveal <= 0 ? 0 : s.reveal < 0.16 ? ease.out(s.reveal / 0.16) : 1 - ease.io((s.reveal - 0.16) / 0.84);
  const known = seg(s.reveal, 0, 0.3, ease.out);
  const y = lerp(MID, HIGH, up);
  const bx = GUESS.x + s.pos * GUESS.w;
  const ax = GUESS.x + (CASH / 100) * GUESS.w;
  const u = ((f.film / 6) % 1) * 1.4 - 0.2;

  stage(c, f, { glow: 0.75, intensity: lerp(0.36, 0.5, known) + 0.1 * burst }, () => {
    haze(c, CX, y + FIELD.h / 2, 700, 170, G.jade, 0.14);
    cashLight(c, y, known + burst);
    field(
      c,
      y,
      (i, j) => {
        const rest = calm(i, j, t) + 0.3 * sweep(i, u) * (1 - known);
        const guessing = s.touched && i < s.pos * 100 ? 0.72 + 0.1 * Math.sin(i * 0.4 + j - t * 2) : rest;
        return i < CASH ? lerp(guessing, 1, known) : lerp(guessing, calm(i, j, t), known);
      },
      (i) => known > 0.3 && i < CASH,
    );
    tag(c, 'all the money in a country', CX, y - 22, G.pale, 0.85, 'center', size(f, 14, 10.5));
  });

  // The light around the kit's line. Painted outside the breathing camera, so it stays
  // exactly under the bead and the blade, which are real elements above the picture.
  if (s.reveal > 0) {
    haze(c, CX, GUESS.number, 520, 130, G.jade, 0.2 * known + 0.2 * burst);
    streak(c, ax, GUESS.track, 60 + 900 * ease.out(seg(s.reveal, 0, 0.5)), 5, WARM.hot, 0.75 * burst + 0.1 * known);
    streak(c, ax, GUESS.track - 60 * known, 5, 130 + 260 * burst, WARM.gold, 0.5 * burst + 0.2 * known);
    glow(c, ax, GUESS.track, 150 + 240 * burst, WARM.amber, 0.45 * burst + 0.22 * known);
  }
  if (line > 0) glow(c, bx, GUESS.track, 120, G.jade, 0.4 * line * (1 - 0.6 * known));
}
