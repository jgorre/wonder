import { gsap } from 'gsap';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { content } from '../content';
import { fromCard } from '../tile';
import { paint11, T11 } from './ch1/s11';
import { paint12, T12 } from './ch1/s12';
import { paint13, T13 } from './ch1/s13';
import { paint14, T14 } from './ch1/s14';
import { GUESS, guessed, paint15, T15, type GuessState } from './ch1/s15';
import { number16, paint16, T16 } from './ch1/s16';
import { lands, paint17, STATIONS, T17 } from './ch1/s17';
import { say } from './ch1/timing';

/** Chapter 1: Where does the answer come from? */
export const ch1: Record<string, Scene> = {
  // A chat on a dark canvas; the answer types itself out; the whole chat falls in to a glowing dot.
  '1.1': (ctx) => {
    const { paint, look } = ctx;
    look('house');
    ctx.ownLoop();
    // Entered from its card on the Question Wall, the card's chip is still going back into the dark: it finishes behind the chat.
    const chip = ctx.reducedMotion ? null : fromCard();
    paint(chip ? (c, f) => paint11(c, f, chip) : paint11, { seconds: T11().seconds, ambient: true });
    say(ctx, T11());
  },

  // The dot leaves the phone, crosses a globe and lands at a vast, low building. Lights inside.
  '1.2': (ctx) => {
    const { paint, cut, look } = ctx;
    look('house');
    cut();
    ctx.ownLoop();
    paint(paint12, { seconds: T12().seconds, ambient: true });
    say(ctx, T12());
  },

  // Continuous zoom: building -> row after row -> one rack -> one computer -> one chip.
  '1.3': (ctx) => {
    const { paint, cut, look } = ctx;
    look('house');
    cut();
    ctx.ownLoop();
    paint(paint13, { seconds: T13().seconds, ambient: true });
    say(ctx, T13());
  },

  // The chip turns slowly. Its surface starts to shimmer with switches.
  '1.4': (ctx) => {
    const { paint, cut, look } = ctx;
    look('house');
    cut();
    // (its switches flick on the film's clock: they never stop)
    ctx.ownLoop();
    paint(paint14, { seconds: T14().seconds, ambient: true });
    say(ctx, T14());
  },

  // Guess-then-reveal: a plain, even line of light from 1 billion to 750 billion.
  '1.5': (ctx) => {
    const { shot, tl } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    ctx.cut();
    // (the chip goes on switching on the film's clock, before the guess and after it)
    ctx.ownLoop();
    const { min, max, answer, answerText } = shot.touch;
    const where = (n: number) => (n - min) / (max - min);
    const state: GuessState = { pos: 0.5, answer: where(answer), reveal: 0 };
    guessed.revealed = false;
    const T = T15();
    ctx.paint((c, f) => paint15(c, f, state), { seconds: T.seconds, ambient: true });
    say(ctx, T);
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
      // (what to do is said by the player's hint, so nothing is written where the guess will be)
      strings: { prompt: '' },
      // (the two ends of the line, as the script gives them)
      ticks: [
        { value: min, label: '1 billion' },
        { value: max, label: '750 billion' },
      ],
      onGuess: (n) => {
        state.pos = where(n);
        ctx.repaint();
      },
      onReveal: () => {
        guessed.revealed = true;
        if (ctx.reducedMotion) {
          // reduced motion: the answer is simply there, with no burst of light
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { reveal: 1, duration: 2.6, ease: 'none', onUpdate: ctx.repaint }));
      },
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: T.line[1] - T.line[0], ease: 'power1.out' }, T.line[0]);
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

  // The number counts up. Switches pour out of the chip and fill a world map, densely.
  '1.6': (ctx) => {
    ctx.look('house');
    ctx.ownLoop();
    ctx.paint(paint16, { seconds: T16().seconds, ambient: true });
    say(ctx, T16());
    const guess = content.chapters[0].shots[4].touch;
    if (guess?.kind === 'guess-reveal') number16(ctx, guess.answer);
  },

  // The chip splits into a chain of five stations, which become the chapter markers.
  '1.7': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.ownLoop();
    // where the markers are depends on the window: ask once per size, not once per frame
    let seen = '';
    let anchors: { x: number; y: number }[] = [];
    ctx.paint(
      (c, f) =>
        paint17(c, f, () => {
          const key = `${window.innerWidth}x${window.innerHeight}`;
          if (key !== seen) {
            seen = key;
            anchors = STATIONS.map((i) => ctx.chapterAnchor(i));
          }
          return anchors;
        }),
      { seconds: T17().seconds, ambient: true },
    );
    say(ctx, T17());
    STATIONS.forEach((chapter, i) => ctx.lightChapter(chapter, lands(i)));
  },
};
