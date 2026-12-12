import { circle, drawOn, line, path } from '../../../src/engine/svg';
import type { Scene, Timeline } from '../../../src/engine/types';
import { bubble, CX, globe, hide, pivot, show, stations, type Station } from '../parts';

const ACCENT = '#ffc247';
const DIM = '#4a5468';

const dimAll = (items: Station[]) => {
  for (const s of items) {
    pivot(s.el, s.x, s.y);
    s.ring.style.stroke = DIM;
    s.el.style.opacity = '0.45';
  }
};
const lightUp = (tl: Timeline, s: Station, at: number) => {
  tl.to(s.el, { opacity: 1, duration: 0.3 }, at);
  tl.to(s.ring, { stroke: ACCENT, duration: 0.3 }, at);
  tl.fromTo(s.el, { scale: 1.18 }, { scale: 1, duration: 0.5, ease: 'power2.out', immediateRender: false }, at);
};
const lit = (items: Station[]) => {
  for (const s of items) s.ring.style.stroke = ACCENT;
};

/** Chapter 7: The turn */
export const ch7: Record<string, Scene> = {
  // The chain of five stations lights up one by one, each showing its key image.
  '7.1': ({ svg, tl, cue }) => {
    const st = stations(svg, 280);
    dimAll(st.items);
    // The words name the last four stations (the machine twice); the blueprint lights first.
    lightUp(tl, st.items[0], 0.2);
    cue(0, 1.0);
    lightUp(tl, st.items[1], 1.0);
    cue(1, 2.8);
    lightUp(tl, st.items[2], 2.8);
    cue(2, 4.6);
    lightUp(tl, st.items[2], 4.6);
    cue(3, 7.2);
    lightUp(tl, st.items[3], 7.2);
    cue(4, 9.0);
    lightUp(tl, st.items[4], 9.0);
  },

  // The chain collapses back into the glowing chat bubble.
  '7.2': ({ svg, tl, cut }) => {
    cut();
    const st = stations(svg, 280);
    lit(st.items);
    const b = bubble(svg, CX, 290);
    b.el.style.filter = 'drop-shadow(0 0 14px var(--accent))';
    hide(b.el);
    pivot(b.el, CX, 290);
    tl.to(st.chain, { autoAlpha: 0, duration: 0.4 }, 1.2);
    st.items.forEach((s) => {
      pivot(s.el, s.x, s.y);
      tl.to(s.el, { x: CX - s.x, scale: 0.3, autoAlpha: 0, duration: 0.9, ease: 'power2.in' }, 1.2);
    });
    tl.fromTo(b.el, { scale: 0.3 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.6)' }, 2.0);
    b.type(tl, 2.7, 0.6);
  },

  // The five stations spread across the globe, connected by threads of light.
  '7.3': ({ svg, tl, cue }) => {
    const world = globe(svg, CX, 320, 270);
    hide(world);
    const st = stations(svg, 280);
    lit(st.items);
    // Places on the globe are abstract on purpose: the script names no locations.
    const spots: [number, number][] = [[640, 200], [900, 170], [1000, 340], [820, 470], [620, 390]];
    const links: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3]];
    const threads = links.map(([a, b]) => {
      const [x1, y1] = spots[a];
      const [x2, y2] = spots[b];
      const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18;
      const my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
      return drawOn(path(svg, `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`, { cls: 'accent thin' }));
    });
    for (const s of st.items) svg.appendChild(s.el); // stations sit on top of the threads

    show(tl, world, 1.0, 0.8);
    tl.to(st.chain, { autoAlpha: 0, duration: 0.4 }, 1.0);
    tl.to(st.items.map((s) => s.title), { autoAlpha: 0, duration: 0.4 }, 1.0);
    st.items.forEach((s, i) => {
      pivot(s.el, s.x, s.y);
      tl.to(s.el, { x: spots[i][0] - s.x, y: spots[i][1] - s.y, scale: 0.5, duration: 1.2, ease: 'power2.inOut' }, 1.6 + i * 0.1);
    });
    tl.to(threads, { strokeDashoffset: 0, duration: 0.9, stagger: 0.25, ease: 'power1.inOut' }, 3.0);
    cue(1, 4.2);
    tl.to(threads, { opacity: 0.35, duration: 0.6, yoyo: true, repeat: 5, stagger: 0.1 }, 5.4);
  },

  // The chain extends into a sixth station that is just an outline, blinking.
  '7.4': ({ svg, tl, loop }) => {
    const xs = [250, 470, 690, 910, 1130];
    const st = stations(svg, 280, xs);
    lit(st.items);
    const extend = drawOn(line(svg, 1130 + 52, 280, 1350 - 52, 280, { cls: 'accent' }));
    const sixth = circle(svg, 1350, 280, 52, { cls: 'accent dash' });
    hide(sixth);
    tl.to(extend, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' }, 0.8);
    show(tl, sixth, 1.5, 0.5);
    loop().to(sixth, { opacity: 0.25, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: 1 });
  },
};
