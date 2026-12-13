import { accelerating, steps } from '../../../src/engine/anim';
import { circle, ellipse, g, path, rect, tag, text } from '../../../src/engine/svg';
import { hoverInspect } from '../../../src/engine/kit';
import { shuffled } from '../../../src/engine/util';
import type { Scene } from '../../../src/engine/types';
import { CX, CY, hide, pivot, show } from '../parts';

/** The mirror-smooth disc, face on. Also used when it returns in chapter 4. */
export function disc(p: Element, cx: number, cy: number, r: number) {
  const el = g(p);
  circle(el, cx, cy, r, { cls: 'solid' });
  path(el, `M ${cx - r * 0.7} ${cy - r * 0.25} A ${r * 0.75} ${r * 0.75} 0 0 1 ${cx - r * 0.2} ${cy - r * 0.72}`, {
    cls: 'thin',
  });
  return el;
}

/** Where every element sits in the standard 18-column table: [symbol, period, group]. */
function tableLayout(): [number, number][] {
  const cells: [number, number][] = [];
  const row = (period: number, groups: number[]) => groups.forEach((gr) => cells.push([period, gr]));
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  row(1, [1, 18]);
  row(2, [1, 2, ...range(13, 18)]);
  row(3, [1, 2, ...range(13, 18)]);
  for (const period of [4, 5, 6, 7]) row(period, range(1, 18));
  // the two rows usually drawn underneath
  row(8.4, range(3, 17));
  row(9.4, range(3, 17));
  return cells;
}

/** The elements the script lets the viewer inspect: symbol -> [period, group]. */
const LIT: Record<string, [number, number]> = {
  Si: [3, 14],
  Co: [4, 9],
  Cu: [4, 11],
  Sn: [5, 14],
  Hf: [6, 4],
  Ta: [6, 5],
  Au: [6, 11],
};

