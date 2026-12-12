import { gsap } from 'gsap';
import { circle, g, path, text } from '../../../src/engine/svg';
import { createZoomStack, guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { inPolygon } from '../../../src/engine/svg';
import { shuffled, withCommas } from '../../../src/engine/util';
import { bubble, chip, CONTINENTS, CX, CY, dieCells, hide, levels, mapPolygon, pivot, show, stations } from '../parts';

/** Chapter 1: Where does the answer come from? */
export const ch1: Record<string, Scene> = {
  // A chat bubble; the answer types itself out; the bubble shrinks to a glowing dot.
  '1.1': ({ svg, tl, cue }) => {
    const b = bubble(svg, CX, CY - 10);
    const dot = circle(svg, CX, CY, 12, { cls: 'accentfill glow' });
    hide(dot);
    pivot([dot, b.el], CX, CY);
    gsap.set(b.el, { autoAlpha: 0 });
    tl.to(b.el, { autoAlpha: 1, duration: 0.5 }, 0);
    cue(1, 2.3);
    const typed = b.type(tl, 2.3);
    cue(2, typed + 0.5);
    const shrink = typed + 2.8;
    tl.to(b.el, { scale: 0.04, autoAlpha: 0, duration: 0.8, ease: 'power2.in' }, shrink);
    tl.to(dot, { autoAlpha: 1, duration: 0.3 }, shrink + 0.5);
    tl.fromTo(dot, { scale: 2.2 }, { scale: 1, duration: 0.6, ease: 'power2.out' }, shrink + 0.5);
  },

  // The dot streaks across a globe and lands at a vast, low building. Lights inside.
  '1.2': ({ svg, tl, cue, cut, rand }) => {
    cut();
    const stack = createZoomStack(svg, [levels.globe, levels.building]);
    hide(stack.el);
    const trail = path(svg, `M ${CX} ${CY} Q 850 150 980 218`, { cls: 'accent dash' });
    hide(trail);
    const len = trail.getTotalLength();
    const dot = circle(svg, CX, CY, 12, { cls: 'accentfill glow' });
    const windows = svg.querySelectorAll('.win');
    gsap.set(windows, { opacity: 0.15 });

    show(tl, stack.el, 0.2, 0.8);
    cue(1, 1.8);
    show(tl, trail, 2.6, 0.6);
    const pos = { t: 0 };
    tl.to(
      pos,
      {
        t: 1,
        duration: 1.3,
        ease: 'power2.inOut',
        onUpdate: () => {
          const pt = trail.getPointAtLength(len * pos.t);
          dot.setAttribute('cx', String(pt.x));
          dot.setAttribute('cy', String(pt.y));
        },
      },
      2.0,
    );
    tl.to([trail, dot], { autoAlpha: 0, duration: 0.4 }, 3.6);
    const zoom = { z: 0 };
    tl.to(zoom, { z: 1, duration: 2.2, ease: 'power2.inOut', onUpdate: () => stack.set(zoom.z) }, 3.5);
    tl.to(shuffled(windows, rand), { opacity: 1, duration: 0.25, stagger: 0.06 }, 5.4);
  },

  // Continuous zoom: building -> aisle -> rack -> a board -> one chip package.
  '1.3': ({ svg, tl, cue, cut }) => {
    cut();
    const stack = createZoomStack(svg, [levels.building, levels.aisle, levels.rack, levels.board, levels.package]);
    const zoom = { z: 0 };
    cue(0, 0.2);
    // The lit windows dim as the camera starts to move: a row of bright blocks sweeping
    // past at zoom speed measures as flashing (npm run check:flash).
    tl.to(svg.querySelectorAll('.win'), { opacity: 0.22, duration: 0.7, ease: 'power1.out' }, 0.2);
    tl.to(zoom, { z: 4, duration: 8.5, ease: 'power1.inOut', onUpdate: () => stack.set(zoom.z) }, 0.5);
    cue(1, 4.4);
    tl.add(() => {}, 10);
  },

  // The package rotates slowly. Its surface starts to shimmer.
  '1.4': ({ svg, tl, cue, cut, rand }) => {
    cut();
    const turn = g(svg);
    const c = chip(turn, CX, CY, 380);
    const cells = dieCells(turn, CX, CY, c.dieSize, 14);
    gsap.set(cells, { opacity: 0 });
    tl.to(turn, { scaleX: 0.5, skewY: 9, svgOrigin: `${CX} ${CY}`, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0.2);
    cue(1, 2.0);
    cue(2, 4.6);
    cells.forEach((cell) => {
      const r = rand();
      tl.to(cell, { opacity: 0.2 + rand() * 0.7, duration: 0.22, yoyo: true, repeat: r > 0.5 ? 8 : 9, repeatDelay: rand() * 0.3 }, 4.6 + r * 1.5);
    });
    cue(3, 8.6);
  },

  // Guess-then-reveal: a log slider from one thousand to one trillion.
  '1.5': (ctx) => {
    const { svg, tl, shot } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    const c = chip(svg, CX, 100, 130);
    tl.from(c.el, { autoAlpha: 0, duration: 0.4 }, 0);
    const handle = guessReveal(ctx, {
      x: 300,
      y: 200,
      w: 1000,
      min: shot.touch.min,
      max: shot.touch.max,
      answer: shot.touch.answer,
      answerText: shot.touch.answerText,
      ticks: [
        { value: 1e3, label: 'one thousand' },
        { value: 1e6, label: 'one million' },
        { value: 1e9, label: 'one billion' },
        { value: 1e12, label: 'one trillion' },
      ],
    });
    ctx.touch(handle);
  },

  // The number counts up. Dots pour out of the chip and fill a world map, densely.
  '1.6': ({ svg, tl, cue, rand }) => {
    const ox = 520;
    const oy = 130;
    const s = 0.98;
    const land = g(svg);
    for (const c of CONTINENTS) mapPolygon(land, c, ox, oy, s, 'faint');
    const dots = g(svg);
    const c = chip(svg, 250, 340, 220);
    const num = text(svg, CX, 100, '0', { cls: 'num', 'font-size': 68, 'font-weight': 700 });
    num.style.fill = 'var(--accent)';

    const count = { n: 0 };
    tl.to(count, { n: 336e9, duration: 2.2, ease: 'power2.out', onUpdate: () => (num.textContent = withCommas(count.n)) }, 0);

    cue(1, 2.5);
    hide(land);
    show(tl, land, 2.3, 0.6);
    let made = 0;
    while (made < 1300) {
      const x = rand() * 1000;
      const y = rand() * 500;
      if (!CONTINENTS.some((poly) => inPolygon(x, y, poly))) continue;
      made++;
      const d = circle(dots, c.cx, c.cy, 2.2, { cls: 'accentfill' });
      gsap.set(d, { autoAlpha: 0 });
      const at = 2.7 + rand() * 4.6;
      tl.set(d, { autoAlpha: 1 }, at);
      tl.to(d, { attr: { cx: ox + x * s, cy: oy + y * s }, duration: 0.9, ease: 'power2.out' }, at);
    }
    cue(2, 6.8);
  },

  // The chip splits into a chain of five stations, which become the chapter markers.
  '1.7': ({ svg, tl, cue, chapterAnchor }) => {
    const st = stations(svg, 280);
    const c = chip(svg, CX, 280, 200);
    hide([st.chain, ...st.items.map((i) => i.el)]);
    for (const item of st.items) item.ring.classList.add('accent', 'glow');

    cue(1, 2.4);
    tl.to(c.el, { scale: 0.2, autoAlpha: 0, svgOrigin: `${CX} 280`, duration: 0.8, ease: 'power2.in' }, 2.4);
    show(tl, st.chain, 3.0, 0.8);
    st.items.forEach((item, i) => {
      tl.fromTo(
        item.el,
        { x: CX - item.x, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.9, ease: 'power2.out' },
        2.9 + i * 0.12,
      );
    });

    // Each station drops a spark into its chapter marker in the progress bar.
    cue(2, 7.8);
    st.items.forEach((item, i) => {
      const spark = circle(svg, item.x, item.y, 8, { cls: 'accentfill glow' });
      hide(spark);
      const to = chapterAnchor(i + 1);
      const at = 8.4 + i * 0.15;
      tl.set(spark, { autoAlpha: 1 }, at);
      tl.to(spark, { attr: { cx: to.x, cy: to.y, r: 3 }, duration: 1.0, ease: 'power2.in' }, at);
      tl.to(spark, { autoAlpha: 0, duration: 0.2 }, at + 1.0);
    });
  },
};
