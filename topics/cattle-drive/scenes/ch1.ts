import { gsap } from 'gsap';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { paint11, T11 } from './ch1/s11';
import { paint12, T12 } from './ch1/s12';
import { paint13, T13 } from './ch1/s13';
import { GUESS, paint14, T14, type GuessState } from './ch1/s14';
import { paint15, T15 } from './ch1/s15';
import { paint16, T16 } from './ch1/s16';
import { paint17, rehearse17, T17 } from './ch1/s17';
import { say } from './ch1/timing';
import { warmDrive } from './ch2/drive';

/** Chapter 1: The gap. */
export const ch1: Record<string, Scene> = {
  // A mass of longhorns walking against the sun; a few riders at its edges.
  '1.1': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    ctx.paint(paint11, { seconds: T11.seconds, ambient: true });
    say(ctx, T11.cues);
  },

  // The map: Texas fills with cattle; the cities of the north light up.
  '1.2': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    ctx.paint(paint12, { seconds: T12.seconds, ambient: true });
    say(ctx, T12.cues);
  },

  // The railroad stops in Kansas. One steer in Texas: about $2.
  '1.3': (ctx) => {
    ctx.look('house');
    ctx.paint(paint13, { seconds: T13.seconds, ambient: true });
    say(ctx, T13.cues);
  },

  // Guess-then-reveal: what is the same steer worth up north?
  '1.4': (ctx) => {
    const { shot, tl } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    ctx.cut();
    const { min, max, answer, answerText } = shot.touch;
    // (an even scale, $1 to $50: Jordan, 2026-12-17)
    const where = (n: number) => (n - min) / (max - min);
    const state: GuessState = { pos: 0.5, answer: where(answer), reveal: 0 };
    // (while the viewer is choosing a number, get the herd of 1.7 ready: a tenth of a second's work, not seen here;
    // and begin on Chapter 2's, a few milliseconds at a time)
    rehearse17();
    warmDrive();
    ctx.paint((c, f) => paint14(c, f, state), { seconds: T14.seconds, ambient: true });
    say(ctx, T14.cues);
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
      format: (n) => '$' + Math.round(n),
      // (what to do is said by the player's hint, so nothing is written where the guess will be)
      strings: { prompt: '' },
      ticks: [1, 10, 20, 30, 40, 50].map((value) => ({ value, label: '$' + value })),
      onGuess: (n) => {
        state.pos = where(n);
        ctx.repaint();
      },
      onReveal: () => {
        if (ctx.reducedMotion) {
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { reveal: 1, duration: 2.2, ease: 'none', onUpdate: ctx.repaint }));
      },
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: T14.line[1] - T14.line[0], ease: 'power1.out' }, T14.line[0]);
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

  // The answer: the two steers, level, side by side. $2 and $40 or more; one coin and twenty.
  '1.5': (ctx) => {
    ctx.look('house');
    ctx.paint(paint15, { seconds: T15.seconds, ambient: true });
    say(ctx, T15.cues);
  },

  // The map again: the trail draws itself to the end of the track; the herd sets out.
  '1.6': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    ctx.cut();
    ctx.paint(paint16, { seconds: T16.seconds, ambient: true });
    say(ctx, T16.cues);
  },

  // The herd on the trail, side-on; then the camera rises until it is a shape on the land.
  '1.7': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    rehearse17();
    ctx.paint(paint17, { seconds: T17.seconds, ambient: true });
    say(ctx, T17.cues);
  },
};
