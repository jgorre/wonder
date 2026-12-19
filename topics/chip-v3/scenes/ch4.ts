import { gsap } from 'gsap';
import { safeFlashTimes } from '../../../src/engine/motion';
import { circle, crect, drawOn, ellipse, g, line, path, polygon, rect, tag, text, wavePath } from '../../../src/engine/svg';
import { shuffled } from '../../../src/engine/util';
import type { Scene } from '../../../src/engine/types';
import { shrinkLight } from '../moments/shrink-light';
import { CX, CY, GERMANY, hide, machine, mapPolygon, show, gone } from '../parts';
import { blueprint } from './ch2-animatic';

/** A jumbo jet, very roughly, seen from above. */
function plane(p: Element, cx: number, cy: number) {
  const el = g(p);
  polygon(el, [[cx - 20, cy], [cx - 60, cy - 70], [cx - 30, cy - 70], [cx + 30, cy]], { cls: 'solid' });
  polygon(el, [[cx - 20, cy], [cx - 60, cy + 70], [cx - 30, cy + 70], [cx + 30, cy]], { cls: 'solid' });
  polygon(el, [[cx - 120, cy], [cx - 140, cy - 26], [cx - 124, cy - 26], [cx - 100, cy]], { cls: 'solid' });
  ellipse(el, cx, cy, 130, 20, { cls: 'solid' });
  return el;
}

