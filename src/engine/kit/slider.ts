import { clamp, h } from '../util';

/**
 * The one slider every draggable moment is built on (guess-then-reveal, scrubber, zoom,
 * and bespoke moments such as "shrink the light"). Value is always 0..1; callers map it
 * to whatever they mean (a log scale, a timeline, a zoom level).
 *
 * It never takes the left/right arrow keys: those always navigate. The engine sends
 * up/down to the moment instead.
 */
export interface SliderOptions {
  /** Stage coordinates of the left end of the track, and its width. */
  x: number;
  y: number;
  w: number;
  value?: number;
  ariaLabel: string;
  /** Labels under the track, `at` in 0..1. */
  ticks?: { at: number; label: string }[];
  onInput(value: number): void;
  onRelease?(value: number): void;
}

export interface Slider {
  el: HTMLElement;
  get(): number;
  /** Set the value. Fires onInput unless `silent`. */
  set(value: number, silent?: boolean): void;
  lock(): void;
  locked(): boolean;
  /** Add a marker line on the track (e.g. "your guess"). */
  mark(at: number, label: string, cls?: string): HTMLElement;
  destroy(): void;
}

export function createSlider(parent: HTMLElement, o: SliderOptions): Slider {
  let value = clamp(o.value ?? 0);
  let isLocked = false;
  let dragging = false;

  const el = h('div', 'kit-slider', parent);
  el.style.left = `${o.x}px`;
  el.style.top = `${o.y}px`;
  el.style.width = `${o.w}px`;
  el.dataset.interactive = '';
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', o.ariaLabel);
  el.setAttribute('aria-valuemin', '0');
  el.setAttribute('aria-valuemax', '100');

  const track = h('div', 'kit-slider-track', el);
  const fill = h('div', 'kit-slider-fill', track);
  const handle = h('div', 'kit-slider-handle', track);
  for (const t of o.ticks ?? []) {
    const tick = h('div', 'kit-slider-tick', track);
    tick.style.left = `${t.at * 100}%`;
    h('span', '', tick, t.label);
  }

  const render = () => {
    fill.style.width = `${value * 100}%`;
    handle.style.left = `${value * 100}%`;
    el.setAttribute('aria-valuenow', String(Math.round(value * 100)));
  };

  const fromPointer = (e: PointerEvent) => {
    const r = track.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width);
  };
  const set = (v: number, silent = false) => {
    v = clamp(v);
    if (v === value && !silent) return;
    value = v;
    render();
    if (!silent) o.onInput(value);
  };

  el.addEventListener('pointerdown', (e) => {
    if (isLocked) return;
    dragging = true;
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    set(fromPointer(e));
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (dragging && !isLocked) set(fromPointer(e));
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('dragging');
    o.onRelease?.(value);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  render();

  return {
    el,
    get: () => value,
    set,
    lock: () => {
      isLocked = true;
      dragging = false;
      el.classList.add('locked');
      el.classList.remove('dragging');
    },
    locked: () => isLocked,
    mark: (at, label, cls = '') => {
      const mark = h('div', `kit-slider-mark ${cls}`, track);
      mark.style.left = `${clamp(at) * 100}%`;
      h('span', '', mark, label);
      return mark;
    },
    destroy: () => el.remove(),
  };
}
