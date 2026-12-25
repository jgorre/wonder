import { gsap } from 'gsap';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { shot } from './kit';
import { viewer } from './ch1/field';
import { paint11, T11 } from './ch1/s11';
import { paint12, T12 } from './ch1/s12';
import { paint13, T13 } from './ch1/s13';
import { paint14, T14 } from './ch1/s14';
import { GUESS, LINE, paint15, T15, type GuessState } from './ch1/s15';
import { paint16, T16 } from './ch1/s16';
import { paint17, T17 } from './ch1/s17';

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck lands in the app; the question goes out from it: where is it?
  '1.1': shot(T11, paint11),

  // Not in a vault, not a pile of cash with your name on it. What is left: a promise.
  '1.2': shot(T12, paint12),

  // The bank's promise to you, whenever you ask; on the bank's side, something it owes.
  '1.3': shot(T13, paint13),

  // The pile of cash everyone pictures behind the promises; then all the money in a country.
  '1.4': shot(T14, paint14),

  // Guess-then-reveal: what share of all the money is cash, from 0% to 100%.
  '1.5': (ctx) => {
    const touch = ctx.shot.touch;
    if (touch?.kind !== 'guess-reveal') throw new Error('1.5 is the guess');
    ctx.look('house');
    ctx.ownLoop();
    const { min, max, answer, answerText } = touch;
    const state: GuessState = { pos: 0.5, touched: false, reveal: 0 };
    viewer.guess = null;
    ctx.paint((c, f) => paint15(c, f, state), { seconds: T15.seconds, ambient: true });
    T15.cues.forEach((at, i) => ctx.cue(i, at));
    const handle = guessReveal(ctx, {
      x: GUESS.x,
      y: GUESS.y,
      w: GUESS.w,
      rows: GUESS.rows,
      min,
      max,
      scale: 'linear',
      answer,
      answerText,
      format: (n) => `${Math.round(n)}%`,
      // (what to do is said by the player's hint, so nothing is written where the guess will be)
      strings: { prompt: '' },
      // (the two ends of the line, as the script gives them)
      ticks: [
        { value: min, label: '0%' },
        { value: max, label: '100%' },
      ],
      onGuess: (n) => {
        state.touched = true;
        state.pos = (n - min) / (max - min);
        ctx.repaint();
      },
      onReveal: (n) => {
        viewer.guess = n;
        if (ctx.reducedMotion) {
          // reduced motion: the answer is simply there, with no burst of light
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { reveal: 1, duration: 2.6, ease: 'none', onUpdate: ctx.repaint }));
      },
    });
    ctx.tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: LINE[1] - LINE[0], ease: 'power1.out' }, LINE[0]);
    ctx.touch({
      ...handle,
      // the answer has arrived and its light has settled: nothing left to watch
      ready: () => state.reveal >= 1,
      demo: (p) => {
        handle.demo(p);
        // a photograph of the answer shows it settled
        gsap.getTweensOf(state).forEach((tween) => tween.progress(1));
        ctx.repaint();
      },
    });
  },

  // The answer on the same field: three columns of gold, and everything else numbers.
  '1.6': shot(T16, paint16),

  // Only the sliver was printed; the rest goes dark: where did it come from?
  '1.7': shot(T17, paint17),
};
