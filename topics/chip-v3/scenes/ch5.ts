import { gsap } from 'gsap';
import { steps } from '../../../src/engine/anim';
import { circle, g, line, path, polygon, rect, tag, text } from '../../../src/engine/svg';
import { scrubber } from '../../../src/engine/kit';
import type { Scene, Timeline } from '../../../src/engine/types';
import { CX, factory, hide, show, wafer } from '../parts';

const ACCENT = '#ffc247';
const GOOD = '#4cd08a';
const BAD = '#ff5d5d';
const LINE = '#8f9bb3';

/**
 * The chip seen from the side, like a city: switches along the bottom, layers of wiring
 * stacked above. Each layer has a `film` (the full sheet that gets deposited) and the
 * `wires` that remain once the pattern is printed and etched.
 */
function crossSection(p: Element, rand: () => number, x: number, w: number, baseY: number, count: number, layerH: number) {
  const el = g(p);
  line(el, x - 30, baseY + 26, x + w + 30, baseY + 26, { cls: 'dimline' });
  const base = g(el);
  for (let sx = x + 6; sx < x + w - 20; sx += 30) rect(base, sx, baseY + 4, 18, 18, { cls: 'accentfill' });
  const layers = Array.from({ length: count }, (_, i) => {
    const y = baseY - (i + 1) * layerH;
    const film = rect(el, x, y, w, layerH - 3, { cls: 'dimfill' });
    const wires = g(el);
    const scale = 1 + (i / count) * 2.5; // wires get wider towards the top
    let cursor = x + rand() * 20;
    while (cursor < x + w - 20) {
      const len = Math.min((24 + rand() * 60) * scale, x + w - cursor);
      rect(wires, cursor, y, len, layerH - 3, { cls: 'soft' });
      cursor += len + (8 + rand() * 22) * Math.sqrt(scale);
    }
    return { film, wires, y };
  });
  return { el, base, layers };
}

/** The ring of five machines around the hall: one per step of a layer. The light machine is 'print'. */
const RING = ['deposit', 'print', 'etch', 'clean', 'check'];
const ringAt = (i: number) => {
  const a = -Math.PI / 2 + (i / RING.length) * Math.PI * 2;
  return { x: CX + Math.cos(a) * 420, y: 330 + Math.sin(a) * 220 };
};
function ring(p: Element) {
  return RING.map((name, i) => {
    const { x, y } = ringAt(i);
    const el = g(p);
    const box = rect(el, x - 80, y - 40, 160, 80, { rx: 8, cls: 'solid' });
    const label = tag(el, x, y + 70, name);
    return { el, box, label, x, y };
  });
}

/** A wireframe cube of air. */
function cube(p: Element, cx: number, cy: number, size: number) {
  const el = g(p);
  const d = size * 0.28;
  const x = cx - size / 2 - d / 2;
  const y = cy - size / 2 + d / 2;
  rect(el, x + d, y - d, size, size, { cls: 'dimline' });
  for (const [px, py] of [[x, y], [x + size, y], [x, y + size], [x + size, y + size]]) line(el, px, py, px + d, py - d, { cls: 'dimline' });
  rect(el, x, y, size, size, {});
  return { el, x, y, size, d };
}

/** A flag on a pole; `raise` adds the hoist to a timeline. */
function flag(p: Element, x: number, y: number) {
  const el = g(p);
  line(el, x, y, x, y - 130, {});
  const cloth = polygon(el, [[x, y - 40], [x + 60, y - 25], [x, y - 10]], { cls: 'accentfill' });
  const raise = (tl: Timeline, at: number) => tl.to(cloth, { y: -90, duration: 1.0, ease: 'power2.out' }, at);
  return { el, raise };
}

