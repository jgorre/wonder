import { gsap } from 'gsap';
import { circle, crect, g, line, path, rect } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { content } from '../content';
import { bubble, building, chip, CX, CY, dots, glowDot, gone, hide, lab, labels, pace, pop, show, stations, tag } from '../parts';

/** The two processor dies, side by side, each with its field of workers (from 2.3). */
function dies(p: Element, cx: number, cy: number) {
  const el = g(p);
  const fields = [-1, 1].map((side) => {
    const x = cx + side * 115;
    crect(el, x, cy, 210, 260, { rx: 6, cls: 'solid' });
    crect(el, x, cy, 210, 260, { rx: 6, cls: 'accent thin' });
    return dots(el, x - 95, cy - 120, 190, 240, 14, 2.6, 'dimfill');
  });
  return { el, fields: fields.flat() };
}

/** A tower of memory: thin slabs stacked twelve high. */
function tower(p: Element, cx: number, base: number) {
  const el = g(p);
  const slabs = Array.from({ length: 12 }, (_, i) => rect(el, cx - 45, base - 14 - i * 15, 90, 11, { rx: 2, cls: 'bluefill' }));
  return { el, slabs };
}

/** The script's five stations (6.1's label: "THE LIGHT 1" is a name and a count). */
const STATIONS = (content.chapters.flatMap((c) => c.shots).find((s) => s.id === '6.1')?.label ?? '').split(' · ').map((part) => {
  const m = part.match(/^(.*?) (\d+)$/);
  return m ? { name: m[1], count: m[2] } : { name: part, count: '' };
});

