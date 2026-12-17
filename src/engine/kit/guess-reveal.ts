import { gsap } from 'gsap';
import type { SceneContext, TouchHandle } from '../types';
import { bigNumberWords, clamp, h } from '../util';
import { createSlider } from './slider';

/**
 * Guess-then-reveal on a slider: logarithmic unless the topic asks for a plain, even scale.
 *
 * The viewer drags to a guess and locks it in; the answer is then revealed on the same
 * scale, with a line left where the guess landed. There is no right or wrong, no score:
 * the point is to commit to a number before seeing the real one. Once the answer has landed
 * and had a moment to be taken in, the story carries on by itself (`advance`): locking in is
 * the viewer's last press on this shot.
 */
export interface GuessRevealOptions {
  x: number;
  y: number;
  w: number;
  min: number;
  max: number;
  /** How the numbers are laid along the line. 'log' (the default) for a guess across many sizes of number; 'linear' for a short, everyday range. */
  scale?: 'log' | 'linear';
  answer: number;
  /** The reveal as it should be written, e.g. "336,000,000,000." */
  answerText: string;
  /** Tick labels on the scale. */
  ticks: { value: number; label: string }[];
  /** Where the slider and the button sit, in stage units below the top of the moment's box. */
  rows?: { slider: number; button: number };
  /** How a guess is written while dragging. Default: "32 million". */
  format?: (n: number) => string;
  strings?: Partial<typeof defaults>;
  onGuess?(n: number): void;
  onReveal?(guess: number): void;
}

/** Seconds the answer stays beside the guess, once it has arrived, before the story moves on. */
const TAKE_IN = 1.4;

const defaults = {
  /** What to do: shown by the player as the moment's hint, with the way to skip it. */
  hint: 'Drag to guess',
  /** Written where the guess will be, before there is one. Empty for nothing. */
  prompt: 'Drag to guess',
  commit: 'Lock in my guess',
  yourGuess: 'your guess',
  aria: 'Your guess',
};

export function guessReveal(ctx: SceneContext, o: GuessRevealOptions): TouchHandle {
  const s = { ...defaults, ...o.strings };
  const format = o.format ?? bigNumberWords;
  const rows = o.rows ?? { slider: 150, button: 250 };
  const linear = o.scale === 'linear';
  const lo = linear ? o.min : Math.log10(o.min);
  const hi = linear ? o.max : Math.log10(o.max);
  const toValue = (v: number) => (linear ? lo + v * (hi - lo) : 10 ** (lo + v * (hi - lo)));
  const toPos = (n: number) => clamp(((linear ? n : Math.log10(n)) - lo) / (hi - lo));

  let guessed = false;
  let revealed = false;
  /** The answer has arrived and been on screen long enough to take in, next to the guess. */
  let landed = false;

  const box = h('div', 'kit-guess', ctx.overlay);
  box.style.left = `${o.x}px`;
  box.style.top = `${o.y}px`;
  box.style.width = `${o.w}px`;

  const readout = h('div', 'kit-guess-readout', box, s.prompt);
  const answer = h('div', 'kit-guess-answer', box, o.answerText);
  gsap.set(answer, { autoAlpha: 0 });

  const slider = createSlider(box, {
    x: 0,
    y: rows.slider,
    w: o.w,
    value: 0.5,
    ariaLabel: s.aria,
    ticks: o.ticks.map((t) => ({ at: toPos(t.value), label: t.label })),
    onInput: (v) => {
      guessed = true;
      readout.textContent = format(toValue(v));
      readout.classList.add('has-guess');
      button.disabled = false;
      box.classList.add('has-guess');
      o.onGuess?.(toValue(v));
    },
  });

  const button = h('button', 'kit-button', box, s.commit);
  button.style.top = `${rows.button}px`;
  button.disabled = true;
  button.addEventListener('click', () => {
    button.blur();
    reveal();
  });

  function reveal(): boolean {
    if (!guessed || revealed) return false;
    revealed = true;
    const guess = toValue(slider.get());
    slider.lock();
    button.disabled = true;
    box.classList.add('revealed');
    // the guess is written on its own mark, so the readout can step aside for the answer
    const guessMark = slider.mark(slider.get(), `${s.yourGuess}: ${format(guess)}`, 'guess');
    const answerMark = slider.mark(toPos(o.answer), '', 'answer');
    if (linear) {
      // (on an even scale a good guess lands right beside the answer: its label steps aside, so the answer's light does not cut through it)
      const label = guessMark.firstElementChild as HTMLElement;
      const apart = (slider.get() - toPos(o.answer)) * o.w;
      const aside = Math.max(0, label.offsetWidth / 2 + 16 - Math.abs(apart));
      if (aside > 0) label.style.transform = `translateX(calc(-50% ${apart > 0 ? '+' : '-'} ${aside}px))`;
    }
    readout.textContent = `${s.yourGuess}: ${format(guess)}`;
    readout.classList.add('settled');
    ctx.run(() => {
      gsap.to(button, { autoAlpha: 0, duration: 0.2 });
      gsap.from(guessMark, { autoAlpha: 0, duration: 0.3 });
      gsap.from(answerMark, { autoAlpha: 0, scaleY: 0, duration: 0.5, delay: 0.3, ease: 'back.out(2)' });
      gsap.fromTo(
        answer,
        { autoAlpha: 0, scale: 0.8 },
        { autoAlpha: 1, scale: 1, duration: 0.7, delay: 0.5, ease: 'power3.out' },
      );
      gsap.delayedCall(0.5 + 0.7 + TAKE_IN, () => {
        landed = true;
      });
    });
    o.onReveal?.(guess);
    return true;
  }

  return {
    hint: s.hint,
    advance: true,
    landed: () => landed,
    settled: () => revealed,
    ready: () => landed,
    nudge: (dir) => {
      if (slider.locked()) return;
      // (on an even scale a press moves by whole numbers, so the number shown always changes)
      if (linear) slider.set(toPos(Math.round(toValue(slider.get())) + dir * Math.max(1, Math.round((hi - lo) / 50))));
      else slider.set(slider.get() + dir * 0.02);
    },
    commit: reveal,
    demo: (p) => {
      if (revealed) return;
      if (p > 0) slider.set(0.32 + 0.3 * p);
      if (p >= 1) {
        reveal();
        landed = true;
        gsap.getTweensOf([answer, button]).forEach((t) => t.progress(1));
        box.querySelectorAll('.kit-slider-mark').forEach((mk) => gsap.getTweensOf(mk).forEach((t) => t.progress(1)));
      }
    },
    destroy: () => {
      slider.destroy();
      box.remove();
    },
  };
}
