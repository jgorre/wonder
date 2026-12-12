import type { SceneContext, Timeline, TouchHandle } from '../types';
import { h } from '../util';
import { createSlider } from './slider';

/**
 * Scrubber: the viewer drags through a process at their own speed, forwards and back.
 *
 * Give it a paused timeline (it sets the timeline's progress) or an onChange callback.
 */
export interface ScrubberOptions {
  x: number;
  y: number;
  w: number;
  timeline?: Timeline;
  onChange?(p: number): void;
  ticks?: { at: number; label: string }[];
  strings?: Partial<typeof defaults>;
}

const defaults = {
  hint: 'Drag',
  aria: 'Scrub through',
};

export function scrubber(ctx: SceneContext, o: ScrubberOptions): TouchHandle {
  const s = { ...defaults, ...o.strings };
  const apply = (p: number) => {
    o.timeline?.progress(p);
    o.onChange?.(p);
    hint.classList.toggle('used', p > 0);
  };
  const slider = createSlider(ctx.overlay, {
    x: o.x,
    y: o.y,
    w: o.w,
    value: 0,
    ariaLabel: s.aria,
    ticks: o.ticks,
    onInput: apply,
  });
  const hint = h('div', 'kit-hint', slider.el, s.hint);
  o.timeline?.pause(0);

  return {
    nudge: (dir) => slider.set(slider.get() + dir * 0.02),
    demo: (p) => slider.set(p),
    destroy: () => slider.destroy(),
  };
}