/** Chapter 5: The factory */
export const ch5: Record<string, Scene> = {
  // v3: the machine stands alone in an empty hall. Nothing happens. Then other machines fade in around it, forming a ring.
  '5.1': ({ svg, tl, cue }) => {
    const hall = g(svg);
    path(hall, 'M 180 600 V 150 L 800 60 L 1420 150 V 600', { cls: 'dimline' });
    tag(hall, CX, 630, 'an empty hall');
    const stations = ring(svg);
    hide(stations.map((st) => st.el));
    const light = stations[1];
    tl.from(hall, { autoAlpha: 0, duration: 0.6 }, 0.1);
    show(tl, light.el, 0.4, 0.6);
    // ...and then nothing happens, until the others arrive one by one
    cue(1, 2.4);
    stations.forEach((st, k) => {
      if (k !== 1) show(tl, st.el, 5.4 + k * 0.5, 0.6);
    });
  },

  // v3: a single wafer travels around the ring; each station lights and is named as it arrives.
  '5.2': ({ svg, tl, cue }) => {
    const stations = ring(svg);
    for (const st of stations) st.label.style.opacity = '0.35';
    const w = circle(svg, stations[0].x, stations[0].y - 80, 22, { cls: 'accentfill glow' });
    hide(w);
    show(tl, w, 0.6, 0.4);
    stations.forEach((st, k) => {
      const at = 1.6 + k * 2.2;
      if (k) tl.to(w, { attr: { cx: st.x, cy: st.y - 80 }, duration: 1.0, ease: 'power2.inOut' }, at - 1.0);
      tl.to(st.box, { stroke: ACCENT, duration: 0.3 }, at);
      tl.to(st.label, { opacity: 1, fill: ACCENT, duration: 0.3 }, at);
      tl.to(st.box, { stroke: LINE, duration: 0.6 }, at + 1.4);
      if (k) cue(k, at - 0.4);
    });
  },

  // A cross-section of a chip, like a city seen from the side.
  '5.3': ({ svg, tl, rand }) => {
    const cs = crossSection(svg, rand, 350, 900, 520, 22, 18);
    hide(cs.layers.map((l) => l.film));
    const wires = cs.layers.map((l) => l.wires);
    hide(wires);
    const tSwitches = tag(svg, 190, 540, 'switches');
    const tWires = tag(svg, 190, 330, 'wires');
    hide(tWires);
    tl.from([cs.base, tSwitches], { autoAlpha: 0, duration: 0.6 }, 0.3);
    tl.to(wires, { autoAlpha: 1, duration: 0.5, stagger: 0.42 }, 1.6);
    show(tl, tWires, 3.0, 0.5);
    // only the finest few, at the bottom, need extreme ultraviolet
    const finest = cs.layers.slice(0, 4).flatMap((l) => [...l.wires.querySelectorAll('rect')]);
    const tFine = tag(svg, 1400, 490, 'extreme ultraviolet');
    const tRest = tag(svg, 1400, 300, 'longer waves');
    hide([tFine, tRest]);
    tl.to(finest, { fill: '#9e7bff', duration: 0.6 }, 9.0);
    show(tl, tFine, 9.2, 0.5);
    show(tl, tRest, 11.0, 0.5);
  },

  // Scrubber: drag to build the chip, one loop per layer.
  '5.4': (ctx) => {
    const { svg, tl, rand } = ctx;
    const count = 24;
    const cs = crossSection(svg, rand, 400, 800, 470, count, 15);
    for (const l of cs.layers) hide([l.film, l.wires]);
    tag(svg, 250, 490, 'switches');

    // the loop, named as it happens
    const names = ['deposit', 'print', 'etch', 'clean', 'check'];
    const labels = names.map((name, i) => text(svg, 400 + i * 165, 66, name, { 'font-size': 30, 'font-weight': 600 }));
    for (let i = 0; i < 5; i++) text(svg, 482 + i * 165, 66, '→', { 'font-size': 26 }).style.fill = 'var(--dim)';
    const repeat = text(svg, 1225, 66, 'repeat', { 'font-size': 30, 'font-weight': 600 });
    for (const l of [...labels, repeat]) l.style.fill = 'var(--dim)';

    const week = text(svg, 190, 250, '', { cls: 'num', 'font-size': 44, 'font-weight': 700 });
    const total = text(svg, 190, 300, 'about three months', { 'font-size': 22 });
    total.style.fill = 'var(--accent)';
    hide(total);

    // Script v1.3: the full loop is shown step by step for the first layer only. After that
    // the layers grow continuously and "repeat" carries the meaning (which also keeps
    // flashing safe: the steps of later layers would come several times a second).
    const build = gsap.timeline({ paused: true });
    const first = 4.0; // the first layer takes this much of the drag, so its five steps can be read
    const q = first / 5;
    const marks: number[] = [0, q, 2 * q, 3 * q, 4 * q, first];
    {
      const layer = cs.layers[0];
      const wires = layer.wires.querySelectorAll('rect');
      build.to(layer.film, { autoAlpha: 1, duration: q * 0.6 }, 0); // deposit a thin film
      build.set(layer.wires, { autoAlpha: 1 }, q); // print the pattern onto it
      build.fromTo(wires, { fill: ACCENT }, { fill: ACCENT, duration: q * 0.9 }, q);
      build.to(layer.film, { autoAlpha: 0, duration: q * 0.6 }, 2 * q); // etch away the rest
      build.to(wires, { fill: '#ffffff', duration: q * 0.3 }, 3 * q); // clean
      build.to(wires, { fill: LINE, duration: q * 0.6 }, 3 * q + q * 0.3);
      build.to(wires, { fill: GOOD, duration: q * 0.3 }, 4 * q); // check
      build.to(wires, { fill: LINE, duration: q * 0.5 }, 4 * q + q * 0.4);
    }
    let t = first;
    cs.layers.slice(1).forEach((layer, k) => {
      const d = 0.9 ** k;
      build.to(layer.wires, { autoAlpha: 1, duration: d, ease: 'none' }, t);
      t += d;
      marks.push(t);
    });
    steps(build, marks, (n) => {
      // n = how many marks have passed: 1..5 are the first layer's steps, then one per layer.
      const done = n >= marks.length;
      const phase = n >= 1 && n <= 5 ? n - 1 : -1;
      const layer = n <= 5 ? 0 : Math.min(count - 1, n - 5);
      labels.forEach((l, i) => (l.style.fill = i === phase ? 'var(--accent)' : 'var(--dim)'));
      repeat.style.fill = n > 5 && !done ? 'var(--accent)' : 'var(--dim)';
      week.textContent = n === 0 ? '' : `week ${Math.min(13, 1 + Math.floor((layer / (count - 1)) * 12.999))}`;
      total.style.visibility = done ? 'visible' : 'hidden';
      total.style.opacity = done ? '1' : '0';
    });

    tl.from(cs.el, { autoAlpha: 0, duration: 0.5 }, 0);
    ctx.touch(scrubber(ctx, { x: 400, y: 560, w: 800, timeline: build, strings: { hint: 'Drag to build', aria: 'Build the chip' } }));
  },

  // A dust particle drifts onto the wafer. Under it, one chip turns red.
  '5.5': ({ svg, tl, cue }) => {
    const w = wafer(svg, CX, 325, 270, 34);
    tl.from(w.el, { autoAlpha: 0, duration: 0.5 }, 0);
    const landing = { x: 880, y: 270 };
    const speck = circle(svg, 520, 20, 7, { cls: 'ink' });
    const tSpeck = tag(svg, landing.x + 210, landing.y - 150, 'a speck of dust');
    const leader = line(svg, landing.x + 120, landing.y - 140, landing.x + 10, landing.y - 12, { cls: 'dimline thin' });
    hide([speck, tSpeck, leader]);
    cue(1, 1.5);
    show(tl, speck, 1.8, 0.3);
    tl.to(speck, { attr: { cy: landing.y }, duration: 3.0, ease: 'power1.in' }, 1.8);
    tl.to(speck, { attr: { cx: landing.x }, duration: 3.0, ease: 'sine.inOut' }, 1.8);
    show(tl, [tSpeck, leader], 4.9, 0.4);
    const hit = [w.dies.reduce((a, d) => (Math.hypot(d.x - landing.x, d.y - landing.y) < Math.hypot(a.x - landing.x, a.y - landing.y) ? d : a))];
    tl.to(hit.map((d) => d.el), { fill: BAD, duration: 0.3, stagger: 0.05 }, 4.9);
  },

  // Two cubes of air: a dense swarm, and one that is almost empty.
  '5.6': ({ svg, tl, cue, rand, loop }) => {
    const city = cube(svg, 430, 330, 330);
    const clean = cube(svg, 1170, 330, 330);
    tag(svg, 430, 70, 'city air');
    tag(svg, 1170, 70, 'a cleanroom');
    tag(svg, 430, 600, 'one cubic metre');
    tag(svg, 1170, 600, 'one cubic metre');
    const inside = (c: typeof city) => {
      const depth = rand();
      return [c.x + depth * c.d + 6 + rand() * (c.size - 12), c.y - depth * c.d + 6 + rand() * (c.size - 12)];
    };
    const swarm = g(svg);
    for (let i = 0; i < 2200; i++) {
      const [x, y] = inside(city);
      circle(swarm, x, y, 1.2 + rand() * 1.6, { cls: 'soft' });
    }
    const few = Array.from({ length: 10 }, () => {
      const [x, y] = inside(clean);
      return circle(svg, x, y, 2.2, { cls: 'accentfill' });
    });
    hide([swarm, ...few]);
    tl.from([city.el, clean.el], { autoAlpha: 0, duration: 0.5 }, 0.2);
    cue(1, 3.4);
    show(tl, swarm, 3.6, 1.6);
    cue(2, 7.8);
    tl.to(few, { autoAlpha: 1, duration: 0.3, stagger: 0.12 }, 9.4);
    few.forEach((dot) => loop({ delay: rand() * 2 }).to(dot, { opacity: 0.25, duration: 0.6 + rand(), yoyo: true, repeat: 1 }));
  },

  // Two factories side by side. The rival's lights up first; a flag goes up.
  '5.7': ({ svg, tl, cue }) => {
    const rival = factory(svg, 230, 300, 400, 180);
    const other = factory(svg, 970, 300, 400, 180);
    line(svg, 120, 480, 1480, 480, { cls: 'dimline' });
    tag(svg, 430, 530, 'Samsung');
    tag(svg, 1170, 530, 'TSMC');
    tag(svg, 430, 560, '(same machines)');
    tag(svg, 1170, 560, '(same machines)');
    const f = flag(svg, 610, 300);
    hide(f.el);
    tl.from([rival.el, other.el], { autoAlpha: 0, duration: 0.5 }, 0.1);
    cue(1, 2.9);
    // the race: the rival's windows come on quickly, the other factory's slowly
    tl.to(rival.windows, { fill: ACCENT, duration: 0.25, stagger: 0.25 }, 3.4);
    tl.to(other.windows.slice(0, 3), { fill: ACCENT, duration: 0.25, stagger: 1.1 }, 3.8);
    tl.to(rival.body, { stroke: ACCENT, duration: 0.4 }, 5.0);
    show(tl, f.el, 5.2, 0.3);
    f.raise(tl, 5.4);
    tl.add(() => {}, 9.0);
  },

  // Two wafers. The rival's is mostly red with a few green chips. The other is mostly green.
  '5.8': ({ svg, tl, cue, rand }) => {
    const rival = wafer(svg, 430, 320, 230, 30);
    const other = wafer(svg, 1170, 320, 230, 30);
    tag(svg, 430, 600, 'Samsung');
    tag(svg, 1170, 600, 'TSMC');
    tl.from([rival.el, other.el], { autoAlpha: 0, duration: 0.5 }, 0.1);
    cue(1, 3.7);
    // "one in five ... or fewer" work
    rival.dies.forEach((d) => tl.to(d.el, { fill: rand() < 0.17 ? GOOD : BAD, duration: 0.2 }, 4.2 + rand() * 2.0));
    other.dies.forEach((d) => tl.to(d.el, { fill: rand() < 0.9 ? GOOD : BAD, duration: 0.2 }, 6.6 + rand() * 2.0));
    tl.to(other.el, { scale: 1.06, svgOrigin: '1170 320', duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 9.2);
  },

  // The leading factory glows. Nearly every advanced AI chip flows out of it.
  '5.9': ({ svg, tl, cue, rand, labelAt }) => {
    const f = factory(svg, 110, 250, 420, 190);
    line(svg, 60, 440, 580, 440, { cls: 'dimline' });
    tag(svg, 320, 490, 'TSMC');
    const cols = 15;
    const rows = 8;
    const elsewhere = new Set([17, 58, 101]); // the few made anywhere else
    const chips: SVGRectElement[] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = 690 + c * 56;
        const y = 90 + r * 62;
        const chip = rect(svg, x, y, 40, 40, { rx: 4, cls: 'solid' });
        chips.push(chip);
        if (elsewhere.has(i)) {
          tl.from(chip, { autoAlpha: 0, duration: 0.4 }, 5.6 + rand());
          continue;
        }
        const at = 2.4 + rand() * 3.4;
        tl.from(chip, { x: 500 - x, y: 340 - y, autoAlpha: 0, scale: 0.3, duration: 0.9, ease: 'power2.out' }, at);
        tl.to(chip, { stroke: ACCENT, fill: 'rgba(255,194,71,0.25)', duration: 0.3 }, at + 0.7);
      }
    tl.from(f.el, { autoAlpha: 0, duration: 0.4 }, 0.1);
    tl.to(f.body, { stroke: ACCENT, duration: 0.5 }, 0.8);
    tl.to(f.windows, { fill: ACCENT, duration: 0.3, stagger: 0.08 }, 0.8);
    cue(1, 2.0);
    labelAt(7.2);
  },

  // v3: a finished wafer gleams, a grid of chips. One chip glows, then dims, waiting.
  '5.10': ({ svg, tl, cue }) => {
    const w = wafer(svg, CX, 320, 270, 34);
    tl.from(w.el, { autoAlpha: 0, scale: 0.9, svgOrigin: `${CX} 320`, duration: 0.8 }, 0.1);
    tl.to(w.dies.map((d) => d.el), { fill: LINE, duration: 0.4, stagger: { amount: 1.2, from: 'center' } }, 0.6);
    const one = w.dies.reduce((a, d) => (Math.hypot(d.x - CX - 40, d.y - 280) < Math.hypot(a.x - CX - 40, a.y - 280) ? d : a));
    cue(1, 3.0);
    tl.to(one.el, { fill: ACCENT, duration: 0.5 }, 3.4);
    tl.to(one.el, { fill: '#3a3880', duration: 1.6 }, 5.6);
  },
};
