import type { SceneContext, Timeline, TouchHandle } from '../types';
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
  o.timeline?.pause(0);

  return {
    hint: s.hint,
    // dragged all the way through: there is nothing left to see
    ready: () => slider.get() >= 0.985,
    nudge: (dir) => slider.set(slider.get() + dir * 0.02),
    demo: (p) => slider.set(p),
    destroy: () => slider.destroy(),
  };
}
