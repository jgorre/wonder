import { gsap } from 'gsap';
import { houseShot } from '../../../src/engine/house-kit';
import { guessReveal, scrubber } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { withCommas } from '../../../src/engine/util';
import {
  GUESS,
  paint31,
  paint32,
  paint33,
  paint34,
  paint35,
  paint36,
  paint37,
  paint38,
  paint39,
  T31,
  T32,
  T33,
  T34,
  T35,
  T36,
  T37,
  T38,
  T39,
  type GuessState,
  type RiseState,
} from './ch3/shots';

/** Chapter 3: The bottle */
export const ch3: Record<string, Scene> = {
  // A single glass bottle in soft light, still and clear, its cap catching a highlight.
  '3.1': houseShot(T31, paint31),
  // The cap lifts. Bubbles stream up through the drink.
  '3.2': houseShot(T32, paint32, { cut: true }),
  // The bottle's outline turns into the magma chamber: the same glowing drink, still and clear, deep under the mountain.
  '3.3': houseShot(T33, paint33, { cut: true }),
  // Touch moment (kit: scrubber): the viewer drags the magma upward through the rock. Bubbles appear and grow. It stops short of the surface.
  '3.4': (ctx) => {
    ctx.look('house');
    ctx.cut();
    const state: RiseState = { p: 0 };
    ctx.paint((c, f) => paint34(c, f, state), { seconds: T34.seconds, ambient: true });
    T34.cues.forEach((at, i) => ctx.cue(i, at));
    ctx.touch(
      scrubber(ctx, {
        x: 400,
        y: 572,
        w: 800,
        onChange: (p) => {
          state.p = p;
          ctx.repaint();
        },
        // (the shot's label, "DRAG TO RISE", is the hint the player shows)
        strings: { hint: 'Drag to rise', aria: 'Bring the magma up' },
      }),
    );
  },
  // A slow loop: the magma climbs, bubbles swell, the climb quickens.
  '3.5': houseShot(T35, paint35, { cut: true }),
  // One bucket, glowing, alone on the dark canvas.
  '3.6': houseShot(T36, paint36),
  // Touch moment (kit: guess-then-reveal): a plain linear slider of buckets, from 1 to 1,000.
  '3.7': (ctx) => {
    const { shot } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    ctx.cut();
    const { min, max, answer, answerText } = shot.touch;
    const state: GuessState = { n: 1, answer, reveal: 0 };
    ctx.paint((c, f) => paint37(c, f, state), { seconds: T37.seconds, ambient: true });
    T37.cues.forEach((at, i) => ctx.cue(i, at));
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
      format: (n) => withCommas(Math.round(n)),
      // (what to do is said by the player's hint, so nothing is written where the guess will be)
      strings: { prompt: '' },
      // (the two ends of the line, as the script's label gives them)
      ticks: [
        { value: min, label: '1' },
        { value: max, label: '1,000' },
      ],
      onGuess: (n) => {
        state.n = Math.round(n);
        ctx.repaint();
      },
      onReveal: () => {
        if (ctx.reducedMotion) {
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { reveal: 1, duration: 2.4, ease: 'none', onUpdate: ctx.repaint }));
      },
    });
    ctx.tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: 0.9, ease: 'power1.out' }, 1.1);
    ctx.touch({
      ...handle,
      // the answer has arrived and its light has settled: nothing left to watch
      ready: () => state.reveal >= 1,
      demo: (p) => {
        handle.demo(p);
        gsap.getTweensOf(state).forEach((tween) => tween.progress(1));
        ctx.repaint();
      },
    });
  },
  // Buckets fill outward from the first, row by row, until 670 stand in a wide field of soft light.
  '3.8': houseShot(T38, paint38, { cut: true }),
  // A low, wide mountain silhouette with a calm river of light running down its side.
  '3.9': houseShot(T39, paint39),
};
