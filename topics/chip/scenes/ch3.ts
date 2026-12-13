import { gsap } from 'gsap';
import { createZoomStack, zoom } from '../../../src/engine/kit';
import { circle, crect, ellipse, g, line, path, polygon, rect, wavePath } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { CX, CY, factory, gone, hide, lab, labels, pace, pop, printSetup, show, tag, ticks, wafer, wave } from '../parts';

/** Pixels per nanometre in 3.1 and 3.2: one switch's room (48 nm) is this wide. */
const ROOM_PX = 72;
const PX_PER_NM = ROOM_PX / 48;

/** A tin drop's path across the chamber, and the place where the laser meets it. */
const HIT = { x: 900, y: CY - 20 };

/** Chapter 3: The light */
export const ch3: Record<string, Scene> = {
  // The setup with only its light slot empty. A blue wave rolls in, its wavelength marked; one ripple covers nine switches.
  '3.1': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [wl] = labels(shot);
    const s = printSetup(svg, 1420, 40, 0.42);
    s.slots.pattern.setAttribute('class', 'accent');
    s.slots.surface.setAttribute('class', 'accent');
    tag(svg, 1420, 230, 'the light: still empty');
    // a blue wave rolls in
    const w = wave(svg, 100, 1200, 200, 60, 436 * PX_PER_NM * 0.6, 'blue thick');
    tl.fromTo(w, { autoAlpha: 0, x: -300 }, { autoAlpha: 1, x: 0, duration: 1.4, ease: 'power2.out' }, P.in(2, 0));
    // the gap between two ripples, marked
    const span = 436 * PX_PER_NM * 0.6;
    const x0 = 100 + span * 0.25;
    const mark = g(svg);
    line(mark, x0, 110, x0 + span, 110, { cls: 'accent' });
    line(mark, x0, 98, x0, 122, { cls: 'accent' });
    line(mark, x0 + span, 98, x0 + span, 122, { cls: 'accent' });
    lab(mark, x0 + span / 2, 92, wl, 22);
    hide(mark);
    show(tl, mark, P.in(2, 0.5));
    // a brush: thick against fine detail
    const brush = g(svg);
    line(brush, 300, 380, 700, 380, { cls: 'blue', 'stroke-width': 40 });
    line(brush, 900, 380, 1300, 380, { cls: 'accent', 'stroke-width': 3 });
    tag(brush, 500, 440, 'a thick brush');
    tag(brush, 1100, 440, 'a fine detail');
    hide(brush);
    show(tl, brush, P.in(3, 0.1));
    gone(tl, brush, P.in(4, 0));
    // the hair's switches return: one blue ripple covers nine of them
    const row = g(svg);
    ticks(row, 300, 300 + ROOM_PX * 12, 420, 70, 12);
    tag(row, 300 + ROOM_PX * 6, 500, 'switches, side by side (from the hair)');
    const ripple = path(row, wavePath(300, 300 + ROOM_PX * 9, 340, 30, ROOM_PX * 9), { cls: 'blue thick' });
    hide(row);
    show(tl, row, P.in(4, 0.15));
    tl.from(ripple, { autoAlpha: 0, duration: 0.6 }, P.in(4, 0.5));
  },

  // A scale the viewer can drag through three kinds of light. The marker holds one switch's room; the ripples get tighter at each stop.
  '3.2': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [blue, uv, euv, room] = labels(shot);
    const stops = [436, 193, 13.5];
    // the zoom's three stops (its geometry is not drawn: the wave below is the picture)
    const stack = createZoomStack(svg, [
      { name: blue, draw: () => {}, portal: { x: 700, y: 350, w: 200 } },
      { name: uv, draw: () => {}, portal: { x: 700, y: 350, w: 200 } },
      { name: euv, draw: () => {} },
    ]);
    stack.el.style.display = 'none';
    const y = 220;
    const w = path(svg, '', { cls: 'blue thick' });
    const now = lab(svg, CX, 90, '', 30);
    const draw = (z: number) => {
      const j = Math.min(1, Math.floor(z));
      const f = z - j;
      const nm = stops[j] * (stops[j + 1] / stops[j]) ** f;
      w.setAttribute('d', wavePath(100, 1500, y, 70, nm * PX_PER_NM));
      w.setAttribute('class', z < 0.5 ? 'blue thick' : z < 1.5 ? 'violet thick' : 'uv thick');
      // the name of the light, at each stop
      const near = Math.round(z);
      now.textContent = Math.abs(z - near) < 0.08 ? [blue, uv, euv][near] : '';
    };
    // the room one switch has: a fixed marker under the wave
    const marker = g(svg);
    rect(marker, CX - ROOM_PX / 2, 330, ROOM_PX, 60, { cls: 'accent' });
    line(marker, CX - ROOM_PX / 2, 300, CX - ROOM_PX / 2, 420, { cls: 'accent thin' });
    line(marker, CX + ROOM_PX / 2, 300, CX + ROOM_PX / 2, 420, { cls: 'accent thin' });
    lab(marker, CX, 460, room, 22);
    hide([w, marker]);
    show(tl, marker, P.in(2, 0));
    show(tl, w, P.in(3, 0));
    let touched = false;
    const handle = zoom(ctx, { stack, from: 0, to: 2, x: 300, y: 540, w: 1000, strings: { hint: 'Drag through the light', aria: 'Light' }, onChange: draw });
    draw(0);
    // the narrator walks the scale, stop by stop, until the viewer takes hold of it
    const take = () => (touched = true);
    ctx.overlay.querySelector('.kit-slider')?.addEventListener('pointerdown', take);
    window.addEventListener('wheel', take, { passive: true });
    ctx.onCleanup(() => window.removeEventListener('wheel', take));
    const walk = { v: 0 };
    const follow = () => {
      if (!touched) handle.demo(walk.v);
    };
    tl.to(walk, { v: 0.5, duration: 1.6, ease: 'power2.inOut', onUpdate: follow }, P.in(4, 0));
    tl.to(walk, { v: 1, duration: 2, ease: 'power2.inOut', onUpdate: follow }, P.in(6, 0));
    ctx.touch({
      ...handle,
      nudge: (dir) => {
        touched = true;
        handle.nudge?.(dir);
      },
    });
  },

  // Tin spheres cross the dark. One flattens, then bursts into a single brilliant point of light. Flash rate kept gentle.
  '3.3': (ctx) => {
    const { svg, tl, loop } = ctx;
    const P = pace(ctx);
    const chamber = crect(svg, CX, CY - 20, 1300, 420, { rx: 30, cls: 'dimline' });
    tag(svg, CX, CY + 220, 'a chamber');
    hide(chamber);
    show(tl, chamber, P.in(1, 0));
    // the stream of drops, idle
    const stream = g(svg);
    for (let i = 0; i < 6; i++) {
      const d = circle(stream, 160, HIT.y, 9, { cls: 'soft' });
      loop().fromTo(d, { attr: { cx: 160 } }, { attr: { cx: 1440 }, duration: 3, ease: 'none', repeat: -1, delay: i * 0.5 }, 0);
    }
    hide(stream);
    show(tl, stream, P.in(2, 0));
    const tinTag = tag(svg, 300, HIT.y - 40, 'tin drops');
    hide(tinTag);
    show(tl, tinTag, P.in(2, 0.2));
    // one drop: hit, flattened, then a stronger pulse and a point of light
    const drop = ellipse(svg, HIT.x, HIT.y, 12, 12, { cls: 'accentfill' });
    const laser1 = line(svg, HIT.x, 640, HIT.x, HIT.y + 14, { 'stroke-width': 3, stroke: '#ff6b6b' });
    const laser2 = line(svg, HIT.x, 640, HIT.x, HIT.y + 14, { 'stroke-width': 7, stroke: '#ff6b6b' });
    const point = circle(svg, HIT.x, HIT.y, 26, { cls: 'accentfill glow' });
    const halo = circle(svg, HIT.x, HIT.y, 90, { cls: 'accentfill', opacity: 0 });
    hide([drop, laser1, laser2, point]);
    tl.set(drop, { autoAlpha: 1 }, P.in(3, 0));
    tl.fromTo(laser1, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.5 }, P.in(3, 0.35));
    tl.to(drop, { attr: { rx: 28, ry: 5 }, duration: 0.4, ease: 'power2.out' }, P.in(3, 0.4));
    tl.fromTo(laser2, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.6 }, P.in(4, 0.25));
    tl.set(drop, { autoAlpha: 0 }, P.in(4, 0.3));
    // (a soft swell, not a flash: well under the flash limit)
    tl.fromTo(point, { autoAlpha: 0, scale: 0.3, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power2.out' }, P.in(4, 0.3));
    tl.to(halo, { opacity: 0.25, duration: 0.6, yoyo: true, repeat: 1 }, P.in(5, 0.1));
    const plasma = tag(svg, HIT.x + 180, HIT.y - 60, 'plasma: light');
    hide(plasma);
    show(tl, plasma, P.in(4, 0.6));
  },

  // The beam dies inside a glass lens. Then the same beam in an empty chamber, bouncing cleanly off a curved mirror.
  '3.4': (ctx) => {
    const { svg, tl } = ctx;
    const P = pace(ctx);
    const glass = g(svg);
    ellipse(glass, 760, 180, 40, 130, { cls: 'blue' });
    tag(glass, 760, 350, 'glass lens');
    const beam1 = line(svg, 120, 180, 760, 180, { cls: 'accent thick' });
    hide([glass, beam1]);
    show(tl, glass, P.in(2, 0));
    tl.fromTo(beam1, { autoAlpha: 1, attr: { x2: 120 } }, { attr: { x2: 760 }, duration: 0.8, ease: 'none' }, P.in(2, 0.2));
    tl.to(beam1, { autoAlpha: 0.15, duration: 0.6 }, P.in(2, 0.6));
    // air swallows it too
    const air = g(svg);
    for (let i = 0; i < 50; i++) circle(air, 900 + (i % 10) * 60, 120 + Math.floor(i / 10) * 30, 3, { cls: 'dimfill' });
    const beam2 = line(svg, 900, 180, 1500, 180, { cls: 'accent thick' });
    tag(air, 1170, 350, 'air');
    hide([air, beam2]);
    show(tl, air, P.in(3, 0));
    tl.fromTo(beam2, { autoAlpha: 1, attr: { x2: 900 } }, { attr: { x2: 1250 }, duration: 0.8, ease: 'none' }, P.in(3, 0.2));
    tl.to(beam2, { autoAlpha: 0.1, duration: 0.6 }, P.in(3, 0.6));
    // a vacuum, and a mirror
    tl.to([glass, beam1, air, beam2], { autoAlpha: 0, duration: 0.5 }, P.in(4, 0));
    const vac = g(svg);
    crect(vac, CX, CY, 1100, 460, { rx: 24, cls: 'dimline dash' });
    tag(vac, CX, CY + 260, 'a vacuum: no air at all');
    path(vac, `M1150 160 Q 1210 300 1150 440`, { cls: 'ink', stroke: 'var(--ink)', 'stroke-width': 8, fill: 'none' });
    tag(vac, 1240, 300, 'mirror');
    const bounce = path(svg, `M300 220 L1160 300 L400 470`, { cls: 'accent thick' });
    hide([vac, bounce]);
    show(tl, vac, P.in(4, 0.15));
    tl.fromTo(bounce, { autoAlpha: 1, strokeDasharray: 2000, strokeDashoffset: 2000 }, { strokeDashoffset: 0, duration: 1.4, ease: 'none' }, P.in(4, 0.35));
  },

  // The mirror's edge stretches wide and becomes the outline of Germany. One barely visible bump on it is marked.
  '3.5': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [bump] = labels(shot);
    const edge = path(svg, `M560 ${CY} Q ${CX} ${CY - 60} 1040 ${CY}`, { stroke: 'var(--ink)', 'stroke-width': 6, fill: 'none' });
    const edgeTag = tag(svg, CX, CY + 60, 'a mirror’s edge');
    tl.from([edge, edgeTag], { autoAlpha: 0, duration: 0.5 }, P.in(0, 0));
    // scaled up to the size of a country
    const country = polygon(svg, [
      [700, 60], [790, 40], [880, 70], [930, 120], [960, 210], [930, 300], [990, 380], [960, 470], [880, 520], [790, 540], [700, 510], [650, 430], [600, 330], [630, 220], [660, 130],
    ], { cls: 'dimline' });
    const cTag = tag(svg, CX, 590, 'a mirror the size of Germany');
    hide([country, cTag]);
    tl.to(edge, { scaleX: 3, autoAlpha: 0, svgOrigin: `${CX} ${CY}`, duration: 1.2, ease: 'power2.in' }, P.in(2, 0.1));
    gone(tl, edgeTag, P.in(2, 0.1));
    tl.fromTo(country, { autoAlpha: 0, scale: 0.5, svgOrigin: `${CX} ${CY}` }, { autoAlpha: 1, scale: 1, duration: 1.2, ease: 'power2.out' }, P.in(2, 0.4));
    show(tl, cTag, P.in(2, 0.7));
    // its tallest bump
    const mark = g(svg);
    circle(mark, 960, 210, 3, { cls: 'accentfill' });
    circle(mark, 960, 210, 26, { cls: 'accent thin' });
    line(mark, 986, 200, 1120, 150, { cls: 'accent thin' });
    lab(mark, 1180, 150, bump, 30);
    hide(mark);
    pop(tl, mark, P.in(3, 0.2));
  },

  // One continuous beam path: tin flashes, mirror, mask (the light bounces off it), mirrors, wafer. A square lights, the wafer steps.
  '3.6': (ctx) => {
    const { svg, tl } = ctx;
    const P = pace(ctx);
    const pts: [number, number][] = [
      [180, 420],
      [420, 200],
      [800, 110],
      [1050, 260],
      [1250, 150],
      [1300, 430],
    ];
    const tin = circle(svg, pts[0][0], pts[0][1], 20, { cls: 'accentfill glow' });
    tag(svg, pts[0][0], pts[0][1] + 60, 'tin light');
    const parts = [
      { at: pts[1], name: 'mirror' },
      { at: pts[2], name: 'mask: a mirror with the pattern' },
      { at: pts[3], name: 'mirror' },
      { at: pts[4], name: 'mirror' },
    ].map(({ at: [x, y], name }) => {
      const el = g(svg);
      crect(el, x, y, 90, 16, { rx: 4, cls: 'solid' });
      tag(el, x, y - 26, name);
      return el;
    });
    const w = wafer(svg, pts[5][0], pts[5][1] + 60, 110, 7);
    tag(svg, pts[5][0], pts[5][1] + 200, 'the coated wafer');
    const beam = path(svg, `M${pts.map((p) => p.join(' ')).join(' L')}`, { cls: 'accent thick' });
    gsap.set(beam, { strokeDasharray: 2400, strokeDashoffset: 2400 });
    tl.fromTo(tin, { autoAlpha: 0.3 }, { autoAlpha: 1, duration: 0.3, repeat: 3, yoyo: true }, P.in(1, 0));
    tl.to(beam, { strokeDashoffset: 2400 - 330, duration: 0.8, ease: 'none' }, P.in(2, 0));
    tl.to(beam, { strokeDashoffset: 2400 - 720, duration: 0.8, ease: 'none' }, P.in(2, 0.6));
    tl.to(beam, { strokeDashoffset: 2400 - 1010, duration: 0.8, ease: 'none' }, P.in(3, 0.6));
    tl.to(beam, { strokeDashoffset: 0, duration: 1.2, ease: 'none' }, P.in(4, 0.1));
    for (const [i, part] of parts.entries()) tl.fromTo(part, { opacity: 0.4 }, { opacity: 1, duration: 0.3 }, [P.in(2, 0.3), P.in(2, 0.9), P.in(4, 0.2), P.in(4, 0.4)][i]);
    // one copy printed, a step sideways, the next
    w.squares.forEach((sq, i) => {
      if (i > 5) return;
      tl.to(sq, { attr: { class: 'accentfill' }, duration: 0.2 }, P.in(5, 0.1) + i * 0.45);
    });
    tl.to(w.el, { x: -10, duration: 0.45, ease: 'steps(3)' }, P.in(5, 0.1));
    // the printing setup's last slot fills
    const s = printSetup(svg, 1490, 470, 0.3);
    s.slots.pattern.setAttribute('class', 'accent');
    s.slots.surface.setAttribute('class', 'accent');
    tl.set(s.slots.light, { attr: { class: 'accent' } }, P.in(5, 0.6));
  },

  // One long machine outline, mirrors glowing inside it. Thin lines run from it to a few small factory outlines.
  '3.7': (ctx) => {
    const { svg, tl, shot } = ctx;
    const P = pace(ctx);
    const [asml] = labels(shot);
    const machine = g(svg);
    crect(machine, 560, 220, 760, 220, { rx: 18, cls: 'solid' });
    const mirrors = [0, 1, 2, 3, 4].map((i) => crect(machine, 300 + i * 130, 220 + (i % 2 ? 40 : -40), 70, 12, { rx: 3, cls: 'accentfill' }));
    lab(machine, 560, 380, asml, 34);
    tl.from(machine, { autoAlpha: 0, duration: 0.6 }, P.in(0, 0));
    tl.fromTo(mirrors, { opacity: 0.3 }, { opacity: 1, duration: 0.4, stagger: 0.15 }, P.in(1, 0));
    const bus = tag(svg, 560, 430, 'the size of a small bus');
    hide(bus);
    show(tl, bus, P.in(2, 0.1));
    [140, 300, 460].forEach((y, i) => {
      const f = factory(svg, 1360, y + 60, 120, 'dimline');
      const l = line(svg, 940, 220, 1290, y + 30, { cls: 'faint' });
      hide([f, l]);
      show(tl, [f, l], P.in(3, 0.1) + i * 0.3);
    });
  },
};

