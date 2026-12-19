import { gsap } from 'gsap';
import { accelerating, steps } from '../../../src/engine/anim';
import { circle, clipped, crect, g, line, rect, tag, text } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { clerkGrid, CX, CY, factory, figure, hide, paperStack, show } from '../parts';

/** A wall of small numbers. Shared by 2.1 to 2.3 so the three shots are one picture. */
function numberWall(p: Element, rand: () => number, cols = 20, rows = 9) {
  const cells: { el: SVGTextElement; value: number }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const value = Math.round((rand() * 1.8 + 0.1) * 10) / 10;
      const el = text(p, 86 + c * 75, 84 + r * 62, value.toFixed(1), { cls: 'num', 'font-size': 22 });
      el.style.fill = 'var(--line)';
      cells.push({ el, value });
    }
  return cells;
}

/** The blueprint: a sheet with fine lines. */
export function blueprint(p: Element, cx: number, cy: number, w = 360, h = 220) {
  const el = g(p);
  crect(el, cx, cy, w, h, { cls: 'solid blue' });
  for (let i = 1; i < 6; i++) line(el, cx - w / 2 + 20, cy - h / 2 + (i * h) / 6, cx + w / 2 - 20, cy - h / 2 + (i * h) / 6, { cls: 'blue thin' });
  for (let i = 1; i < 9; i++) line(el, cx - w / 2 + (i * w) / 9, cy - h / 2 + 16, cx - w / 2 + (i * w) / 9, cy + h / 2 - 16, { cls: 'blue thin' });
  crect(el, cx - 70, cy - 30, 90, 60, { cls: 'blue' });
  crect(el, cx + 60, cy + 30, 120, 70, { cls: 'blue' });
  return el;
}

/** The blueprint rolled up. */
function roll(p: Element, cx: number, cy: number, h = 220) {
  const el = g(p);
  crect(el, cx, cy, 46, h, { rx: 23, cls: 'solid blue' });
  line(el, cx - 8, cy - h / 2 + 24, cx - 8, cy + h / 2 - 24, { cls: 'blue thin' });
  return el;
}

