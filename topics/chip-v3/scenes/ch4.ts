import { createSlider } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { paint41, T41 } from './ch4/s41';
import { paint42, T42 } from './ch4/s42';
import { paint43, paint44, shrinkState, T43, T44 } from './ch4/s43';
import { paint45, T45 } from './ch4/s45';
import { paint46, paint47, T46, T47 } from './ch4/s46';
import { paint48, T48 } from './ch4/s48';
import { paint49, T49 } from './ch4/s49';
import { paint410, paint411, paint412, T410, T411, T412 } from './ch4/s410';
import { shot } from './kit';

/** Chapter 4: The machine */
export const ch4: Record<string, Scene> = {
  // The blueprint separates into thin glowing sheets. One lifts out and hardens into a gleaming plate.
  '4.1': shot(T41, paint41, { ownLoop: true }),
  // Coat, expose, rinse: the pattern stands in the coating.
  '4.2': shot(T42, paint42, { ownLoop: true }),
  // A wide, lazy wave tries to print the pattern: the lines come out as soft blobs.
  '4.3': shot(T43, paint43, { cut: true, ownLoop: true }),
  // Bespoke touch moment: drag the light from 436 nm down to 13.5 nm.
  '4.4': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.ownLoop();
    const state = shrinkState();
    ctx.paint((c, f) => paint44(c, f, state), { seconds: T44.seconds, ambient: true });
    T44.cues.forEach((at, i) => ctx.cue(i, at));
    const slider = createSlider(ctx.overlay, {
      x: 300,
      y: 560,
      w: 1000,
      value: 0,
      ariaLabel: 'Wavelength of the light',
      ticks: [
        { at: 0, label: '436 nm' },
        { at: 1, label: '13.5 nm' },
      ],
      onInput: (v) => {
        // at the short end the slider locks: this is as far as the story goes
        if (v >= 0.985) {
          slider.set(1, true);
          slider.lock();
          state.v = 1;
          state.done = true;
        } else state.v = v;
        ctx.repaint();
      },
    });
    ctx.touch({
      hint: 'Drag to shrink the light',
      ready: () => slider.locked(),
      nudge: (dir) => {
        if (!slider.locked()) slider.set(slider.get() + dir * 0.04);
      },
      demo: (p) => {
        if (!slider.locked()) slider.set(p);
        state.shown = state.v;
        state.lock = state.done ? 1 : 0;
        ctx.repaint();
      },
      destroy: () => slider.destroy(),
    });
  },
  // Darkness, held for a beat (never longer than 1.5 seconds). A thin stream appears.
  '4.5': shot(T45, paint45, { cut: true, ownLoop: true }),
  // Slow motion: droplet, flatten, flash. Then speed it up.
  '4.6': shot(T46, paint46, { cut: true, ownLoop: true }),
  // The flashes blur into a single steady glow.
  '4.7': shot(T47, paint47, { cut: true, ownLoop: true }),
  // The glow zigzags between curved mirrors, strikes the mask, and lands on the coated wafer.
  '4.8': shot(T48, paint48, { cut: true, ownLoop: true }),
  // One mirror grows until it covers a map of Germany. A tiny marker shows the tallest bump.
  '4.9': shot(T49, paint49, { ownLoop: true }),
  // Pull out to reveal the whole machine. It folds into crates that load into a line of aircraft.
  '4.10': shot(T410, paint410, { ownLoop: true }),
  // The machine separates into three glowing parts that click back together.
  '4.11': shot(T411, paint411, { cut: true, ownLoop: true }),
  // A price tag swings onto the machine. A pile of money slides toward it.
  '4.12': shot(T412, paint412, { ownLoop: true }),
};
