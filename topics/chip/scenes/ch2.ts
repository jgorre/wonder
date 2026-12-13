import { circle, crect, g, line, path, polygon, rect, text } from '../../../src/engine/svg';
import type { Scene, Timeline } from '../../../src/engine/types';
import { CX, CY, dots, factory, gone, hide, lab, labels, pace, printSetup, show, tag, wafer } from '../parts';

/** A pattern: a few cut-out shapes on a plate (the mask's pattern, or the stencil's). */
function pattern(p: Element, cx: number, cy: number, w: number, h: number, cls = 'accent') {
  const el = g(p);
  crect(el, cx - w * 0.28, cy, w * 0.2, h * 0.5, { cls });
  crect(el, cx, cy - h * 0.12, w * 0.16, h * 0.26, { cls });
  crect(el, cx + w * 0.26, cy + h * 0.08, w * 0.22, h * 0.3, { cls });
  line(el, cx - w * 0.18, cy, cx + w * 0.15, cy + h * 0.08, { cls });
  return el;
}

/** The drawing: a fine glowing line plan of switches and wires. */
function drawing(p: Element, cx: number, cy: number, w: number, h: number, rand: () => number, density = 1) {
  const el = g(p);
  crect(el, cx, cy, w, h, { rx: 6, cls: 'solid' });
  const n = Math.round(14 * density);
  for (let i = 1; i < n; i++) line(el, cx - w / 2 + 14, cy - h / 2 + (i * h) / n, cx + w / 2 - 14, cy - h / 2 + (i * h) / n, { cls: 'blue thin', opacity: 0.5 });
  for (let i = 0; i < 26 * density; i++) {
    const x = cx - w / 2 + 20 + rand() * (w - 60);
    const y = cy - h / 2 + 16 + rand() * (h - 40);
    crect(el, x, y, 12 + rand() * 30, 8 + rand() * 16, { cls: 'blue' });
  }
  return el;
}

/** The printing setup, with its three parts named from the script's label (PATTERN · LIGHT · SURFACE). */
function setupWithNames(p: Element, cx: number, top: number, names: string[], scale = 1) {
  const s = printSetup(p, cx, top, scale);
  const [pn, ln, sn] = names;
  const nameEls = [
    lab(s.el, -220, 48, pn, 20),
    lab(s.el, -220, 178, ln, 20),
    lab(s.el, -220, 338, sn, 20),
  ];
  for (const n of nameEls) n.setAttribute('text-anchor', 'end');
  return { ...s, nameEls };
}

/** The light in the middle slot: a lamp and a beam down to the surface. */
function lamp(p: Element, cx: number, top: number) {
  const el = g(p);
  circle(el, cx, top + 170, 30, { cls: 'accentfill glow' });
  const beam = polygon(el, [
    [cx - 120, top + 70],
    [cx + 120, top + 70],
    [cx + 140, top + 305],
    [cx - 140, top + 305],
  ], { cls: 'accentfill', opacity: 0.18 });
  return { el, beam };
}

/** Workers lighting, on an idle loop: a few stars one after another (an ordinary chip), or a dense field in waves (an AI chip). */
function workers(loop: Timeline, p: Element, cx: number, cy: number, r: number, kind: 'few' | 'many') {
  const el = g(p);
  circle(el, cx, cy, r, { cls: 'solid' });
  if (kind === 'few') {
    const stars = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.55 : r * 0.3;
      return circle(el, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 11, { cls: 'soft' });
    });
    stars.forEach((s, i) => loop.fromTo(s, { attr: { class: 'accentfill glow' } }, { attr: { class: 'soft' }, duration: 0.3, ease: 'steps(1)' }, i * 0.3));
  } else {
    const field = dots(el, cx - r * 0.7, cy - r * 0.7, r * 1.4, r * 1.4, 13, 3).filter((d) => Math.hypot(Number(d.getAttribute('cx')) - cx, Number(d.getAttribute('cy')) - cy) < r * 0.9);
    loop.to(field, { attr: { class: 'accentfill' }, duration: 0.4, ease: 'steps(1)', yoyo: true, repeat: 1, stagger: { each: 0.004, from: 'start' } }, 0);
    loop.to({}, { duration: 1.6 });
  }
  return el;
}