/** Chapter 5: Not just one chip */
export const ch5: Record<string, Scene> = {
  // Two dies settle side by side; inside, the dense field of dots, mostly dark, fed by one thin trickle of light.
  '5.1': (ctx) => {
    const { svg, tl, loop } = ctx;
    const P = pace(ctx);
    const d = dies(svg, CX, CY);
    tl.fromTo(d.el, { autoAlpha: 0, y: -40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out' }, P.in(1, 0.3));
    const proc = tag(svg, CX, CY + 180, 'the processor: two dies');
    hide(proc);
    show(tl, proc, P.in(2, 0.1));
    // one thin trickle, and only the workers next to it busy
    const trickle = line(svg, 200, CY, CX - 220, CY, { cls: 'accent thin' });
    hide(trickle);
    show(tl, trickle, P.in(4, 0.1));
    const near = d.fields.filter((dot) => Number(dot.getAttribute('cx')) < CX - 170 && Math.abs(Number(dot.getAttribute('cy')) - CY) < 40);
    const busy = loop();
    busy.to(near, { attr: { class: 'accentfill' }, duration: 0.3, stagger: 0.05, yoyo: true, repeat: 1, ease: 'steps(1)' }, 0);
    gsap.set(near, { opacity: 1 });
    tl.from(near, { opacity: 0, duration: 0.3 }, P.in(4, 0.3));
    const wait = tag(svg, CX, 120, 'the rest wait');
    hide(wait);
    show(tl, wait, P.in(5, 0.2));
  },

  // Thin slabs stack into towers beside the dies. Many streams of light run into the processor and the whole field wakes up.
  '5.2': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [high, ...makers] = labels(shot);
    const d = dies(svg, CX, CY);
    const towers = [CX - 400, CX - 300, CX + 300, CX + 400].map((x) => tower(svg, x, CY + 130));
    towers.forEach((t) => hide(t.slabs));
    towers.forEach((t, k) => tl.to(t.slabs, { autoAlpha: 1, duration: 0.12, stagger: 0.08 }, P.in(1, 0.2) + k * 0.15));
    const mem = tag(svg, CX - 350, CY + 170, 'memory');
    hide(mem);
    show(tl, mem, P.in(1, 0.3));
    const h12 = lab(svg, CX + 350, CY - 80, high, 24);
    hide(h12);
    show(tl, h12, P.in(2, 0.4));
    // many streams at once, and the field wakes
    const streams = g(svg);
    for (let i = 0; i < 8; i++) {
      const y = CY - 100 + i * 28;
      line(streams, CX - 355, y, CX - 225, y, { cls: 'accent thin' });
      line(streams, CX + 225, y, CX + 355, y, { cls: 'accent thin' });
    }
    hide(streams);
    show(tl, streams, P.in(2, 0.6));
    tl.to(d.fields, { attr: { class: 'accentfill' }, duration: 0.3, stagger: { each: 0.003, from: 'edges' } }, P.in(2, 0.75));
    const names = g(svg);
    makers.forEach((m, i) => lab(names, CX - 400 + i * 400, 580, m, 26));
    hide(names);
    show(tl, names, P.in(3, 0.35));
  },

  // Dies in the middle, towers around them, light running through the base beneath; then pull back to the palm-sized chip from 1.2.
  '5.3': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [packaging] = labels(shot);
    const all = g(svg);
    const base = rect(all, CX - 520, CY + 150, 1040, 40, { rx: 6, cls: 'solid' });
    const d = dies(all, CX, CY);
    for (const f of d.fields) f.setAttribute('class', 'accentfill');
    [CX - 400, CX - 300, CX + 300, CX + 400].forEach((x) => tower(all, x, CY + 130));
    const runs = g(all);
    for (let i = 0; i < 4; i++) line(runs, CX - 400 + i * 50, CY + 170, CX + 250 - i * 50, CY + 170, { cls: 'accent thin' });
    hide([base, runs]);
    show(tl, [base, runs], P.in(0, 0.2));
    const pk = lab(svg, CX, 600, packaging, 28);
    hide(pk);
    show(tl, pk, P.in(1, 0.1));
    // pull back: this is the chip from the beginning
    const c = chip(svg, CX, CY, 260);
    hide(c.el);
    tl.to(all, { scale: 0.22, svgOrigin: `${CX} ${CY}`, duration: 1.6, ease: 'power2.inOut' }, P.in(3, 0.1));
    tl.to(all, { autoAlpha: 0, duration: 0.6 }, P.in(4, 0));
    tl.fromTo(c.el, { autoAlpha: 0, scale: 0.6, svgOrigin: `${CX} ${CY}` }, { autoAlpha: 1, scale: 1, duration: 0.9 }, P.in(4, 0));
    const team = tag(svg, CX, CY + 180, 'two dies + memory towers, on one base');
    hide(team);
    show(tl, team, P.in(5, 0.2));
    tl.to(c.die, { attr: { class: 'accent glow' }, duration: 0.01 }, P.in(6, 0.1));
  },

  // A wide stream of dies arrives at one narrow gate and queues. Beyond it, finished chips move on toward the building from 1.2.
  '5.4': (ctx) => {
    const { svg, tl, shot, loop } = ctx;
    const P = pace(ctx);
    const [year] = labels(shot);
    const y = lab(svg, CX, 80, year, 34);
    hide(y);
    show(tl, y, P.in(1, 0));
    const gate = g(svg);
    rect(gate, 760, 140, 30, 140, { cls: 'solid' });
    rect(gate, 760, 340, 30, 140, { cls: 'solid' });
    tag(gate, 775, 530, 'packaging');
    hide(gate);
    show(tl, gate, P.in(2, 0.3));
    // the queue: many dies waiting at the gate
    const queue = g(svg);
    for (let i = 0; i < 40; i++) crect(queue, 720 - (i % 8) * 50, 160 + Math.floor(i / 8) * 70, 30, 30, { rx: 3, cls: 'accentfill' });
    hide(queue);
    tl.fromTo(queue, { autoAlpha: 0, x: -300 }, { autoAlpha: 1, x: 0, duration: 1.4, ease: 'power2.out' }, P.in(2, 0));
    loop().to(queue, { x: -6, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: 1 });
    // beyond: finished chips, each with its towers, on to the data centre
    const dc = building(svg, 1380, 420, 260, 100);
    hide(dc);
    show(tl, dc, P.in(5, 0));
    for (let i = 0; i < 3; i++) {
      const done = g(svg);
      crect(done, 0, 0, 40, 40, { rx: 4, cls: 'solid' });
      crect(done, 0, 0, 16, 16, { cls: 'accentfill' });
      rect(done, -18, -14, 6, 28, { cls: 'bluefill' });
      rect(done, 12, -14, 6, 28, { cls: 'bluefill' });
      gsap.set(done, { x: 830, y: 310 });
      hide(done);
      tl.set(done, { autoAlpha: 1 }, P.in(5, 0.1) + i * 0.6);
      tl.to(done, { x: 1300, y: 380, duration: 1.6, ease: 'power1.inOut' }, P.in(5, 0.1) + i * 0.6);
    }
  },
};

