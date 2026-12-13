import { gsap } from 'gsap';
import { crect, drawOn, g, line, rect, tag } from '../../../src/engine/svg';
import { createZoomStack, zoom } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { bubble, clerkGrid, CX, CY, hide, levels, show, wafer } from '../parts';

const ACCENT = '#ffc247';

/** The pilot's 6.1 (dicing) and 6.2 (the idle clerks): v3 plays them as one shot. */
const pilot: Record<string, Scene> = {
  // The wafer is diced. One chip lifts out.
  dice: ({ svg, tl, cue }) => {
    const size = 44;
    const w = wafer(svg, 560, 325, 270, size);
    tl.from(w.el, { autoAlpha: 0, duration: 0.5 }, 0);
    // cut lines between the rows and columns of chips
    const pitch = size + 3;
    const cuts: SVGLineElement[] = [];
    for (let i = -5; i <= 6; i++) {
      const o = (i - 0.5) * pitch;
      const half = Math.sqrt(Math.max(0, 270 ** 2 - o ** 2));
      cuts.push(drawOn(line(svg, 560 - half, 325 + o, 560 + half, 325 + o, { cls: 'accent thin' })));
      cuts.push(drawOn(line(svg, 560 + o, 325 - half, 560 + o, 325 + half, { cls: 'accent thin' })));
    }
    tl.to(cuts, { strokeDashoffset: 0, duration: 0.5, stagger: 0.07, ease: 'none' }, 0.8);
    // one chip lifts out
    const pick = w.dies.reduce((a, b) => (Math.hypot(a.x - 607, a.y - 278) < Math.hypot(b.x - 607, b.y - 278) ? a : b));
    w.el.appendChild(pick.el);
    cue(1, 3.2);
    tl.to(pick.el, { fill: '#171b23', stroke: ACCENT, duration: 0.3 }, 3.0);
    tl.to(pick.el, { x: 1180 - pick.x, y: 300 - pick.y, scale: 4.5, transformOrigin: '50% 50%', duration: 1.3, ease: 'power2.inOut' }, 3.3);
    const tChip = tag(svg, 1180, 440, 'one die');
    hide(tChip);
    show(tl, tChip, 4.6, 0.4);
  },

  // The clerk army, now idle, tapping their fingers. A trickle of paper arrives.
  idle: ({ svg, tl, cue, rand, loop }) => {
    const army = clerkGrid(svg, 620, 110, 44, 30, 12.5);
    tag(svg, 895, 530, 'the army of clerks, waiting');
    tl.from(army.el, { autoAlpha: 0, duration: 0.5 }, 0);
    gsap.set(army.clerks, { fill: '#4a5468' });
    // tapping: a few clerks fidget
    army.clerks.forEach((c, i) => {
      if (i % 11 === 0) loop({ delay: rand() * 2 }).to(c, { y: -2.5, duration: 0.16, yoyo: true, repeat: 3 }).to(c, { duration: 0.8 + rand() * 1.6 });
    });
    // a trickle: one sheet at a time
    cue(1, 2.0);
    line(svg, 80, 300, 600, 300, { cls: 'faint dash' });
    for (let i = 0; i < 5; i++) {
      const sheet = rect(svg, 80, 288, 30, 22, { cls: 'ink' });
      hide(sheet);
      const at = 2.4 + i * 1.3;
      tl.set(sheet, { autoAlpha: 1 }, at);
      tl.to(sheet, { x: 510, duration: 2.2, ease: 'none' }, at);
      tl.set(sheet, { autoAlpha: 0 }, at + 2.2);
      // one clerk gets something to do, briefly
      const clerk = army.clerks[Math.floor(rand() * 30) * 44];
      tl.to(clerk, { fill: ACCENT, duration: 0.15 }, at + 2.2);
      tl.to(clerk, { fill: '#4a5468', duration: 0.5 }, at + 2.6);
    }
    cue(2, 5.2);
  },

  // Memory towers rise beside the chip, floor by floor. Data pours into the clerks.
  '6.2': ({ svg, tl, cue, rand, loop }) => {
    crect(svg, CX, 330, 320, 320, { rx: 12, cls: 'solid' });
    const army = clerkGrid(svg, CX - 138, 192, 22, 22, 12.6);
    gsap.set(army.clerks, { fill: '#4a5468' });
    tag(svg, CX, 530, 'the chip');
    tag(svg, 400, 530, 'memory');
    tag(svg, 1200, 530, 'memory');

    const floors: SVGRectElement[] = [];
    for (const x of [400, 1200])
      for (let i = 0; i < 8; i++) floors.push(crect(svg, x, 472 - i * 34, 190, 28, { rx: 4, cls: 'solid' }));
    hide(floors);
    // both towers rise together, floor by floor
    for (let i = 0; i < 8; i++) tl.to([floors[i], floors[i + 8]], { autoAlpha: 1, duration: 0.3 }, 1.4 + i * 0.4);

    // data pours in
    const pipes = [
      line(svg, 500, 330, 636, 330, { cls: 'accent', 'stroke-width': 10 }),
      line(svg, 1100, 330, 964, 330, { cls: 'accent', 'stroke-width': 10 }),
    ];
    for (const pipe of pipes) pipe.style.strokeDasharray = '0.1 20';
    hide(pipes);
    show(tl, pipes, 5.2, 0.4);
    loop().to(pipes, { strokeDashoffset: -20.1, duration: 0.25, ease: 'none' });
    army.clerks.forEach((c) => tl.to(c, { fill: ACCENT, duration: 0.2 }, 5.6 + rand() * 1.2));
    cue(1, 7.2);
  },

  // The assembly locks onto a thin silicon plate, then a sturdier base. A queue of chips waits.
  '6.3': ({ svg, tl, cue, loop }) => {
    const assembly = g(svg);
    crect(assembly, 560, 370, 280, 70, { rx: 6, cls: 'solid' });
    for (const x of [340, 780]) {
      crect(assembly, x, 345, 120, 120, { rx: 6, cls: 'solid' });
      for (let i = 1; i < 6; i++) line(assembly, x - 60, 285 + i * 20, x + 60, 285 + i * 20, { cls: 'dimline thin' });
    }
    tag(assembly, 560, 250, 'chip');
    tag(assembly, 340, 250, 'memory');
    tag(assembly, 780, 250, 'memory');

    const plate = g(svg);
    rect(plate, 250, 408, 620, 14, { cls: 'accentfill' });
    tag(plate, 560, 540, 'a thin wiring layer, on a sturdier base');
    const base = rect(svg, 210, 424, 700, 60, { rx: 6, cls: 'solid' });

    gsap.set(assembly, { y: -150 });
    hide(base);
    tl.to(assembly, { y: 0, duration: 0.8, ease: 'power2.in' }, 1.0);
    tl.fromTo(base, { y: 120 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out' }, 2.6);

    // "This step is called packaging." Then the queue: chips with nowhere to go yet
    cue(1, 3.0);
    cue(2, 5.2);
    const queue = g(svg);
    for (let i = 0; i < 6; i++) {
      const c = crect(queue, 1070 + i * 80, 380, 58, 58, { rx: 5, cls: 'solid' });
      crect(queue, 1070 + i * 80, 380, 34, 34, { cls: 'accent thin' });
      tl.from([c, c.nextSibling], { x: 600, autoAlpha: 0, duration: 0.8, ease: 'power2.out' }, 5.4 + i * 0.35);
    }
    tag(queue, 1270, 470, 'chips waiting to be packaged');
    loop().to(queue, { x: -8, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 });
  },

  // Zoom, driven by the viewer: package -> server board -> rack -> building -> globe.
  '6.4': (ctx) => {
    const { svg } = ctx;
    const stack = createZoomStack(svg, [levels.globe, levels.building, levels.rack, levels.board, levels.package]);
    const answer = bubble(svg, CX, CY - 40);
    answer.el.style.filter = 'drop-shadow(0 0 14px var(--accent))';
    hide(answer.el);

    let reveal: gsap.core.Timeline | null = null;
    const handle = zoom(ctx, {
      stack,
      from: 4,
      to: 0,
      x: 300,
      y: 566,
      w: 1000,
      strings: { hint: 'Scroll or drag to zoom out', aria: 'Zoom out' },
      // Back at the globe: the answer from 1.1 types itself out again.
      onEnd: () =>
        ctx.run(() => {
          reveal = gsap.timeline();
          reveal.to(answer.el, { autoAlpha: 1, duration: 0.5 }, 0.3);
          answer.type(reveal, 0.9);
        }),
    });
    ctx.touch({
      ...handle,
      // For the screenshot loop: at the far end, show the answer fully typed.
      demo: (p) => {
        handle.demo(p);
        if (p >= 1) reveal?.progress(1);
      },
    });
  },
};

/** Chapter 6: Not just one chip (v3: the pilot's shots, renumbered) */
export const ch6: Record<string, Scene> = {
  // v3 6.1: the wafer is diced; one chip lifts out. It becomes the clerk army, idle. A trickle of paper arrives.
  '6.1': (ctx) => {
    const { svg, tl } = ctx;
    const AT = 5.4;
    const a = g(svg);
    const b = g(svg);
    gsap.set(b, { autoAlpha: 0 });
    const tlA = gsap.timeline();
    const tlB = gsap.timeline();
    tl.add(tlA, 0);
    tl.add(tlB, AT);
    pilot.dice({ ...ctx, svg: a as unknown as SVGSVGElement, tl: tlA, cue: () => {} });
    tl.to(a, { autoAlpha: 0, duration: 0.6 }, AT - 0.6);
    tl.set(b, { autoAlpha: 1 }, AT);
    pilot.idle({ ...ctx, svg: b as unknown as SVGSVGElement, tl: tlB, cue: (i, t) => ctx.cue(i, t + AT) });
  },
  '6.2': pilot['6.2'],
  '6.3': pilot['6.3'],
  '6.4': pilot['6.4'],
};