/** Chapter 2: The idea (v3; most shots are the pilot's, renumbered) */
export const ch2Animatic: Record<string, Scene> = {
  // v3: the first station glows. A blank sheet of blueprint paper unrolls.
  '2.1': ({ svg, tl, lightChapter }) => {
    lightChapter(1, 0.3);
    const sheet = g(svg);
    crect(sheet, CX, CY, 760, 420, { cls: 'solid blue' });
    const rolled = roll(svg, CX, CY, 420);
    gsap.set(sheet, { scaleX: 0.06, svgOrigin: `${CX} ${CY}`, autoAlpha: 0 });
    tl.from(rolled, { autoAlpha: 0, duration: 0.5 }, 0.2);
    tl.set(sheet, { autoAlpha: 1 }, 1.4);
    tl.to(rolled, { autoAlpha: 0, duration: 0.2 }, 1.4);
    tl.to(sheet, { scaleX: 1, duration: 1.6, ease: 'power2.out' }, 1.4);
    tag(svg, CX, CY + 250, 'a blank blueprint');
  },

  // Pairs of numbers light up, multiply, and feed into running sums. Faster and faster.
  '2.2': ({ svg, tl, cue, rand, cut }) => {
    cut();
    const cells = numberWall(svg, rand, 14, 9);
    const lit = 'var(--accent)';
    const dim = 'var(--dim)';
    for (const c of cells) c.el.style.fill = dim;

    rect(svg, 1150, 150, 380, 300, { rx: 12, cls: 'solid' });
    tag(svg, 1340, 196, 'running sum');
    const product = text(svg, 1340, 270, '', { cls: 'num', 'font-size': 30 });
    const sum = text(svg, 1340, 380, '0.00', { cls: 'num', 'font-size': 72, 'font-weight': 700 });
    sum.style.fill = lit;

    // Walk the wall in pairs: multiply each pair, add to the sum.
    const pairs: [number, number][] = [];
    for (let i = 0; i + 1 < cells.length; i += 2) pairs.push([i, i + 1]);
    const times = accelerating(1.6, 1.1, 0.84, pairs.length, 0.045);
    const totals: number[] = [0];
    for (const [a, b] of pairs) totals.push(totals[totals.length - 1] + cells[a].value * cells[b].value);

    cue(0, 0);
    steps(tl, times, (n) => {
      cells.forEach((c, i) => (c.el.style.fill = i < (n - 1) * 2 ? 'var(--line)' : dim));
      if (n === 0) {
        product.textContent = '';
        sum.textContent = '0.00';
        return;
      }
      const [a, b] = pairs[n - 1];
      cells[a].el.style.fill = lit;
      cells[b].el.style.fill = lit;
      product.textContent = `${cells[a].value.toFixed(1)} × ${cells[b].value.toFixed(1)}`;
      sum.textContent = totals[n].toFixed(2);
    });
  },

  // The calculations, lighting up one by one, suddenly all fire at once.
  '2.3': ({ svg, tl, cue, rand }) => {
    const cells = numberWall(svg, rand);
    const els = cells.map((c) => c.el);
    gsap.set(els, { fill: 'var(--dim)' });
    // one by one
    for (let i = 0; i < 26; i++) {
      tl.to(els[i], { fill: '#ffc247', duration: 0.08 }, 0.4 + i * 0.14);
      tl.to(els[i], { fill: '#4a5468', duration: 0.3 }, 0.4 + i * 0.14 + 0.14);
    }
    // all at once
    cue(1, 4.6);
    tl.to(els, { fill: '#ffc247', duration: 0.12 }, 5.0);
    tl.to(els, { fill: '#8f9bb3', duration: 0.5 }, 5.5);
    tl.to(els, { fill: '#ffc247', duration: 0.12 }, 6.3);
    tl.to(els, { fill: '#8f9bb3', duration: 0.5 }, 6.8);
    tl.to(els, { fill: '#ffc247', duration: 0.12 }, 7.6);
  },

  // Split screen: a few dozen geniuses and a stack of paper; an army of clerks clears its stack in a blink.
  '2.4': ({ svg, tl, cue }) => {
    line(svg, CX, 40, CX, 610, { cls: 'dimline dash' });

    const left = g(svg);
    tag(left, 400, 70, 'regular processor (CPU)');
    // "a few dozen": 24, in four rows of six
    for (let i = 0; i < 24; i++) figure(left, 110 + (i % 6) * 92, 168 + Math.floor(i / 6) * 108, 0.72);
    line(left, 60, 580, 740, 580, { cls: 'dimline' });
    const leftStack = paperStack(left, 680, 580, 30);

    const right = g(svg);
    tag(right, 1200, 70, 'AI chip (GPU)');
    const army = clerkGrid(right, 850, 110, 44, 30, 12.5);
    line(right, 840, 580, 1560, 580, { cls: 'dimline' });
    const rightStack = paperStack(right, 1480, 580, 30);

    hide([left, right]);
    show(tl, left, 0.1);
    // The geniuses work through their stack one sheet at a time.
    for (let i = 0; i < 9; i++) tl.to(leftStack[29 - i], { autoAlpha: 0, x: -30, duration: 0.3 }, 1.2 + i * 1.0);

    cue(1, 4.4);
    show(tl, right, 4.4, 0.6);
    // The army takes the whole stack at once.
    tl.to(army.clerks, { fill: '#ffc247', duration: 0.15 }, 7.2);
    tl.to(rightStack, { autoAlpha: 0, x: -60, duration: 0.25, stagger: 0.004 }, 7.2);
    tl.to(army.clerks, { fill: '#8f9bb3', duration: 0.8 }, 7.8);
  },

  // Zoom into a chip blueprint. Layer after layer of fine geometry, still going deeper.
  '2.5': ({ svg, tl, rand }) => {
    const view = clipped(svg, 0, 0, 1600, 640);
    const layers = Array.from({ length: 8 }, () => {
      const layer = g(view, { cls: 'zoom-level' });
      crect(layer, CX, CY, 1100, 560, { cls: 'blue' });
      for (let i = 0; i < 16; i++) {
        const w = 60 + rand() * 260;
        const h = 40 + rand() * 160;
        const x = CX - 520 + rand() * (1040 - w);
        const y = CY - 260 + rand() * (520 - h);
        // leave the middle open: that is where the next layer shows through
        if (Math.abs(x + w / 2 - CX) < 190 && Math.abs(y + h / 2 - CY) < 110) continue;
        rect(layer, x, y, w, h, { cls: 'blue thin' });
      }
      for (let i = 0; i < 10; i++) {
        const y = CY - 250 + rand() * 500;
        line(layer, CX - 540, y, CX - 200 - rand() * 200, y, { cls: 'blue thin' });
        line(layer, CX + 540, y, CX + 200 + rand() * 200, y, { cls: 'blue thin' });
      }
      return layer;
    });
    const depth = { d: -0.4 };
    const render = () => {
      layers.forEach((layer, k) => {
        const s = 3.2 ** (depth.d - k);
        const opacity = Math.min((s - 0.1) / 0.25, (7 - s) / 4);
        layer.setAttribute('transform', `translate(${CX} ${CY}) scale(${s}) translate(${-CX} ${-CY})`);
        layer.style.opacity = String(Math.max(0, Math.min(1, opacity)));
      });
    };
    render();
    tl.to(depth, { d: 6.4, duration: 9, ease: 'power1.in', onUpdate: render }, 0);
  },

  // A designer's desk with the blueprint. No smoke, no machines. The blueprint rolls up.
  '2.6': ({ svg, tl, cue, labelAt }) => {
    line(svg, 380, 470, 1040, 470, { cls: 'thick' });
    line(svg, 430, 470, 430, 600, {});
    line(svg, 990, 470, 990, 600, {});
    tag(svg, 710, 510, "designer's desk");
    const sheet = blueprint(svg, 710, 340);
    const rolled = roll(svg, 710, 340);
    hide(rolled);

    // The factory that isn't there.
    const ghost = g(svg);
    const f = factory(ghost, 1150, 300, 300, 170);
    f.body.classList.add('dash');
    f.body.classList.remove('solid');
    tag(ghost, 1300, 510, 'chip factory');
    const strike = line(ghost, 1130, 490, 1470, 280, { cls: 'thick' });
    strike.style.stroke = 'var(--bad)';
    hide([ghost, strike]);

    cue(1, 1.5);
    show(tl, ghost, 2.6, 0.6);
    show(tl, strike, 4.2, 0.2);
    tl.to(ghost, { autoAlpha: 0, duration: 0.8 }, 6.4);

    tl.to(sheet, { scaleX: 0.13, svgOrigin: '710 340', duration: 0.9, ease: 'power2.inOut' }, 6.0);
    tl.to(sheet, { autoAlpha: 0, duration: 0.15 }, 6.8);
    show(tl, rolled, 6.75, 0.15);
    // v3: TSMC builds them. The blueprint is handed across to a distant factory.
    const tsmc = g(svg);
    factory(tsmc, 1150, 300, 300, 170);
    tag(tsmc, 1300, 510, 'TSMC');
    hide(tsmc);
    show(tl, tsmc, 7.4, 0.6);
    tl.to(rolled, { x: 590, y: 30, scale: 0.6, svgOrigin: '710 340', duration: 1.2, ease: 'power2.inOut' }, 8.2);
    labelAt(9.6);
  },

  // The rolled blueprint flies off-screen toward the next station.
  '2.7': ({ svg, tl, cue }) => {
    const rolled = roll(svg, 710, 340);
    const streak = line(svg, 710, 340, 710, 340, { cls: 'blue dash' });
    circle(svg, 1560, 340, 30, { cls: 'dimline dash' });
    tag(svg, 1500, 400, 'next station');
    tl.to(rolled, { y: -40, rotation: 90, svgOrigin: '710 340', duration: 1.0, ease: 'power2.inOut' }, 0.6);
    cue(1, 2.2);
    tl.to(rolled, { x: 1100, duration: 1.1, ease: 'power2.in' }, 3.4);
    tl.to(streak, { attr: { x2: 1560, y1: 300, y2: 300 }, duration: 1.1, ease: 'power2.in' }, 3.4);
    tl.to(streak, { autoAlpha: 0, duration: 0.8 }, 4.6);
  },
};
