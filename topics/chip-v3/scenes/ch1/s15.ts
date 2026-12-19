/**
 * 1.5: guess. The chip steps up out of the way, still switching, and a line of light with a
 * bead on it runs from one billion to 750 billion, evenly. The words on it are the kit's (real text
 * above the picture); the light around them is painted here, so the moment belongs to the
 * film: the chip works harder the higher you guess, and the answer arrives as a burst.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, streak } from '../../../../src/engine/house';
import { airAt, chapterAir, CHIP, CX, CY } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { LEAN, liveChip } from './s14';
import { script, timing } from './timing';
import { CHIP_SIZE } from './symbols';

/** When things happen, in seconds. */
const FLOW = {
  seconds: 1.6,
  cues: [0.3],
  beats: undefined as Beat[] | undefined,
  /** The chip steps up, and the line appears. */
  rise: [0.1, 1.15],
  line: [0.55, 1.25],
};
/** The same, in beats: the word, then the line to guess on. */
const BEATS: typeof FLOW = (() => {
  const b = script('1.5');
  b.move(0.4); // the chip, still working
  b.say(); // "Guess."
  const rise = b.move(1.3); // the chip steps up, and the line appears
  return { seconds: b.now, cues: b.beats.map((s) => s.at), beats: b.beats, rise: [rise, rise + 1.05], line: [rise + 0.45, rise + 1.15] };
})();
export const T15 = () => timing(FLOW, BEATS);

/** Where the moment sits on the stage: the kit's box, the line, and the chip above it. */
export const GUESS = { x: 300, y: 250, w: 1000, rows: { slider: 163, button: 250 }, track: 440, number: 312 };
/** Where the chip rests while you guess, and how large. 1.6 opens on this. */
export const PERCH = { x: CX, y: 150, size: 172 };

/**
 * Whether the viewer has just seen the answer arrive. The next shot reads it: someone who
 * guessed is already looking at the number, so it stays where it is instead of counting up
 * again. (Someone who skipped the guess gets the count, so nothing depends on having played.)
 */
export const guessed = { revealed: false };

/** What the viewer has done: read by the painter, written by the kit's callbacks. */
export interface GuessState {
  /** Where the bead is on the line, 0..1. */
  pos: number;
  /** Where the answer is on the line, 0..1. */
  answer: number;
  /** 0 until the guess is locked in, then 0..1 as the answer arrives. */
  reveal: number;
}

export function paint15(c: Ctx, f: Frame, s: GuessState) {
  const { t } = f;
  const T = T15();
  const rise = seg(t, T.rise[0], T.rise[1], ease.io);
  const line = seg(t, T.line[0], T.line[1], ease.out);
  /** The burst: up in a sixth of the reveal, then a long settle. */
  const burst = s.reveal <= 0 ? 0 : s.reveal < 0.16 ? ease.out(s.reveal / 0.16) : 1 - ease.io((s.reveal - 0.16) / 0.84);
  const known = seg(s.reveal, 0, 0.3, ease.out);
  const air = chapterAir(11);
  // the one moment in the chapter the dial goes up for
  const at = airAt(f, lerp(0.42, 0.62, known) + 0.1 * burst, 1);
  const size = lerp(CHIP_SIZE * LEAN, PERCH.size, rise);
  const bx = GUESS.x + s.pos * GUESS.w;
  const ax = GUESS.x + s.answer * GUESS.w;

  camera(c, f.film, () => air.behind(c, at));

  // The light around the kit's line. Painted outside the breathing camera, so it stays
  // exactly under the bead and the blade, which are real elements above the picture.
  // the answer arrives: light along the whole line, from where it lands
  if (s.reveal > 0) {
    haze(c, CX, GUESS.number, 640, 150, CHIP.violet, 0.3 * known + 0.3 * burst);
    streak(c, ax, GUESS.track, 60 + 1100 * ease.out(seg(s.reveal, 0, 0.5)), 5, CHIP.pale, 0.75 * burst + 0.12 * known);
    streak(c, ax, GUESS.track - 60 * known, 5, 130 + 260 * burst, CHIP.pale, 0.5 * burst + 0.2 * known);
    glow(c, ax, GUESS.track, 150 + 260 * burst, CHIP.violet, 0.5 * burst + 0.25 * known);
  }
  // the bead's light on the air around it
  if (line > 0) glow(c, bx, GUESS.track, 120, CHIP.violet, 0.42 * line * (1 - 0.6 * known));

  camera(c, f.film, () => {
    c.save();
    c.translate(lerp(CX, PERCH.x, rise), lerp(CY, PERCH.y, rise));
    // the higher the guess, the harder the chip works; at the answer, flat out
    liveChip(c, size, size / CHIP_SIZE, f.film, {
      lit: 1 + 0.35 * known + 0.4 * burst,
      busy: lerp(0.5, lerp(0.16, 0.8, s.pos), rise) * (1 - known) + 0.95 * known,
      detail: lerp(1, 0.55, rise),
    });
    c.restore();
    air.over(c, at);
  });
  air.grain(c, at);
}
