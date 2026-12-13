import { gsap } from 'gsap';
import { scrubber } from '../../../src/engine/kit';
import { circle, crect, g, line, path, polygon, rect } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { steps } from '../../../src/engine/anim';
import { CX, CY, gone, hide, lab, labels, pace, show, tag, wafer } from '../parts';

/** The side-on slice of the wafer: where it sits, and how wide. */
const SLICE = { x: 360, w: 880, top: 400 };
/** The three places the pattern opens the coating, as fractions of the slice's width. */
const OPENINGS = [0.2, 0.47, 0.74];
const OPEN_W = 0.1;

/** A die-sized grid of a wafer, lit by a rule: which squares work. */
function testWafer(p: Element, cx: number, cy: number, r: number, works: (i: number) => boolean) {
  const w = wafer(p, cx, cy, r, 9);
  const good = w.squares.filter((_, i) => works(i));
  return { ...w, good };
}

/** Chapter 4: The factory */
export const ch4: Record<string, Scene> = {
  // A side-on slice the viewer can scrub through: film, coating, print, wash, etch; one small ridge of structure remains.
  '4.1': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [film, print, etch] = labels(shot);
    const { x, w, top } = SLICE;
    const base = rect(svg, x, top + 40, w, 120, { cls: 'solid' });
    tag(svg, x + w / 2, top + 140, 'the wafer, seen from the side');
    tl.from(base, { autoAlpha: 0, duration: 0.5 }, P.in(0, 0));
    // the loop, as its own paused timeline: the scrubber (or the narrator) moves through it
    const build = gsap.timeline({ paused: true });
    // the film and the coating, in pieces: the pieces over the openings are the ones the light
    // marks, and the film under them is what etching carves away; the rest of the film stays, as ridges
    const cuts = [0, ...OPENINGS.flatMap((o) => [o, o + OPEN_W]), 1];
    const filmEl = cuts.slice(0, -1).flatMap((c, i) => (i % 2 ? [] : [rect(svg, x + c * w, top + 22, (cuts[i + 1] - c) * w, 18, { cls: 'bluefill' })]));
    const coat = cuts.slice(0, -1).map((c, i) => rect(svg, x + c * w, top + 4, (cuts[i + 1] - c) * w, 18, { cls: i % 2 ? 'accentfill' : 'dimfill' }));
    const marked = coat.filter((_, i) => i % 2);
    const kept = coat.filter((_, i) => i % 2 === 0);
    // the film under the openings: what etching carves away
    const bare = OPENINGS.map((o) => rect(svg, x + o * w, top + 22, OPEN_W * w, 18, { cls: 'bluefill' }));
    const beams = OPENINGS.map((o) => polygon(svg, [[x + (o + OPEN_W / 2) * w - 30, 60], [x + (o + OPEN_W / 2) * w + 30, 60], [x + (o + OPEN_W) * w, top + 4], [x + o * w, top + 4]], { cls: 'accentfill', opacity: 0.35 }));
    hide([...filmEl, ...coat, ...bare, ...beams]);
    build.to(filmEl, { autoAlpha: 1, duration: 0.8 }, 0);
    build.to(bare, { autoAlpha: 1, duration: 0.8 }, 0);
    build.to(coat, { autoAlpha: 1, duration: 0.8 }, 1);
    build.to(beams, { autoAlpha: 1, duration: 0.4, yoyo: true, repeat: 1 }, 2);
    build.to(marked, { autoAlpha: 0, duration: 0.8 }, 3);
    build.to(bare, { autoAlpha: 0, duration: 0.8 }, 4);
    build.to(kept, { autoAlpha: 0, duration: 0.8 }, 5);
    build.to(filmEl, { attr: { class: 'accentfill' }, duration: 0.01 }, 5.8);
    // what is happening, named from where the playhead is (so scrubbing back names it right too)
    const step = tag(svg, CX, 120, '');
    const names = ['a very thin film is laid down', 'the light-sensitive coating on top', 'the pattern is printed', 'the marked coating washes away', 'the bare film is carved away: etching', 'clean, measure: one layer done'];
    steps(build, [0.01, 1.01, 2.01, 3.01, 4.01, 5.01], (n) => void (step.textContent = names[n - 1] ?? ''));
    const handle = scrubber(ctx, {
      x: 300,
      y: 560,
      w: 1000,
      timeline: build,
      ticks: [
        { at: 0.05, label: film },
        { at: 0.38, label: print },
        { at: 0.72, label: etch },
      ],
      strings: { hint: 'Drag to step through', aria: 'Step through one layer' },
    });
    let touched = false;
    ctx.overlay.querySelector('.kit-slider')?.addEventListener('pointerdown', () => (touched = true));
    const walk = { v: 0 };
    const follow = () => {
      if (!touched) handle.demo(walk.v);
    };
    // the narrator walks the loop: film and coating and print, then wash, then etch, then clean
    tl.to(walk, { v: 3 / 6, duration: Math.max(2, P.end[3] - P.at[3]), ease: 'none', onUpdate: follow }, P.in(3, 0));
    tl.to(walk, { v: 4 / 6, duration: 1, ease: 'none', onUpdate: follow }, P.in(4, 0.1));
    tl.to(walk, { v: 5 / 6, duration: 1, ease: 'none', onUpdate: follow }, P.in(5, 0.1));
    tl.to(walk, { v: 1, duration: 1, ease: 'none', onUpdate: follow }, P.in(6, 0.1));
    ctx.touch({
      ...handle,
      nudge: (dir) => {
        touched = true;
        handle.nudge?.(dir);
      },
    });
  },

  // The slice grows upward, layer by layer: fine structures in the silicon at the bottom; above, grooves filled with copper, levelled flat.
  '4.2': (ctx) => {
    const { svg, tl } = ctx;
    const P = pace(ctx);
    const x = 400;
    const w = 800;
    const floor = 560;
    rect(svg, x, floor - 60, w, 60, { cls: 'solid' });
    tag(svg, x + w + 90, floor - 25, 'silicon');
    // switches, in the silicon itself
    const fine = g(svg);
    for (let i = 0; i < 40; i++) rect(fine, x + 10 + i * 19.5, floor - 70, 8, 22, { cls: 'accentfill' });
    tag(fine, x - 90, floor - 55, 'switches');
    hide(fine);
    show(tl, fine, P.in(3, 0.1));
    // wire layers: a film, grooves, copper, polished flat
    const layers = Array.from({ length: 9 }, (_, k) => {
      const y = floor - 100 - k * 44;
      const el = g(svg);
      rect(el, x, y, w, 30, { cls: 'dimfill' });
      const n = Math.max(3, 16 - k * 1.5);
      const copper = Array.from({ length: Math.floor(n) }, (_, i) => rect(el, x + 20 + i * ((w - 40) / Math.floor(n)), y + 4, Math.min(60, (w - 40) / n - 10) + k * 3, 22, { cls: 'copper' }));
      return { el, copper };
    });
    const wiresTag = tag(svg, x - 90, floor - 260, 'wires');
    hide([...layers.map((l) => l.el), wiresTag]);
    // again, and again: the stack grows while the loop repeats
    layers.forEach((l, k) => {
      const at = P.in(2, 0.1) + k * (Math.max(2.4, P.end[2] - P.at[2]) / layers.length);
      tl.fromTo(l.el, { autoAlpha: 0, y: -20 }, { autoAlpha: 1, y: 0, duration: 0.35 }, at);
    });
    show(tl, wiresTag, P.in(4, 0));
    // one wire layer, in close-up: a groove fills with copper and is polished flat
    const top = layers[layers.length - 1];
    tl.fromTo(top.copper, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1.25, duration: 0.8, stagger: 0.03 }, P.in(4, 0.3));
    tl.to(top.copper, { scaleY: 1, duration: 0.4 }, P.in(4, 0.7));
  },

  // One wafer travels a long looping line of small stations. The EUV station lights up only a few times along the way.
  '4.3': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [months] = labels(shot);
    // the stack: only the finest layers, near the bottom, need the tin light
    const stack = g(svg);
    for (let k = 0; k < 8; k++) rect(stack, 600, 470 - k * 40, 400, 30, { cls: k < 2 ? 'accentfill' : 'dimfill' });
    const t1 = tag(stack, 1150, 455, '← the tin light');
    const t2 = tag(stack, 1150, 255, '← an older, blunter light');
    hide([t1, t2]);
    show(tl, t1, P.in(2, 0));
    show(tl, t2, P.in(3, 0.2));
    gone(tl, stack, P.in(4, 0));
    // the fab: a long looping line of stations
    const route = `M200 160 H1400 Q1460 160 1460 220 V260 Q1460 320 1400 320 H200 Q140 320 140 380 V420 Q140 480 200 480 H1400`;
    const line_ = path(svg, route, { cls: 'dimline' });
    const st: SVGRectElement[] = [];
    for (let i = 0; i < 12; i++) st.push(crect(svg, 240 + i * 105, 160, 34, 34, { rx: 5, cls: 'solid' }));
    for (let i = 0; i < 12; i++) st.push(crect(svg, 1395 - i * 105, 320, 34, 34, { rx: 5, cls: 'solid' }));
    for (let i = 0; i < 12; i++) st.push(crect(svg, 240 + i * 105, 480, 34, 34, { rx: 5, cls: 'solid' }));
    const euv = [st[3], st[16], st[29]];
    for (const e of euv) e.setAttribute('class', 'accent');
    const fabTag = tag(svg, CX, 90, 'a fab: hundreds of steps');
    hide([line_, ...st, fabTag]);
    show(tl, [line_, ...st, fabTag], P.in(4, 0));
    const w = circle(svg, 200, 160, 14, { cls: 'ink' });
    hide(w);
    const len = (line_ as SVGPathElement).getTotalLength?.() ?? 4000;
    const go = { d: 0 };
    tl.set(w, { autoAlpha: 1 }, P.in(4, 0.3));
    tl.to(go, {
      d: 1,
      duration: Math.max(4, P.total - P.in(4, 0.3)),
      ease: 'none',
      onUpdate: () => {
        const pt = (line_ as SVGPathElement).getPointAtLength?.(go.d * len);
        if (pt) gsap.set(w, { attr: { cx: pt.x, cy: pt.y } });
      },
    }, P.in(4, 0.3));
    euv.forEach((e, i) => tl.fromTo(e, { attr: { class: 'accent' } }, { attr: { class: 'accentfill glow' }, duration: 0.3, yoyo: true, repeat: 1 }, P.in(4, 0.3) + (0.1 + i * 0.36) * Math.max(4, P.total - P.in(4, 0.3))));
    const m = lab(svg, CX, 590, months, 30);
    hide(m);
    show(tl, m, P.in(6, 0.1));
  },

  // Two cubes of air side by side. One swarms with drifting dots. The other is almost perfectly empty.
  '4.4': (ctx) => {
    const { svg, tl, shot, loop, rand } = ctx;
    const P = pace(ctx);
    const [city, clean] = labels(shot);
    // a speck lands on a wire and breaks it
    const wire = g(svg);
    const left = line(wire, 300, CY, 790, CY, { cls: 'accent thick' });
    const right = line(wire, 810, CY, 1300, CY, { cls: 'accent thick' });
    const speck = circle(wire, CX, 40, 10, { cls: 'ink' });
    hide(wire);
    show(tl, wire, P.in(2, 0));
    tl.fromTo(speck, { attr: { cy: 40 } }, { attr: { cy: CY }, duration: 1, ease: 'power1.in' }, P.in(2, 0.1));
    tl.to([left, right], { attr: { class: 'dimline thick' }, duration: 0.2 }, P.in(2, 0.1) + 1);
    gone(tl, wire, P.in(3, 0));
    // two cubes of air
    const cube = (cx: number) => {
      const el = g(svg);
      rect(el, cx - 160, 140, 280, 280, { cls: 'dimline' });
      rect(el, cx - 120, 100, 280, 280, { cls: 'faint' });
      line(el, cx - 160, 140, cx - 120, 100, { cls: 'faint' });
      line(el, cx + 120, 140, cx + 160, 100, { cls: 'faint' });
      line(el, cx + 120, 420, cx + 160, 380, { cls: 'faint' });
      return el;
    };
    const a = cube(500);
    const b = cube(1100);
    const swarm = g(a);
    for (let i = 0; i < 140; i++) {
      const d = circle(swarm, 360 + rand() * 260, 160 + rand() * 240, 2.5, { cls: 'soft' });
      loop().to(d, { x: (rand() - 0.5) * 30, y: (rand() - 0.5) * 30, duration: 2 + rand() * 2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
    }
    const la = lab(svg, 480, 480, city, 24);
    const lb = lab(svg, 1080, 480, clean, 24);
    hide([a, b, la, lb]);
    show(tl, [a, la], P.in(4, 0));
    show(tl, [b, lb], P.in(5, 0));
  },

  // A wafer of small squares: some light up, some stay dark; then it separates along its grid. A percentage sits beneath, unfilled.
  '4.5': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [die, yieldName] = labels(shot);
    const w = testWafer(svg, CX, CY - 10, 230, (i) => (i * 7) % 10 < 7);
    tl.from(w.el, { autoAlpha: 0, duration: 0.5 }, P.in(0, 0));
    // tested: some work, some don't
    tl.to(w.good, { attr: { class: 'accentfill' }, duration: 0.3, stagger: 0.02 }, P.in(1, 0.1));
    // cut apart along the grid
    w.squares.forEach((sq) => {
      const x = Number(sq.getAttribute('x')) - CX;
      const y = Number(sq.getAttribute('y')) - (CY - 10);
      tl.to(sq, { x: x * 0.12, y: y * 0.12, duration: 0.8, ease: 'power2.out' }, P.in(1, 0.6));
    });
    const one = w.squares[Math.floor(w.squares.length / 2)];
    const dl = lab(svg, CX + 330, CY - 150, die, 26);
    const leader = line(svg, CX + 290, CY - 140, CX + 20, CY - 20, { cls: 'accent thin' });
    hide([dl, leader]);
    show(tl, [dl, leader], P.in(2, 0.1));
    tl.to(one, { attr: { class: 'accent thick' }, duration: 0.2 }, P.in(2, 0.1));
    const y = g(svg);
    lab(y, CX - 60, 580, yieldName, 28);
    crect(y, CX + 70, 570, 70, 40, { rx: 6, cls: 'dimline dash' });
    lab(y, CX + 125, 580, '%', 28);
    hide(y);
    show(tl, y, P.in(4, 0.1));
  },

  // A wafer labelled Samsung. Only one or two squares in every ten light up.
  '4.6': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [samsung, year, share] = labels(shot);
    const w = testWafer(svg, 520, CY - 20, 230, (i) => (i * 7) % 10 < 1.5);
    const l = lab(svg, 520, CY + 260, `${samsung} · ${year}`, 26);
    tl.from([w.el, l], { autoAlpha: 0, duration: 0.5 }, P.in(1, 0));
    tl.to(w.good, { attr: { class: 'accentfill' }, duration: 0.3, stagger: 0.05 }, P.in(3, 0.3));
    const s = lab(svg, 1000, CY, share, 44);
    s.setAttribute('text-anchor', 'start');
    hide(s);
    show(tl, s, P.in(3, 0.6));
  },

  // A second wafer beside Samsung's, labelled TSMC, visibly fuller, with no count. Then one good die lifts off it, glowing.
  '4.7': (ctx) => {
    const { svg, tl, shot, rand } = ctx;
    const P = pace(ctx);
    const [tsmc] = labels(shot);
    const sam = testWafer(svg, 480, CY - 20, 200, (i) => (i * 7) % 10 < 1.5);
    for (const sq of sam.good) sq.setAttribute('class', 'accentfill');
    tag(svg, 480, CY + 220, '(from before)');
    const t = testWafer(svg, 1120, CY - 20, 200, () => rand() < 0.8);
    const tl_ = lab(svg, 1120, CY + 230, tsmc, 28);
    hide([t.el, tl_]);
    show(tl, [t.el, tl_], P.in(0, 0.2));
    tl.to(t.good, { attr: { class: 'accentfill' }, duration: 0.3, stagger: 0.012 }, P.in(1, 0.1));
    // one good die lifts off, glowing
    const lift = crect(svg, 1120, CY - 20, 34, 34, { rx: 3, cls: 'accentfill glow' });
    hide(lift);
    tl.set(lift, { autoAlpha: 1 }, P.in(6, 0));
    tl.to(lift, { y: -160, scale: 2.4, transformOrigin: '50% 50%', duration: 1.4, ease: 'power2.out' }, P.in(6, 0));
  },
};