/** Chapter 2: Printed with light */
export const ch2: Record<string, Scene> = {
  // The printing setup: a pattern, a beam, a surface. The light comes on and the whole pattern lands at the same instant.
  '2.1': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const names = labels(shot);
    const top = 120;
    const s = setupWithNames(svg, 1100, top, names);
    const pat = pattern(svg, 1100, top + 40, 260, 60);
    const light = lamp(svg, 1100, top);
    const landed = pattern(svg, 1100, top + 330, 300, 50);
    hide([s.el, pat, light.el, landed]);
    show(tl, [s.el, pat], P.in(0, 0.1));
    show(tl, light.el, P.in(1, 0.1), 0.25);
    // the stencil: a lamp, a cut-out, the shape on the wall
    const stencil = g(svg);
    circle(stencil, 140, CY, 24, { cls: 'accentfill glow' });
    tag(stencil, 140, CY + 70, 'lamp');
    rect(stencil, 330, CY - 120, 16, 240, { cls: 'solid' });
    polygon(stencil, [[338, CY - 36], [362, CY], [338, CY + 36], [314, CY]], { cls: 'accentfill' });
    tag(stencil, 338, CY + 160, 'cut-out');
    rect(stencil, 600, CY - 160, 16, 320, { cls: 'solid' });
    polygon(stencil, [[600, CY - 70], [646, CY], [600, CY + 70], [554, CY]], { cls: 'accentfill', opacity: 0.8 });
    tag(stencil, 608, CY + 200, 'wall');
    polygon(stencil, [[164, CY - 10], [600, CY - 80], [600, CY + 80], [164, CY + 10]], { cls: 'accentfill', opacity: 0.08 });
    hide(stencil);
    show(tl, stencil, P.in(2, 0.05), 0.6);
    gone(tl, stencil, P.in(4, 0));
    // the pattern lands on the coating, whole, at once
    tl.set(landed, { autoAlpha: 1 }, P.in(4, 0.5));
    tl.fromTo(light.beam, { opacity: 0.18 }, { opacity: 0.4, duration: 0.3, yoyo: true, repeat: 1 }, P.in(4, 0.45));
    // ten details or ten billion: the same single moment
    const many = g(svg);
    for (let i = 0; i < 60; i++) crect(many, 970 + (i % 12) * 23, top + 316 + Math.floor(i / 12) * 7, 14, 3, { cls: 'accentfill' });
    hide(many);
    tl.set(many, { autoAlpha: 1 }, P.in(6, 0.6));
    tl.set(landed, { autoAlpha: 0 }, P.in(6, 0.6));
  },

  // The printed pattern lifts off the surface and becomes a fine glowing line drawing.
  '2.2': (ctx) => {
    const { svg, tl, rand } = ctx;
    const P = pace(ctx);
    const small = pattern(svg, CX, 520, 300, 50);
    const plan = drawing(svg, CX, CY - 20, 760, 400, rand);
    hide(plan);
    tl.to(small, { y: -200, autoAlpha: 0, duration: 1, ease: 'power2.in' }, P.in(1, 0));
    tl.fromTo(plan, { autoAlpha: 0, scale: 0.4, svgOrigin: `${CX} 520` }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'power2.out' }, P.in(1, 0.2));
    const denser = drawing(svg, CX, CY - 20, 760, 400, rand, 3);
    hide(denser);
    show(tl, denser, P.in(2, 0.4), 1.2);
    const t = tag(svg, CX, CY + 220, 'the drawing: every switch, every wire');
    hide(t);
    show(tl, t, P.in(1, 0.6));
  },

  // Two circles side by side. Left: a few bright stars, lighting one after another. Right: a dense field firing together in waves.
  '2.3': (ctx) => {
    const { svg, tl, shot, loop } = ctx;
    const P = pace(ctx);
    const [ordinary, ai] = labels(shot);
    // on is one, off is zero
    const bits = g(svg);
    const values = [1, 0, 1, 1, 0, 1, 0, 0];
    values.forEach((v, i) => {
      crect(bits, 520 + i * 80, CY - 40, 56, 56, { rx: 8, cls: v ? 'accent' : 'dimline' });
      text(bits, 520 + i * 80, CY - 30, String(v), { cls: 'num', 'font-size': 28 });
    });
    tag(bits, CX, CY + 40, 'switches: on = 1, off = 0');
    // a table of numbers, multiplied and added all at once
    const table = g(svg);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) text(table, 440 + c * 80, 130 + r * 70, String((r * 7 + c * 3) % 10), { cls: 'num', 'font-size': 26, opacity: 0.8 });
    tag(table, CX, 500, 'tables of numbers, all at once');
    hide([bits, table]);
    show(tl, bits, P.in(0, 0.05));
    gone(tl, bits, P.in(1, 0));
    show(tl, table, P.in(1, 0.1));
    gone(tl, table, P.in(2, 0));
    const left = workers(loop(), svg, 480, CY - 10, 200, 'few');
    const right = workers(loop(), svg, 1120, CY - 10, 200, 'many');
    const la = lab(svg, 480, CY + 250, ordinary, 24);
    const ra = lab(svg, 1120, CY + 250, ai, 24);
    hide([left, right, la, ra]);
    show(tl, [left, la], P.in(2, 0.3));
    show(tl, [right, ra], P.in(2, 0.6));
  },

  // The line drawing with NVIDIA's name beneath it slides across a dark gap to an empty factory outline labelled TSMC.
  '2.4': (ctx) => {
    const { svg, tl, shot, rand } = ctx;
    const P = pace(ctx);
    const [nvidia, tsmc] = labels(shot);
    const plan = g(svg);
    drawing(plan, 420, CY - 40, 420, 260, rand);
    const nv = lab(plan, 420, CY + 140, nvidia, 30);
    hide(nv);
    show(tl, nv, P.in(1, 0));
    // NVIDIA owns no factory
    const none = factory(svg, 420, CY + 260, 150, 'dimline dash');
    const cross = line(svg, 340, CY + 160, 500, CY + 270, { cls: 'dimline' });
    hide([none, cross]);
    show(tl, [none, cross], P.in(4, 0.1));
    gone(tl, [none, cross], P.in(6, 0));
    const fab = factory(svg, 1200, CY + 120, 340, 'dimline');
    const ts = lab(svg, 1200, CY + 170, tsmc, 30);
    hide([fab, ts]);
    show(tl, [fab, ts], P.in(6, 0.2));
    tl.to(plan, { x: 780, scale: 0.6, svgOrigin: `420 ${CY}`, duration: 1.4, ease: 'power2.inOut' }, P.in(6, 0.45));
  },

  // The drawing hardens into a short stack of plates. One plate moves into the pattern slot; the light and surface slots pulse, empty.
  '2.5': (ctx) => {
    const { svg, tl, shot, rand, loop } = ctx;
    const P = pace(ctx);
    const [masks] = labels(shot);
    const file = g(svg);
    path(file, `M380 ${CY - 120} h150 l50 50 v190 h-200 Z`, { cls: 'solid' });
    tag(file, 480, CY + 160, 'a computer file');
    drawing(file, 480, CY - 10, 150, 120, rand, 0.5);
    const stack = g(svg);
    for (let i = 0; i < 5; i++) rect(stack, 380, CY - 20 - i * 18, 220, 14, { rx: 3, cls: 'solid' });
    lab(stack, 490, CY + 60, masks, 24);
    const plate = rect(svg, 380, CY - 20 - 5 * 18, 220, 14, { rx: 3, cls: 'accent' });
    hide([stack, plate]);
    show(tl, stack, P.in(1, 0.2));
    tl.to(file, { autoAlpha: 0, duration: 0.5 }, P.in(1, 0.2));
    const s = setupWithNames(svg, 1150, 120, ['', '', ''], 1);
    hide(s.el);
    show(tl, s.el, P.in(1, 0.6));
    show(tl, plate, P.in(1, 0.6));
    tl.to(plate, { x: 1150 - 130 - 380, y: 160 - (CY - 20 - 90), scaleX: 260 / 220, duration: 1.2, ease: 'power2.inOut' }, P.in(1, 0.75));
    tl.set(s.slots.pattern, { attr: { class: 'accent' } }, P.in(1, 0.75) + 1.2);
    // the light and the surface: empty, softly pulsing
    loop().to([s.slots.light, s.slots.surface], { opacity: 0.35, duration: 0.9, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    const q = tag(svg, 1150, 520, 'a light?  a surface?');
    hide(q);
    show(tl, q, P.in(2, 0.3));
  },
};

/** Interlude: The surface */
export const interlude: Record<string, Scene> = {
  // Sand glows and merges into a tall cylinder. A thin slice comes off, tilts flat (a grid of squares) and drops into the surface slot.
  'I.1': (ctx) => {
    const { svg, tl, shot, rand } = ctx;
    const P = pace(ctx);
    const [waferName] = labels(shot);
    const sand = g(svg);
    const grains = Array.from({ length: 90 }, () => circle(sand, 300 + rand() * 260, 470 + rand() * 60, 4 + rand() * 3, { cls: 'soft' }));
    const sandTag = tag(sand, 430, 580, 'sand');
    hide(sand);
    show(tl, sand, P.in(1, 0));
    tl.to(grains, { attr: { class: 'accentfill' }, duration: 0.3, stagger: 0.005 }, P.in(1, 0.4));
    // purified, grown into one crystal
    const crystal = g(svg);
    crect(crystal, 430, CY - 20, 160, 360, { rx: 70, cls: 'solid' });
    crect(crystal, 430, CY - 20, 160, 360, { rx: 70, cls: 'accent' });
    tag(crystal, 430, CY + 190, 'one large crystal');
    hide(crystal);
    tl.to(grains, { attr: { cx: 430, cy: CY - 20 }, autoAlpha: 0, duration: 1.1, ease: 'power2.in', stagger: 0.004 }, P.in(2, 0.05));
    show(tl, crystal, P.in(2, 0.3), 0.7);
    gone(tl, sandTag, P.in(2, 0.3));
    // a slice comes off and tilts flat
    const slice = g(svg);
    const disc = wafer(slice, 1000, CY - 20, 200, 9);
    const name = lab(slice, 1000, CY + 230, waferName, 28);
    hide([slice, name]);
    tl.fromTo(slice, { autoAlpha: 0, scaleX: 0.12, x: -470, svgOrigin: `1000 ${CY - 20}` }, { autoAlpha: 1, scaleX: 1, x: 0, duration: 1.2, ease: 'power2.inOut' }, P.in(2, 0.75));
    tl.fromTo(disc.squares, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, stagger: 0.01 }, P.in(3, 0.1));
    show(tl, name, P.in(2, 0.75) + 1);
    // it drops into the surface slot of the printing setup
    const s = printSetup(svg, 1360, 160, 0.5);
    hide(s.el);
    show(tl, s.el, P.in(4, 0));
    // (into the surface slot: the setup's slot is at 1360, 325)
    tl.to(slice, { scale: 0.18, x: 360, y: 45, duration: 1, ease: 'power2.inOut' }, P.in(4, 0.15));
    tl.set(s.slots.surface, { attr: { class: 'accent' } }, P.in(4, 0.15) + 1);
  },

  // A field of dots, two in every hundred the wrong colour. It deepens and widens enormously until one wrong dot is left, far off.
  'I.2': (ctx) => {
    const { svg, tl, shot, rand } = ctx;
    const P = pace(ctx);
    const [ordinary, chipGrade] = labels(shot);
    // a switch: a channel in the silicon, a gate above it
    const sw = g(svg);
    rect(sw, 500, CY + 40, 600, 120, { cls: 'solid' });
    tag(sw, CX, CY + 200, 'silicon');
    const channel = rect(sw, 600, CY + 40, 400, 26, { cls: 'dimfill' });
    crect(sw, CX, CY - 10, 220, 60, { rx: 6, cls: 'accent' });
    tag(sw, CX, CY - 60, 'gate');
    const flow = Array.from({ length: 8 }, (_, i) => circle(sw, 610 + i * 50, CY + 53, 6, { cls: 'accentfill' }));
    hide([sw, ...flow]);
    show(tl, sw, P.in(1, 0));
    tl.fromTo(flow, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 30, duration: 1.2, stagger: 0.08, ease: 'none' }, P.in(1, 0.5));
    tl.to(channel, { attr: { class: 'accentfill' }, duration: 0.3 }, P.in(1, 0.5));
    gone(tl, sw, P.in(2, 0.6));
    gone(tl, flow, P.in(2, 0.6));
    // ninety-eight percent: two in every hundred are wrong
    const field = g(svg);
    const all = dots(field, 400, 60, 800, 500, 40, 7);
    all.forEach((d, i) => {
      if ((i * 37) % 100 < 2) d.setAttribute('class', 'wrongfill');
    });
    const a = lab(svg, CX, 600, ordinary, 34);
    hide([field, a]);
    show(tl, [field, a], P.in(3, 0));
    // purified: the field deepens and widens until a single wrong dot is left, far off
    const deep = g(svg);
    const fine = dots(deep, 0, 0, 1600, 600, 16, 2);
    const far = Math.floor(rand() * fine.length * 0.3 + fine.length * 0.55);
    fine[far].setAttribute('class', 'wrongfill');
    fine[far].setAttribute('r', '4');
    hide(deep);
    tl.to(field, { scale: 0.25, svgOrigin: `${CX} ${CY}`, autoAlpha: 0, duration: 1.6, ease: 'power2.in' }, P.in(4, 0.1));
    show(tl, deep, P.in(4, 0.4), 1.2);
    const b = lab(svg, CX, 600, chipGrade, 34);
    // (a dark band behind the label, so the field of dots does not run through it)
    const band = rect(svg, CX - 220, 560, 440, 56, { rx: 8, fill: 'var(--bg)', stroke: 'none' });
    svg.insertBefore(band, b);
    hide(band);
    show(tl, band, P.in(4, 0.4));
    hide(b);
    gone(tl, a, P.in(4, 0.3));
    show(tl, b, P.in(4, 0.6));
  },
};

