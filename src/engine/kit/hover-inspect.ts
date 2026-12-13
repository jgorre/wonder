import { gsap } from 'gsap';
import type { SceneContext, TouchHandle } from '../types';
import { h, mdLite } from '../util';

/**
 * Hover-to-inspect.
 *
 * The scene draws things; this makes some of them inspectable. Pointing at a target (or
 * tapping it, or stepping with up/down) lights it and shows its text in a card. The card
 * stays on the last item so reading is never interrupted by a wandering pointer.
 */
export interface HoverInspectOptions {
  /** One entry per item: the elements that trigger it and its markdown-lite text. */
  items: { els: Element[]; md: string }[];
  /** Where the card sits, in stage coordinates. */
  card: { x: number; y: number; w: number };
  strings?: Partial<typeof defaults>;
  onInspect?(index: number): void;
}

const defaults = {
  hint: 'Point at a lit cell',
};

export function hoverInspect(ctx: SceneContext, o: HoverInspectOptions): TouchHandle {
  const s = { ...defaults, ...o.strings };
  let active = -1;
  const seen = new Set<number>();

  const card = h('div', 'kit-card', ctx.overlay);
  card.style.left = `${o.card.x}px`;
  card.style.top = `${o.card.y}px`;
  card.style.width = `${o.card.w}px`;
  const body = h('div', 'kit-card-body is-hint', card, s.hint);

  const show = (i: number) => {
    if (i === active) return;
    if (active >= 0) for (const e of o.items[active].els) e.classList.remove('is-active');
    active = i;
    seen.add(i);
    const item = o.items[i];
    for (const e of item.els) e.classList.add('is-active', 'is-seen');
    body.classList.remove('is-hint');
    body.innerHTML = mdLite(item.md);
    ctx.run(() => gsap.fromTo(body, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, overwrite: true }));
    o.onInspect?.(i);
  };

  const off: (() => void)[] = [];
  o.items.forEach((item, i) => {
    for (const e of item.els) {
      e.setAttribute('data-interactive', '');
      e.classList.add('kit-target');
      const enter = () => show(i);
      e.addEventListener('pointerenter', enter);
      e.addEventListener('pointerdown', enter);
      off.push(() => {
        e.removeEventListener('pointerenter', enter);
        e.removeEventListener('pointerdown', enter);
      });
    }
  });

  return {
    hint: s.hint,
    // every item looked at: there is nothing left to find
    ready: () => seen.size >= o.items.length,
    nudge: (dir) => {
      const n = o.items.length;
      show(active < 0 ? (dir > 0 ? 0 : n - 1) : (active + dir + n) % n);
    },
    demo: (p) => {
      if (p <= 0) return;
      const upTo = Math.round(p * (o.items.length - 1));
      for (let i = 0; i <= upTo; i++) show(i);
      gsap.getTweensOf(body).forEach((t) => t.progress(1));
    },
    destroy: () => {
      for (const fn of off) fn();
      card.remove();
    },
  };
}
