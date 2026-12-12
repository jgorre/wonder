import { el, g, rect } from '../svg';
import { STAGE_H, STAGE_W, type SceneContext, type TouchHandle } from '../types';
import { clamp, h, unlerp } from '../util';
import { createSlider } from './slider';

/**
 * Zoom: a stack of nested levels (outermost first), each drawn in its own 1600x900 frame.
 * Every level says where the next one sits inside it (its "portal"). One number, the zoom
 * value, moves the camera through the whole stack: 0 shows level 0 full-frame, 1 shows
 * level 1 full-frame, 1.5 is halfway into level 2, and so on.
 *
 * The stack is plain geometry and can be driven by a timeline (an automatic zoom) or by
 * the viewer through `zoom()` below. Both are the same picture, which is what lets a
 * topic zoom in early on and let the viewer zoom back out later.
 */
export interface ZoomLevel {
  name: string;
  draw(group: SVGGElement): void;
  /** Where the next level's frame sits inside this one (16:9, so only x, y and width). */
  portal?: { x: number; y: number; w: number };
}

export interface ZoomStack {
  el: SVGGElement;
  levels: ZoomLevel[];
  set(z: number): void;
  get(): number;
}

interface Affine {
  s: number;
  x: number;
  y: number;
}
const after = (a: Affine, b: Affine): Affine => ({ s: a.s * b.s, x: a.s * b.x + a.x, y: a.s * b.y + a.y });

let stackCount = 0;

export function createZoomStack(parent: Element, levels: ZoomLevel[]): ZoomStack {
  const root = g(parent, { cls: 'zoom-stack' });
  const id = `zoom-clip-${stackCount++}`;
  const clip = el(root, 'clipPath', { id });
  rect(clip, 0, 0, STAGE_W, STAGE_H);

  const groups = levels.map((level) => {
    const outer = g(root, { cls: 'zoom-level' });
    const inner = g(outer, { 'clip-path': `url(#${id})` });
    rect(inner, 0, 0, STAGE_W, STAGE_H, { cls: 'zoom-bg' });
    level.draw(inner);
    return outer;
  });

  // Level i+1 -> level i coordinates.
  const into = levels.map((l) => {
    const p = l.portal ?? { x: 0, y: 0, w: STAGE_W };
    return { s: p.w / STAGE_W, x: p.x, y: p.y };
  });
  const outOf = into.map((t) => ({ s: 1 / t.s, x: -t.x / t.s, y: -t.y / t.s }));

  let z = 0;
  const set = (value: number) => {
    z = clamp(value, 0, levels.length - 1);
    const j = Math.min(Math.floor(z), levels.length - 2);
    const f = z - j;
    const t = into[j];
    // Camera inside level j: scale grows geometrically, and the view slides toward the portal.
    const S = t.s ** -f;
    const fixedX = t.x / (1 - t.s);
    const fixedY = t.y / (1 - t.s);
    const m: Affine[] = [];
    m[j] = { s: S, x: -fixedX * (S - 1), y: -fixedY * (S - 1) };
    for (let i = j + 1; i < levels.length; i++) m[i] = after(m[i - 1], into[i - 1]);
    for (let i = j - 1; i >= 0; i--) m[i] = after(m[i + 1], outOf[i]);

    groups.forEach((group, i) => {
      const opacity = i === j ? 1 : i === j + 1 ? unlerp(0.15, 0.6, f) : 0;
      group.setAttribute('transform', `matrix(${m[i].s} 0 0 ${m[i].s} ${m[i].x} ${m[i].y})`);
      group.style.opacity = String(opacity);
      group.style.display = opacity > 0 ? '' : 'none';
    });
  };
  set(0);

  return { el: root, levels, set, get: () => z };
}

// ---------------------------------------------------------------- the touch moment

export interface ZoomOptions {
  stack: ZoomStack;
  /** Zoom value where the viewer starts, and where the moment ends. */
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  strings?: Partial<typeof defaults>;
  onChange?(z: number): void;
  /** Called once, the first time the viewer reaches the end. */
  onEnd?(): void;
}

const defaults = {
  hint: 'Scroll or drag',
  aria: 'Zoom',
};

export function zoom(ctx: SceneContext, o: ZoomOptions): TouchHandle {
  const s = { ...defaults, ...o.strings };
  let ended = false;
  const span = o.to - o.from;

  const apply = (v: number) => {
    const z = o.from + span * v;
    o.stack.set(z);
    o.onChange?.(z);
    hint.classList.toggle('used', v > 0);
    if (v >= 0.999 && !ended) {
      ended = true;
      o.onEnd?.();
    }
  };

  const lo = Math.min(o.from, o.to);
  const ticks = o.stack.levels
    .map((level, i) => ({ at: (i - o.from) / span, label: level.name }))
    .filter((_, i) => i >= lo - 0.001 && i <= lo + Math.abs(span) + 0.001);

  const slider = createSlider(ctx.overlay, {
    x: o.x,
    y: o.y,
    w: o.w,
    value: 0,
    ariaLabel: s.aria,
    ticks,
    onInput: apply,
  });
  slider.el.classList.add('backed'); // the picture runs underneath, so the control gets a panel
  const hint = h('div', 'kit-hint', slider.el, s.hint);
  o.stack.set(o.from);

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // Scrolling down pulls the camera back, as on a map.
    const dir = span < 0 ? 1 : -1;
    slider.set(slider.get() + dir * e.deltaY * 0.0012);
  };
  window.addEventListener('wheel', onWheel, { passive: false });

  return {
    nudge: (dir) => slider.set(slider.get() + dir * 0.04),
    demo: (p) => slider.set(p),
    destroy: () => {
      window.removeEventListener('wheel', onWheel);
      slider.destroy();
    },
  };
}
