import { guessReveal } from '../../../src/engine/kit';
import { circle, crect, el, ellipse, g, line, path, rect } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { building, bubble, chip, counter, CX, CY, dots, glowDot, gone, hide, lab, labels, pace, pop, show, tag, ticks } from '../parts';

/** Each mounted shot gets its own clip ids: a replayed shot can be on screen twice while one fades. */
let clips = 0;

/** The answer, typed out as grey lines (the script gives the question, not the answer's words). */
function answerLines(p: Element, cx: number, top: number) {
  const widths = [500, 540, 380];
  return widths.map((w, i) => rect(p, cx - 270, top + i * 30, w, 12, { rx: 6, cls: 'dimfill' }));
}

/** A rough world: a few continent-like blobs, for the dot map. */
function world(p: Element) {
  const el = g(p);
  const blobs: [number, number, number, number][] = [
    [470, 230, 190, 110],
    [560, 430, 90, 130],
    [800, 220, 120, 90],
    [850, 390, 110, 140],
    [1080, 240, 230, 120],
    [1230, 450, 90, 60],
  ];
  for (const [cx, cy, rx, ry] of blobs) ellipse(el, cx, cy, rx, ry, { cls: 'dimline dash' });
  return { el, blobs };
}

/** Chapter 1: Where does the thinking happen? */
export const ch1: Record<string, Scene> = {
  // A chat bubble asks "Why is the sky blue?"; an answer types itself out; both shrink into one glowing dot.
  '1.1': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const all = g(svg);
    const b = bubble(all, CX, CY - 80, shot.quotes!.question);
    const answer = answerLines(all, CX, CY + 10);
    hide([b, ...answer]);
    show(tl, b, P.in(0, 0.1));
    answer.forEach((a, i) => tl.fromTo(a, { autoAlpha: 1, scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.5, ease: 'none' }, P.in(1, 0.1) + i * 0.5));
    const dot = glowDot(svg, CX, CY - 20, 14);
    hide(dot);
    tl.to(all, { scale: 0.02, svgOrigin: `${CX} ${CY - 20}`, autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, P.in(2, 0.5));
    show(tl, dot, P.in(2, 0.75), 0.4);
  },

  // The dot flies along a faint arc to a low building; one continuous zoom: building, a row of machines, a single chip.
  '1.2': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [rubin, nvidia] = labels(shot);
    // "Not in your phone": a phone outline, passed by
    const phone = g(svg);
    crect(phone, 380, CY, 130, 240, { rx: 20, cls: 'dimline' });
    tag(phone, 380, CY + 160, 'your phone');
    hide(phone);
    show(tl, phone, P.in(0, 0));
    const arc = path(svg, `M${CX} ${CY - 20} Q 1050 0 1260 ${CY + 60}`, { cls: 'faint dash' });
    hide(arc);
    const dot = glowDot(svg, CX, CY - 20, 14);
    const dc = building(svg, 1260, CY + 120, 280, 100);
    const dcTag = tag(svg, 1260, CY + 160, 'a data centre');
    hide([dc, dcTag]);
    show(tl, arc, P.in(1, 0.05));
    show(tl, [dc, dcTag], P.in(1, 0.1));
    gone(tl, phone, P.in(1, 0.2));
    const fly = { t: 0 };
    tl.to(fly, {
      t: 1,
      duration: 2.2,
      ease: 'power1.inOut',
      onUpdate: () => {
        const u = fly.t;
        const x = (1 - u) ** 2 * CX + 2 * (1 - u) * u * 1050 + u * u * 1260;
        const y = (1 - u) ** 2 * (CY - 20) + 2 * (1 - u) * u * 0 + u * u * (CY + 60);
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
      },
    }, P.in(1, 0.2));
    // the zoom: building -> a row of machines -> one chip
    const outside = [dc, dcTag, arc, dot];
    tl.to(outside, { autoAlpha: 0, duration: 0.5 }, P.in(2, 0.05));
    const row = g(svg);
    for (let i = 0; i < 6; i++) crect(row, 380 + i * 168, CY, 120, 260, { rx: 6, cls: 'solid' });
    tag(row, CX, CY + 180, 'a row of machines');
    hide(row);
    tl.fromTo(row, { autoAlpha: 0, scale: 0.4, svgOrigin: '1260 360' }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'power2.out' }, P.in(2, 0.1));
    tl.to(row, { scale: 6, autoAlpha: 0, svgOrigin: `${CX} ${CY}`, duration: 1.1, ease: 'power2.in' }, P.in(2, 0.55));
    const c = chip(svg, CX, CY - 10, 260);
    tl.fromTo(c.el, { autoAlpha: 0, scale: 0.3, svgOrigin: `${CX} ${CY - 10}` }, { autoAlpha: 1, scale: 1, duration: 0.9, ease: 'power2.out' }, P.in(2, 0.8));
    const lit = crect(svg, CX, CY - 10, 260 * 0.62, 260 * 0.62, { rx: 4, cls: 'accent glow' });
    hide(lit);
    show(tl, lit, P.in(3, 0), 0.8);
    const r = lab(svg, CX, CY + 175, rubin, 34);
    const n = lab(svg, CX, CY + 220, nvidia, 24);
    hide([r, n]);
    show(tl, r, P.in(3, 0.1));
    show(tl, n, P.in(4, 0.1));
  },

  // The chip's surface resolves into a shimmer of tiny points flicking on and off.
  '1.3': (ctx) => {
    const { svg, tl, loop, rand } = ctx;
    const P = pace(ctx);
    const c = chip(svg, CX, CY, 420);
    const pts = g(svg);
    const field = dots(pts, CX - 125, CY - 125, 250, 250, 12, 2.2, 'accentfill');
    hide(pts);
    show(tl, pts, P.in(1, 0), 0.8);
    tl.to(c.el, { autoAlpha: 0.5, duration: 0.8 }, P.in(1, 0));
    const flick = loop();
    for (let i = 0; i < 70; i++) {
      const d = field[Math.floor(rand() * field.length)];
      flick.to(d, { opacity: 0.15, duration: 0.18, yoyo: true, repeat: 1 }, rand() * 2.4);
    }
    // a single switch, either on or off, with its wires
    const one = g(svg);
    crect(one, 1300, CY - 20, 120, 70, { rx: 10, cls: 'solid' });
    const lamp = circle(one, 1300, CY - 20, 16, { cls: 'accentfill' });
    line(one, 1180, CY - 20, 1240, CY - 20, { cls: 'accent' });
    line(one, 1360, CY - 20, 1440, CY - 20, { cls: 'accent' });
    tag(one, 1300, CY + 50, 'one switch: on / off');
    const leader = line(svg, CX + 130, CY, 1180, CY - 20, { cls: 'faint dash' });
    hide([one, leader]);
    show(tl, [one, leader], P.in(2, 0.05));
    tl.to(lamp, { opacity: 0.15, duration: 0.2, repeat: 5, yoyo: true }, P.in(2, 0.3));
  },

  // A logarithmic slider under the chip, from one thousand to one trillion. The viewer drags and locks in.
  '1.4': (ctx) => {
    const { svg, tl, shot } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    const P = pace(ctx);
    chip(svg, CX, 150, 170);
    const { min, max, answer, answerText } = shot.touch;
    const [a, b, c, d] = labels(shot);
    const handle = guessReveal(ctx, {
      x: 300,
      y: 290,
      w: 1000,
      rows: { slider: 150, button: 240 },
      min,
      max,
      answer,
      answerText,
      strings: { prompt: '' },
      ticks: [
        { value: 1e3, label: a },
        { value: 1e6, label: b },
        { value: 1e9, label: c },
        { value: 1e12, label: d },
      ],
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: 0.6 }, P.in(0, 0));
    ctx.touch(handle);
  },

  // The number counts up to its full length. Dots pour out of the chip and fill a dot-map of the world, densely.
  '1.5': (ctx) => {
    const { svg, tl, shot, rand } = ctx;
    const P = pace(ctx);
    const [number] = labels(shot);
    const n = lab(svg, CX, 110, number, 64);
    // (it counts up to the script's own figure: 336,000,000,000)
    counter(tl, n, Number(number.replace(/,/g, '')), P.in(0, 0), Math.max(1.2, P.end[0] - P.at[0]));
    const c = chip(svg, CX, 360, 80);
    const w = world(svg);
    hide(w.el);
    show(tl, w.el, P.in(1, 0));
    // dots pour out of the chip into the world
    const pour = g(svg);
    const targets: [number, number][] = [];
    for (const [bx, by, rx, ry] of w.blobs)
      for (let i = 0; i < 70; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand());
        targets.push([bx + Math.cos(a) * rx * r * 0.95, by + Math.sin(a) * ry * r * 0.95]);
      }
    const motes = targets.map(() => circle(pour, CX, 360, 3, { cls: 'accentfill' }));
    hide(motes);
    motes.forEach((m, i) => {
      const at = P.in(1, 0.05) + (i / motes.length) * Math.max(1.5, (P.end[1] - P.at[1]) * 0.8);
      tl.fromTo(m, { autoAlpha: 1, attr: { cx: CX, cy: 360 } }, { attr: { cx: targets[i][0], cy: targets[i][1] }, duration: 0.6, ease: 'power2.out' }, at);
    });
    tl.to(c.el, { autoAlpha: 0.4, duration: 0.6 }, P.in(1, 0.6));
  },

  // One hair's width as a wide glowing bar, filled edge to edge with fine ticks; then a small sphere spanned by two.
  '1.6': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [hair, count] = labels(shot);
    const bar = rect(svg, 200, CY - 70, 1200, 140, { rx: 10, cls: 'accent glow' });
    const h = lab(svg, CX, CY - 100, hair, 26);
    hide([bar, h]);
    show(tl, [bar, h], P.in(2, 0.05));
    const fill = ticks(svg, 204, 1396, CY, 120, 1700);
    const id = `chip-hair-${++clips}`;
    const clip = rect(el(svg, 'clipPath', { id }), 200, CY - 70, 0, 140);
    fill.setAttribute('clip-path', `url(#${id})`);
    tl.to(clip, { attr: { width: 1200 }, duration: Math.max(1.6, (P.end[3] - P.at[3]) * 0.8), ease: 'none' }, P.in(3, 0.05));
    const n = lab(svg, CX, CY + 110, count, 26);
    hide(n);
    show(tl, n, P.in(3, 0.5));
    // one coronavirus, with two switches across it
    const virus = g(svg);
    circle(virus, CX, 540, 44, { cls: 'soft' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      line(virus, CX + Math.cos(a) * 44, 540 + Math.sin(a) * 44, CX + Math.cos(a) * 56, 540 + Math.sin(a) * 56, { cls: 'dimline' });
    }
    ticks(virus, CX - 44, CX + 44, 540, 100, 2, 'accent');
    tag(virus, CX + 150, 545, 'one virus');
    hide(virus);
    tl.to([bar, fill, h, n], { y: -60, duration: 0.6, ease: 'power2.inOut' }, P.in(4, 0));
    pop(tl, virus, P.in(4, 0.15));
  },

  // The chip alone on the dark canvas, glowing, slowly turning. Nothing else.
  '1.7': (ctx) => {
    const { svg, tl, loop } = ctx;
    const P = pace(ctx);
    const c = chip(svg, CX, CY, 300);
    c.die.setAttribute('class', 'accent glow');
    tl.from(c.el, { autoAlpha: 0, duration: 0.6 }, P.in(0, 0));
    loop().fromTo(c.el, { scaleX: 1, svgOrigin: `${CX} ${CY}` }, { scaleX: 0.86, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: 1 });
  },
};