/** Chapter 3: The ingredients */
export const ch3: Record<string, Scene> = {
  // A handful of sand. Grains drift apart, one glinting brighter than the rest.
  '3.1': ({ svg, tl, cue, rand }) => {
    const grains: { el: SVGCircleElement; x: number; y: number }[] = [];
    for (let i = 0; i < 260; i++) {
      const dx = (rand() + rand() + rand() - 1.5) * 300;
      const top = 180 * (1 - Math.min(1, Math.abs(dx) / 330));
      const x = CX + dx;
      const y = 500 - rand() * top;
      grains.push({ el: circle(svg, x, y, 3 + rand() * 4, { cls: 'soft' }), x, y });
    }
    // the grain nearest the middle of the pile is the one that glints
    const star = grains.reduce((a, b) => (Math.hypot(a.x - CX, a.y - 420) < Math.hypot(b.x - CX, b.y - 420) ? a : b));
    hide(grains.map((gr) => gr.el));
    tl.to(shuffled(grains, rand).map((gr) => gr.el), { autoAlpha: 1, duration: 0.4, stagger: { amount: 1.0 } }, 0.1);

    cue(1, 3.0);
    for (const gr of grains) {
      if (gr === star) continue;
      const k = 0.9 + rand() * 1.1;
      tl.to(gr.el, { x: (gr.x - CX) * k, y: (gr.y - 420) * k * 0.7, opacity: 0.45, duration: 3.2, ease: 'power2.out' }, 3.0);
    }
    // the glint: one grain lights up and rises out of the pile
    const glint = circle(svg, star.x, star.y, 6, { cls: 'accentfill glow' });
    hide(glint);
    show(tl, glint, 3.4, 0.4);
    tl.to(glint, { attr: { cx: CX, cy: 330, r: 12 }, duration: 1.6, ease: 'power2.out' }, 3.6);
    tl.to(glint, { attr: { r: 17 }, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 5.2);
  },

  // The digits of the percentage tick up one nine at a time, each slower and heavier.
  '3.2': ({ svg, tl, cue }) => {
    const grain = circle(svg, CX, 150, 12, { cls: 'accentfill glow' });
    tag(svg, CX, 200, 'silicon');
    const digits = text(svg, CX, 400, '', { cls: 'num', 'font-size': 120, 'font-weight': 700 });
    tl.from(grain, { autoAlpha: 0, duration: 0.4 }, 0);
    pivot(digits, CX, 370);

    const nines = 11;
    const written = (n: number) => {
      const d = '9'.repeat(n);
      return n <= 2 ? d : `${d.slice(0, 2)}.${d.slice(2)}`;
    };
    cue(1, 2.0);
    const times = accelerating(2.4, 0.2, 1.2, nines);
    steps(tl, times, (n) => {
      digits.textContent = n === 0 ? '' : `${written(n)}%`;
    });
    // each nine lands a little heavier than the last
    times.forEach((t, i) => {
      tl.fromTo(digits, { scale: 1 + 0.012 * (i + 2) }, { scale: 1, duration: 0.18 + i * 0.03, ease: 'power2.out' }, t);
    });
  },

  // A crystal cylinder forms, slices fall away as discs, one disc flips to face us like a mirror.
  '3.3': ({ svg, tl, cue }) => {
    const x = 380;
    const w = 150;
    const bottom = 540;
    const full = 400;
    const body = rect(svg, x - w / 2, bottom - 10, w, 10, { cls: 'solid' });
    const cap = ellipse(svg, x, bottom - 10, w / 2, 14, { cls: 'solid' });
    const base = ellipse(svg, x, bottom, w / 2, 14, { cls: 'solid' });
    svg.insertBefore(base, body);
    tag(svg, x, 600, 'crystal');

    // grow
    const grow = { h: 10 };
    tl.to(
      grow,
      {
        h: full,
        duration: 2.6,
        ease: 'power1.inOut',
        onUpdate: () => {
          body.setAttribute('y', String(bottom - grow.h));
          body.setAttribute('height', String(grow.h));
          cap.setAttribute('cy', String(bottom - grow.h));
        },
      },
      0.3,
    );

    // slice: discs peel off the top and stack to the right
    const slices = Array.from({ length: 6 }, () => {
      const s = ellipse(svg, x, bottom - full, w / 2, 14, { cls: 'solid' });
      hide(s);
      return s;
    });
    slices.forEach((s, i) => {
      const at = 3.2 + i * 0.32;
      tl.set(s, { autoAlpha: 1 }, at);
      tl.to(s, { attr: { cx: 760, cy: 520 - i * 16 }, duration: 0.7, ease: 'power2.in' }, at);
    });
    tag(svg, 760, 600, 'discs');

    // one disc turns to face us
    const face = disc(svg, 1180, CY, 170);
    hide(face);
    const last = slices[slices.length - 1];
    cue(1, 5.9);
    tl.to(last, { attr: { cx: 1180, cy: CY }, duration: 0.8, ease: 'power2.inOut' }, 5.9);
    tl.to(last, { attr: { rx: 170, ry: 170 }, duration: 0.9, ease: 'power2.inOut' }, 6.7);
    show(tl, face, 7.4, 0.3);
    tl.set(last, { autoAlpha: 0 }, 7.7);
  },

  // Hover-to-inspect: a periodic table, mostly dim, with a few lit cells.
  '3.4': (ctx) => {
    const { svg, tl, cue, shot } = ctx;
    if (shot.touch?.kind !== 'hover-inspect') return;
    const size = 44;
    const pitch = 48;
    const x0 = 80;
    const y0 = 70;
    const at = (period: number, group: number) => ({ x: x0 + (group - 1) * pitch, y: y0 + (period - 1) * pitch });

    const table = g(svg);
    const litKeys = new Set(Object.values(LIT).map(([p, gr]) => `${p}/${gr}`));
    for (const [period, group] of tableLayout()) {
      if (litKeys.has(`${period}/${group}`)) continue;
      const { x, y } = at(period, group);
      rect(table, x, y, size, size, { rx: 4, cls: 'faint' });
    }

    const targets: Record<string, SVGGElement> = {};
    for (const [symbol, [period, group]] of Object.entries(LIT)) {
      const { x, y } = at(period, group);
      const cell = g(svg);
      rect(cell, x, y, size, size, { rx: 4, cls: 'accent' });
      text(cell, x + size / 2, y + size / 2 + 8, symbol, { 'font-size': 22, 'font-weight': 600 });
      targets[symbol] = cell;
    }
    const lit = Object.values(targets);

    hide(lit);
    tl.from(table, { autoAlpha: 0, duration: 0.6 }, 0);
    cue(1, 2.0);
    tl.to(lit, { autoAlpha: 1, duration: 0.4, stagger: 0.18 }, 2.3);
    cue(2, 5.4);

    ctx.touch(
      hoverInspect(ctx, {
        items: shot.touch.items.map((item) => ({ md: item.md, els: item.targets.map((t) => targets[t]) })),
        card: { x: 1010, y: 190, w: 500 },
        strings: { hint: 'Point at a lit element' },
      }),
    );
  },

  // v3: one hair's width drawn as a wide glowing bar. A row of fine ticks, one per switch, fills it edge to edge.
  '3.5': ({ svg, tl }) => {
    const x0 = 200;
    const w = 1200;
    const bar = rect(svg, x0, CY - 70, w, 140, { rx: 10, cls: 'accent glow' });
    const tHair = tag(svg, CX, CY - 100, 'the width of one human hair');
    hide([bar, tHair]);
    show(tl, [bar, tHair], 0.3, 0.6);
    // 1,700 ticks, one a switch, drawn as one path
    let d = '';
    for (let i = 0; i < 1700; i++) {
      const x = x0 + 4 + (i / 1699) * (w - 8);
      d += `M ${x.toFixed(2)} ${CY - 56} V ${CY + 56} `;
    }
    const ticks = path(svg, d, { cls: 'thin' });
    ticks.style.strokeWidth = '0.35';
    const cover = rect(svg, x0, CY - 66, w, 132, { cls: 'solid' });
    cover.style.stroke = 'none';
    tl.to(cover, { attr: { x: x0 + w, width: 0 }, duration: 3.2, ease: 'none' }, 1.6);
    const tCount = tag(svg, CX, CY + 110, 'about 1,700 switches');
    hide(tCount);
    show(tl, tCount, 4.8, 0.5);
  },
};