/** Chapter 6: Back to your question */
export const ch6: Record<string, Scene> = {
  // The chat bubble returns. Beneath it, five stations light up in order as the glowing dot passes; a count under the light and the memory.
  '6.1': (ctx) => {
    const { svg, tl } = ctx;
    const P = pace(ctx);
    const question = content.chapters[0].shots[0].quotes!.question;
    const b = bubble(svg, CX, 110, question);
    tl.from(b, { autoAlpha: 0, duration: 0.6 }, P.in(0, 0));
    const s = stations(svg, STATIONS.map((x) => x.name), 380);
    hide(s.el);
    show(tl, s.el, P.in(0, 0.5));
    const dot = glowDot(svg, s.xs[0] - 120, 380, 12);
    hide(dot);
    tl.set(dot, { autoAlpha: 1 }, P.in(1, 0));
    STATIONS.forEach((st, i) => {
      const at = P.in(1 + i, 0.05);
      tl.to(dot, { attr: { cx: s.xs[i] }, duration: 0.7, ease: 'power2.inOut' }, at);
      tl.to(s.rings[i], { attr: { class: 'accent glow' }, duration: 0.2 }, at + 0.6);
      if (st.count) {
        const n = lab(svg, s.xs[i], 500, st.count, 34);
        hide(n);
        pop(tl, n, at + 0.8);
      }
    });
  },

  // Three bars rise in turn, each with its year. The last keeps growing slowly toward the top of the frame.
  '6.2': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const parts = labels(shot);
    const pairs = [0, 2, 4].map((i) => ({ year: parts[i], amount: parts[i + 1], value: Number(parts[i + 1].split(' ')[0]) }));
    const floor = 540;
    const scale = 340 / 336;
    pairs.forEach((p, i) => {
      const x = 480 + i * 320;
      const h = p.value * scale;
      const bar = rect(svg, x - 70, floor - h, 140, h, { cls: i === 2 ? 'accentfill' : 'soft' });
      const yl = lab(svg, x, floor + 40, p.year, 24);
      // (the last one's amount sits beside it: above it, the bar keeps growing)
      const al = i === 2 ? lab(svg, x + 90, floor - h + 30, p.amount, 22) : lab(svg, x, floor - h - 20, p.amount, 22);
      if (i === 2) al.setAttribute('text-anchor', 'start');
      hide([yl, al]);
      const at = P.in(1 + i, 0.1);
      tl.fromTo(bar, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1, ease: 'power2.out' }, at);
      show(tl, [yl, al], at + 0.6);
      if (i === 2) {
        // can this keep going? the last one keeps creeping up
        const more = rect(svg, x - 70, floor - h - 120, 140, 120, { cls: 'accent dash' });
        tl.fromTo(more, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: Math.max(2, P.end[4] - P.at[4] + 1), ease: 'none' }, P.in(4, 0));
      }
    });
    line(svg, 300, floor, 1300, floor, { cls: 'dimline' });
  },

  // The chain of five stations. One more appears at the end of the line: empty, softly lit, waiting.
  '6.3': (ctx) => {
    const { svg, tl, loop } = ctx;
    const P = pace(ctx);
    const names = [...STATIONS.map((x) => x.name), ''];
    const s = stations(svg, names, 300);
    for (const r of s.rings.slice(0, -1)) r.setAttribute('class', 'accent');
    const last = s.rings[s.rings.length - 1];
    last.setAttribute('class', 'dimline dash');
    hide(last);
    // a switch that leaks even when it is off
    const leak = g(svg);
    crect(leak, CX, 520, 120, 50, { rx: 8, cls: 'solid' });
    tag(leak, CX, 600, 'a switch, off, still leaking');
    const drips = [0, 1, 2].map(() => circle(leak, CX + 70, 520, 4, { cls: 'accentfill', opacity: 0.7 }));
    drips.forEach((d, i) => loop().fromTo(d, { attr: { cx: CX + 64 } }, { attr: { cx: CX + 200 }, duration: 1.6, ease: 'none', delay: i * 0.5 }, 0));
    hide(leak);
    show(tl, leak, P.in(1, 0.1));
    gone(tl, leak, P.in(2, 0.2));
    // the empty station, waiting
    show(tl, last, P.in(3, 0), 0.8);
    loop().to(last, { opacity: 0.4, duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    const you = path(svg, `M${s.xs[s.xs.length - 1]} 230 v-40`, { cls: 'accent' });
    hide(you);
    show(tl, you, P.in(3, 0.3));
  },
};