/** Chapter 4: The machine (v3: the pilot's shots, renumbered, with a new 4.1 and 4.3) */
export const ch4: Record<string, Scene> = {
  // v3: the blueprint separates into thin glowing sheets, stacked like pages. One lifts out and hardens into a plate.
  '4.1': ({ svg, tl }) => {
    const sheets = Array.from({ length: 7 }, () => {
      const el = g(svg);
      blueprint(el, CX, CY, 360, 220);
      return el;
    });
    // first the single blueprint, then it fans out into a stack of pages
    hide(sheets.slice(1));
    tl.from(sheets[0], { autoAlpha: 0, duration: 0.5 }, 0.2);
    sheets.forEach((el, k) => {
      if (k) tl.set(el, { autoAlpha: 0.5 }, 3.0);
      tl.to(el, { x: (k - 3) * 26, y: (k - 3) * -22, duration: 1.2, ease: 'power2.out' }, 3.0);
    });
    tag(svg, CX - 380, CY + 160, 'one blueprint a layer');
    // one sheet lifts out and hardens into a gleaming plate: the mask
    const plate = g(svg);
    crect(plate, 1220, CY, 300, 200, { rx: 6, cls: 'accentfill glow' });
    crect(plate, 1220, CY, 300, 200, { rx: 6, cls: 'accent', 'stroke-width': 4 });
    tag(plate, 1220, CY + 150, 'a mask');
    hide(plate);
    tl.to(sheets[3], { x: 420, y: 0, autoAlpha: 1, duration: 1.2, ease: 'power2.inOut' }, 6.0);
    tl.to(sheets[3], { autoAlpha: 0, duration: 0.4 }, 7.2);
    show(tl, plate, 7.1, 0.6);
  },

  // A wave passes through a pattern and projects it onto the disc.
  '4.2': ({ svg, tl, cue }) => {
    const src = circle(svg, 130, CY, 26, { cls: 'accentfill glow' });
    tag(svg, 130, CY + 70, 'light');
    const wave = drawOn(path(svg, wavePath(170, 740, CY, 60, 110), { cls: 'blue', 'stroke-width': 3 }));

    // the pattern: a plate with openings
    const slits = [-135, -45, 45, 135];
    const plate = g(svg);
    let y = CY - 200;
    for (const s of slits) {
      rect(plate, 760, y, 22, CY + s - 22 - y, { cls: 'ink' });
      y = CY + s + 22;
    }
    rect(plate, 760, y, 22, CY + 200 - y, { cls: 'ink' });
    tag(plate, 771, CY + 240, 'pattern');

    // the disc, edge on
    ellipse(svg, 1330, CY, 26, 200, { cls: 'solid' });
    tag(svg, 1330, CY + 240, 'the wafer');
    const rays = slits.map((s) => drawOn(line(svg, 782, CY + s, 1312, CY + s * 0.45, { cls: 'blue thin' })));
    const marks = slits.map((s) => rect(svg, 1322, CY + s * 0.45 - 9, 16, 18, { cls: 'accentfill' }));
    hide(marks);

    tl.from(src, { autoAlpha: 0, duration: 0.4 }, 0.2);
    tl.to(wave, { strokeDashoffset: 0, duration: 1.8, ease: 'none' }, 0.8);
    tl.to(rays, { strokeDashoffset: 0, duration: 1.2, ease: 'none' }, 2.6);
    tl.to(marks, { autoAlpha: 1, duration: 0.4, stagger: 0.1 }, 3.8);

    // "the smaller the wave": mark one wavelength
    const one = g(svg);
    line(one, 280, CY - 90, 390, CY - 90, { cls: 'accent' });
    line(one, 280, CY - 100, 280, CY - 80, { cls: 'accent' });
    line(one, 390, CY - 100, 390, CY - 80, { cls: 'accent' });
    tag(one, 335, CY - 106, 'one wave');
    hide(one);
    cue(1, 6.4);
    show(tl, one, 6.6);
    tl.to(marks, { opacity: 0.4, duration: 0.3, yoyo: true, repeat: 3 }, 7.6);
  },

  // v3: a wide, lazy wave tries to print the pattern: the lines come out as soft blobs.
  '4.3': ({ svg, tl }) => {
    const wave = drawOn(path(svg, wavePath(140, 760, CY, 90, 260), { cls: 'blue', 'stroke-width': 10 }));
    tag(svg, 450, CY + 150, 'long waves');
    // the pattern it is asked to print: four fine lines
    const want = g(svg);
    for (let k = 0; k < 4; k++) rect(want, 1000 + k * 60, CY - 160, 14, 120, { cls: 'ink' });
    tag(want, 1110, CY - 190, 'the pattern');
    // what comes out: soft blobs
    const blobs = g(svg);
    for (let k = 0; k < 4; k++) ellipse(blobs, 1007 + k * 60, CY + 120, 40, 70, { cls: 'soft' });
    tag(blobs, 1110, CY + 230, 'what gets printed');
    hide([want, blobs]);
    show(tl, want, 0.3);
    tl.to(wave, { strokeDashoffset: 0, duration: 2.0, ease: 'none' }, 1.0);
    tl.fromTo(blobs, { autoAlpha: 0 }, { autoAlpha: 0.8, duration: 1.2 }, 3.2);
  },

  // Bespoke touch moment: drag the wavelength from 436 nm down to 13.5 nm.
  '4.4': (ctx) => {
    ctx.touch(shrinkLight(ctx));
  },

  // Darkness, held for a beat (about 1.5 seconds, never longer). A thin stream appears.
  '4.5': ({ svg, tl, cue, loop }) => {
    cue(1, 2.9);
    cue(2, 5.5);
    const nozzle = rect(svg, 96, CY - 22, 60, 44, { rx: 6, cls: 'solid' });
    const stream = line(svg, 160, CY, 160, CY, { 'stroke-width': 7 });
    stream.style.strokeDasharray = '0.1 38';
    hide(nozzle);
    // The dark lasts 1.5 s from the moment the shot starts, then the stream is on its way.
    show(tl, nozzle, 1.3, 0.3);
    tl.to(stream, { attr: { x2: 1520 }, duration: 3.6, ease: 'power1.out' }, 1.5);
    loop().to(stream, { strokeDashoffset: -38.1, duration: 0.35, ease: 'none' });
  },

  // Slow motion: droplet, flatten, flash. Then speed it up.
  '4.6': ({ svg, tl, cue, reducedMotion }) => {
    const stream = line(svg, 160, CY, 620, CY, { 'stroke-width': 7 });
    stream.style.strokeDasharray = '0.1 38';
    stream.style.opacity = '0.35';
    rect(svg, 96, CY - 22, 60, 44, { rx: 6, cls: 'solid' });

    const halo = circle(svg, CX, CY, 150, { cls: 'accentfill' });
    const flash = circle(svg, CX, CY, 60, { cls: 'accentfill glow' });
    const drop = ellipse(svg, 300, CY, 16, 16, { cls: 'ink' });
    const pulse1 = line(svg, 1500, CY, CX + 24, CY, { cls: 'blue', 'stroke-width': 3 });
    const pulse2 = line(svg, 1500, CY, CX + 14, CY, { cls: 'blue', 'stroke-width': 12 });
    const tDrop = tag(svg, CX, CY - 60, 'tin drop');
    const tLaser = tag(svg, 1260, CY - 30, 'laser');
    const tBlast = tag(svg, 1260, CY - 30, 'second, stronger blast');
    const tPlasma = tag(svg, CX, CY - 190, 'plasma');
    gsap.set([halo, flash], { opacity: 0, scale: 0.2, svgOrigin: `${CX} ${CY}` });
    hide([pulse1, pulse2, tDrop, tLaser, tBlast, tPlasma]);

    // 1. a drop flies in
    tl.to(drop, { attr: { cx: CX }, duration: 2.6, ease: 'none' }, 0.6);
    show(tl, tDrop, 3.0, 0.3);
    // 2. the first laser pulse flattens it into a pancake
    cue(1, 4.0);
    tl.set([pulse1, tLaser], { autoAlpha: 1 }, 4.6);
    tl.to(pulse1, { autoAlpha: 0, duration: 0.5 }, 4.9);
    tl.to(drop, { attr: { rx: 5, ry: 44 }, duration: 0.5, ease: 'power2.out' }, 4.7);
    gone(tl, [tLaser, tDrop], 6.6, 0.3);
    // 3. the second, stronger pulse turns it into plasma
    cue(2, 6.9);
    tl.set([pulse2, tBlast], { autoAlpha: 1 }, 8.2);
    tl.to(pulse2, { autoAlpha: 0, duration: 0.6 }, 8.5);
    tl.set(drop, { autoAlpha: 0 }, 8.35);
    tl.to(flash, { opacity: 1, scale: 1, duration: 0.25, ease: 'power3.out' }, 8.3);
    tl.to(halo, { opacity: 0.25, scale: 1, duration: 0.5, ease: 'power3.out' }, 8.3);
    show(tl, tPlasma, 8.8, 0.3);
    gone(tl, tBlast, 10.4, 0.3);
    tl.to(flash, { opacity: 0.35, scale: 0.6, duration: 2.2 }, 9.2);
    tl.to(halo, { opacity: 0.08, duration: 2.2 }, 9.2);
    // 4. "That flash is the light."
    cue(3, 12.3);
    tl.to(flash, { opacity: 1, scale: 1, duration: 0.3 }, 12.3);
    tl.to(halo, { opacity: 0.25, duration: 0.3 }, 12.3);
    tl.to([flash, halo], { opacity: 0.1, duration: 1.2 }, 13.2);
    gone(tl, tPlasma, 13.2, 0.4);
    // 5. then speed it up: drop, flash, drop, flash...
    // The drops speed up as much as they like. The flashes never go faster than the flash
    // limit (safeFlashTimes), and each one falls back less, so they merge into a glow.
    tl.to(stream, { opacity: 1, duration: 1 }, 14.4);
    if (reducedMotion) {
      // No flash train at all: the light simply comes up and stays.
      tl.to(flash, { opacity: 1, scale: 1, duration: 1.6, ease: 'sine.inOut' }, 14.6);
      tl.to(halo, { opacity: 0.25, duration: 1.6, ease: 'sine.inOut' }, 14.6);
      return;
    }
    const times = safeFlashTimes(14.4, 0.95, 0.8, 9);
    times.forEach((t, i) => {
      const gap = (times[i + 1] ?? t + times[i] - times[i - 1]) - t;
      const k = i / (times.length - 1);
      const d = ellipse(svg, CX - 200, CY, 12, 12, { cls: 'ink' });
      hide(d);
      tl.set(d, { autoAlpha: 1 }, t);
      tl.to(d, { attr: { cx: CX }, duration: gap * 0.6, ease: 'none' }, t);
      tl.set(d, { autoAlpha: 0 }, t + gap * 0.6);
      tl.fromTo(
        flash,
        { opacity: 1, scale: 1 },
        { opacity: 0.4 + 0.45 * k, scale: 0.75 + 0.2 * k, duration: gap * 0.4, immediateRender: false },
        t + gap * 0.6,
      );
    });
  },

  // The flashes blur into a single steady glow.
  '4.7': ({ svg, tl, loop, cut, reducedMotion }) => {
    cut();
    const stream = line(svg, 160, CY, 620, CY, { 'stroke-width': 7 });
    stream.style.strokeDasharray = '0.1 38';
    rect(svg, 96, CY - 22, 60, 44, { rx: 6, cls: 'solid' });
    loop().to(stream, { strokeDashoffset: -38.1, duration: 0.12, ease: 'none' });

    const halo = circle(svg, CX, CY, 170, { cls: 'accentfill' });
    const flash = circle(svg, CX, CY, 60, { cls: 'accentfill glow' });
    gsap.set(halo, { opacity: 0.08 });
    gsap.set(flash, { opacity: 0.85, scale: 0.95, svgOrigin: `${CX} ${CY}` });
    tl.to(halo, { opacity: 0.3, duration: 3.2, ease: 'power1.in' }, 0.2);
    if (reducedMotion) {
      tl.to(flash, { opacity: 1, scale: 1, duration: 1.6, ease: 'sine.inOut' }, 0.2);
      tl.add(() => {}, 4.4);
      return;
    }
    // The last few flashes, at the flash limit, each falling back less than the one before:
    // 50,000 a second cannot be shown as flashes, and must not be. It is shown as a glow.
    const times = safeFlashTimes(0.3, 0, 1, 5);
    times.forEach((t, i) => {
      const floor = 0.86 + 0.035 * i;
      tl.fromTo(flash, { opacity: 1, scale: 1 }, { opacity: floor, scale: 0.96 + 0.01 * i, duration: 0.4, ease: 'none', immediateRender: false }, t);
    });
    const end = times[times.length - 1] + 0.42;
    tl.to(flash, { opacity: 1, scale: 1, duration: 0.5 }, end);
    tl.add(() => {}, end + 1.6);
  },

  // The beam travels through a dark chamber, bouncing between curved mirrors.
  '4.8': ({ svg, tl, cue }) => {
    const src = circle(svg, 210, 470, 30, { cls: 'accentfill glow' });
    // First the light just dies: swallowed.
    const lost = drawOn(line(svg, 240, 462, 560, 380, { cls: 'accent', 'stroke-width': 5 }));
    const tAir = tag(svg, 450, 360, 'air');
    hide(tAir);
    cue(1, 1.5);
    tl.to(lost, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' }, 1.9);
    show(tl, tAir, 2.2, 0.3);
    tl.to(lost, { opacity: 0, duration: 0.9 }, 2.9);
    gone(tl, tAir, 4.4, 0.4);

    // Then: a vacuum, and mirrors.
    const chamber = g(svg);
    rect(chamber, 100, 50, 1400, 560, { rx: 30, cls: 'dimline dash' });
    tag(chamber, 1380, 96, 'vacuum');
    const points: [number, number][] = [[210, 470], [500, 130], [760, 500], [1020, 130], [1260, 480], [1400, 300]];
    const mirrors = g(svg);
    points.slice(1, 5).forEach(([x, y], i) => {
      const up = i % 2 === 0; // top mirrors curve down, bottom ones curve up
      path(mirrors, `M ${x - 80} ${y + (up ? -26 : 26)} Q ${x} ${y + (up ? 18 : -18)} ${x + 80} ${y + (up ? -26 : 26)}`, {
        'stroke-width': 8,
      });
    });
    tag(mirrors, 760, 570, 'mirrors');
    const target = ellipse(svg, 1420, 300, 16, 90, { cls: 'solid' });
    const beam = drawOn(path(svg, 'M ' + points.map((pt) => pt.join(' ')).join(' L '), { cls: 'accent', 'stroke-width': 5 }));
    hide([chamber, mirrors, target]);

    tl.from(src, { autoAlpha: 0, duration: 0.4 }, 0.2);
    cue(2, 5.2);
    show(tl, chamber, 5.2, 0.6);
    tl.to([mirrors, target], { autoAlpha: 1, duration: 0.5 }, 7.0);
    tl.to(beam, { strokeDashoffset: 0, duration: 2.4, ease: 'none' }, 7.6);
  },

  // A mirror grows until it covers a map of Germany. A tiny marker shows the tallest bump.
  '4.9': ({ svg, tl, cue }) => {
    const a = g(svg);
    const map = g(a);
    mapPolygon(map, GERMANY, CX - 190, 70, 1.3);
    tag(map, CX - 400, 300, 'Germany');
    const mirror = ellipse(a, CX, 330, 60, 40, { cls: 'accent' });
    mirror.style.fill = 'rgba(255, 194, 71, 0.12)';
    const tMirror = tag(a, CX, 260, 'a mirror');
    const bump = g(a);
    path(bump, `M ${CX + 30} 250 l 8 -10 l 8 10`, { cls: 'accent' });
    line(bump, CX + 46, 236, CX + 300, 150, { cls: 'dimline thin' });
    tag(bump, CX + 470, 140, 'its biggest bump:');
    tag(bump, CX + 470, 168, 'a tenth of a millimetre');
    hide([map, bump]);

    cue(1, 2.0);
    show(tl, map, 2.2, 0.8);
    gone(tl, tMirror, 3.0, 0.3);
    tl.to(mirror, { attr: { rx: 290, ry: 300 }, duration: 2.6, ease: 'power2.inOut' }, 3.2);
    show(tl, bump, 6.2, 0.5);

  },

  // Pull out to reveal the whole machine, then it folds into crates that load into four aircraft.
  '4.10': ({ svg, tl, cue, rand }) => {
    const whole = g(svg);
    const m = machine(whole, CX, 250, 640, 260);
    tag(whole, CX, 420, 'the machine');
    gsap.set(whole, { scale: 3.4, svgOrigin: `${m.x + m.w * 0.56} ${m.y + 90}` });
    tl.to(whole, { scale: 1, duration: 2.6, ease: 'power2.inOut' }, 0.3);

    // crates and aircraft
    const planes = [220, 600, 980, 1360].map((x) => plane(svg, x, 540));
    hide(planes);
    const crates: SVGRectElement[] = [];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 10; c++) crates.push(rect(svg, m.x + 10 + c * 63, m.y + 8 + r * 63, 54, 54, { cls: 'solid' }));
    hide(crates);

    cue(1, 5.6);
    cue(2, 8.8);
    tl.to(whole, { autoAlpha: 0, duration: 0.5 }, 8.9);
    tl.to(shuffled(crates, rand), { autoAlpha: 1, duration: 0.4, stagger: { amount: 0.5 } }, 8.8);
    show(tl, planes, 9.4, 0.5);
    crates.forEach((crate, i) => {
      const to = [220, 600, 980, 1360][i % 4];
      const x = Number(crate.getAttribute('x'));
      const y = Number(crate.getAttribute('y'));
      const at = 10.0 + (i / crates.length) * 1.2;
      tl.to(crate, { x: to - x - 27 + ((i % 5) - 2) * 30, y: 540 - y - 27, scale: 0.3, transformOrigin: '50% 50%', duration: 0.8, ease: 'power2.inOut' }, at);
      tl.to(crate, { autoAlpha: 0, duration: 0.2 }, at + 0.8);
    });
    tl.to(planes, { x: 60, duration: 1.0, ease: 'power1.in' }, 12.2);
  },

  // The machine separates into three glowing parts that click back together.
  '4.11': ({ svg, tl, labelAt }) => {
    const m = machine(svg, CX, 290, 640, 260);
    const parts = [
      { el: m.laser, name: 'lasers: TRUMPF', dx: -230, dy: 70 },
      { el: m.optics, name: 'mirrors: ZEISS', dx: 0, dy: -110 },
      { el: m.stage, name: 'the machine: ASML', dx: 250, dy: 80 },
    ];
    const tags = parts.map((part) => {
      const b = part.el.getBBox();
      const t = tag(svg, b.x + b.width / 2 + part.dx, b.y + b.height + part.dy + 30, part.name);
      hide(t);
      return t;
    });
    parts.forEach((part, i) => {
      tl.to(part.el, { stroke: '#ffc247', duration: 0.3 }, 1.2);
      tl.to(part.el, { x: part.dx, y: part.dy, duration: 0.9, ease: 'power2.out' }, 1.5 + i * 0.25);
      show(tl, tags[i], 2.4 + i * 0.25, 0.3);
      gone(tl, tags[i], 6.4, 0.3);
      tl.to(part.el, { x: 0, y: 0, duration: 0.35, ease: 'back.in(1.5)' }, 6.8 + i * 0.3);
    });
    tl.to(m.body, { stroke: '#ffc247', duration: 0.3 }, 7.8);
    labelAt(8.2);
  },

  // A price tag swings onto the machine. A pile of money slides toward it.
  '4.12': ({ svg, tl, cue }) => {
    const m = machine(svg, CX, 300, 640, 260);
    tl.from(m.el, { autoAlpha: 0, duration: 0.4 }, 0);

    const price = g(svg);
    line(price, 1120, 175, 1210, 250, {});
    rect(price, 1160, 250, 300, 90, { rx: 10, cls: 'solid accent' });
    circle(price, 1210, 268, 5, {});
    text(price, 1310, 312, 'hundreds of millions', { 'font-size': 28, 'font-weight': 700 });
    gsap.set(price, { rotation: -80, svgOrigin: '1120 175', autoAlpha: 0 });
    tl.set(price, { autoAlpha: 1 }, 2.2);
    tl.to(price, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, 0.45)' }, 2.2);

    // a pile of money slides toward it
    const money = g(svg);
    for (let k = 0; k < 9; k++) {
      const col = k % 3;
      const row = Math.floor(k / 3);
      rect(money, 140 + col * 60 + row * 14, 520 - row * 34, 110, 30, { rx: 4, cls: 'solid' });
      text(money, 195 + col * 60 + row * 14, 543 - row * 34, '$', { 'font-size': 22 });
    }
    hide(money);
    cue(1, 4.2);
    show(tl, money, 5.0, 0.4);
    tl.to(money, { x: 260, duration: 1.6, ease: 'power2.out' }, 5.2);
  },
};
