/**
 * Chapter 3's clock. Each shot's moments are set by its words (as in Chapters 1 and 2), and so
 * is the one thing this chapter does that no other has: it lets the herd's own clock run ahead.
 *
 * A mile of cattle cannot be seen to turn at a walk: at the herd's pace a bend takes eight
 * minutes to pass from the leaders to the stragglers. So while the camera is high, where an
 * animal is a few pixels long and no leg can be seen, the herd's clock gathers speed, slowly,
 * and settles again: minutes of walking in a few seconds (`lapse`). The leaders lay a course
 * across the land and the herd flows along it like the river it is.
 */
import { PACE } from '../ch1/s11';
import { cuesFor, saidBy, wordsOf } from '../ch1/timing';

/** The herd's clock running ahead for a while: how fast at a moment, and how far it has carried the herd by then. */
export interface Lapse {
  /** Extra units a second the herd covers at t, on top of its walk. */
  rate(t: number): number;
  /** Extra ground covered by t. */
  gone(t: number): number;
  total: number;
  /**
   * How much of that the animals have stepped out for. As the clock begins to gather speed the
   * herd simply walks faster, to a little over twice its amble; past that its legs keep that
   * pace and the ground goes by under them, which is only ever seen from very high.
   */
  stepped(t: number): number;
  steppedInAll: number;
}
/** The most a herd's own legs add to its amble, units a second. */
const STEP_OUT = 1.2 * PACE;

/**
 * The clock gathers speed from `from` over `up` seconds, runs on until `until`, and settles over
 * `down` seconds, having carried the herd `total` further than it would have walked. Both ends
 * are eased, so the herd is never seen to start or stop.
 */
export function lapse(from: number, up: number, until: number, down: number, total: number): Lapse {
  const peak = total / (up / 2 + (until - from - up) + down / 2);
  const e = (u: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, u))) / 2;
  /** The area under an eased ramp of length `len`, `x` seconds in (and on at full rate after it). */
  const under = (x: number, len: number) => (x <= 0 ? 0 : x >= len ? x - len / 2 : x / 2 - (len / (2 * Math.PI)) * Math.sin((Math.PI * x) / len));
  const rate = (t: number) => peak * e((t - from) / up) * (1 - e((t - until) / down));
  // (what the legs have covered has no tidy sum: it is added up once, a hundredth of a second at a time)
  const DT = 0.01;
  const sums = [0];
  for (let t = from; t < until + down; t += DT) sums.push(sums[sums.length - 1] + Math.min(STEP_OUT, rate(t + DT / 2)) * DT);
  const stepped = (t: number) => {
    const x = Math.min(sums.length - 1, Math.max(0, (t - from) / DT));
    const i = Math.min(sums.length - 2, Math.floor(x));
    return sums[i] + (sums[i + 1] - sums[i]) * (x - i);
  };
  return {
    rate,
    gone: (t) => peak * (under(t - from, up) - under(t - until, down)),
    total,
    stepped,
    steppedInAll: sums[sums.length - 1],
  };
}

// ------------------------------------------------------------------ 3.1

const CUES1 = cuesFor('3.1', 1.0, [0.5, 0.5]);
const at1 = wordsOf('3.1', CUES1);
/** The shot runs on after its last word: the turn goes down the line. */
export const T31 = { cues: CUES1, seconds: saidBy('3.1', CUES1) + 3.9, at: at1 };
/** "…day after day, and the rest follow wherever those leaders go.": the herd's clock runs ahead (once the camera has begun to climb). */
export const LAPSE1 = lapse(at1(2, 0.38), 2.7, T31.seconds - 2.95, 2.6, 4200);
/** When the leaders begin to turn, and how far they have come by then since the shot began. */
export const TURN1 = at1(2, 0.5);
export const LEAD1 = PACE * TURN1 + LAPSE1.gone(TURN1);

// ------------------------------------------------------------------ 3.2

const CUES2 = cuesFor('3.2', 0.9, []);
const at2 = wordsOf('3.2', CUES2);
/** One sentence, and then the picture it is about: the whole line bending after its leaders. */
export const T32 = { cues: CUES2, seconds: saidBy('3.2', CUES2) + 6.2, at: at2 };
/** "…and let the herd walk itself.": the clock runs ahead again, once the camera is high. */
export const LAPSE2 = lapse(at2(0, 0.82), 2.6, T32.seconds - 3.1, 2.6, 3600);
/** "…steer the leaders…": when the leaders give way to the rider, and how far they have come by then. */
export const TURN2 = at2(0, 0.33);
export const LEAD2 = PACE * TURN2 + LAPSE2.gone(TURN2);

// ------------------------------------------------------------------ 3.3

const CUES3 = cuesFor('3.3', 0.9, []);
const at3 = wordsOf('3.3', CUES3);
/** It runs on a little after its words: the afternoon is still going. */
export const T33 = { cues: CUES3, seconds: saidBy('3.3', CUES3) + 3.0, at: at3 };
