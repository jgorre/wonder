/**
 * Captions: how a shot's words reach the viewer.
 *
 *   'flow'   The original pacing, and the default: the caption grows sentence by sentence
 *            while the picture moves. This is the mode the narrator speaks over (player.ts):
 *            each sentence is said at the moment its caption appears.
 *   'beats'  One sentence per beat. Only one sentence is ever on screen, always in the same
 *            spot. It arrives whole, stays for as long as it takes to read, and leaves; only
 *            then does the picture make its move. It did not test well (it roughly doubles a
 *            chapter's length); it is kept, without a voice, so the two can still be compared.
 *
 * A shot plays in beats only if its scene has been timed for them (`ctx.beats(...)`); shots
 * that have not been produced yet keep the flow captions whatever the switch says.
 *
 * Switch: open the page with `?captions=new` for beats (`?captions=old` for flow).
 */
import { splitSentences } from './util';

export type CaptionMode = 'beats' | 'flow';

let mode: CaptionMode = 'flow';
export const captionMode = (): CaptionMode => mode;
export function setCaptionMode(next: CaptionMode) {
  mode = next;
}

/** The rhythm of a beat, in seconds. */
export const BEAT = {
  /** A sentence arrives whole, on a soft fade. */
  in: 0.4,
  /** It leaves on a quicker one. */
  out: 0.3,
  /** A breath between a sentence going and the picture making its move. */
  breath: 0.15,
  /** No sentence is up for less than this, however short. */
  floor: 1.6,
  /** Reading pace: a moment to find the sentence, then this long for each word (200 words a minute). */
  find: 0.6,
  word: 0.3,
};

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** How long a sentence stays up once it has arrived: long enough to read it without hurry. */
export function holdTime(sentence: string): number {
  return Math.max(BEAT.floor, BEAT.find + BEAT.word * wordCount(sentence));
}

/** One sentence's time on screen: it starts to arrive at `at` and starts to leave at `until`. */
export interface Beat {
  at: number;
  until: number;
}

/**
 * Lay a shot out as beats: sentences and motions, one after the other, never together.
 *
 *   const b = beatScript(words);
 *   b.say();                    // the first sentence: arrives, is read, leaves
 *   const fly = b.move(1.6);    // then something moves for 1.6 s; `fly` is when it starts
 *   b.say();                    // the next sentence
 *   const land = b.move(3);
 *   const seconds = b.now;      // the shot's length
 *
 * Every sentence must be said; the order is the order of the words.
 */
export function beatScript(words: string) {
  const sentences = splitSentences(words);
  const beats: Beat[] = [];
  let t = 0;
  return {
    beats,
    /** The next sentence. Returns the moment it has gone and the stage is free again. */
    say(): number {
      const sentence = sentences[beats.length];
      if (sentence === undefined) throw new Error('beatScript: more sentences said than the words have');
      const at = t;
      const until = at + BEAT.in + holdTime(sentence);
      beats.push({ at, until });
      t = until + BEAT.out + BEAT.breath;
      return t;
    },
    /** A motion (or a pause) of this many seconds. Returns the moment it starts. */
    move(seconds: number): number {
      const at = t;
      t += seconds;
      return at;
    },
    /** Where the script has got to: after the last thing laid out. */
    get now(): number {
      return t;
    },
  };
}
