import { gsap } from 'gsap';
import { createSlider } from '../../../src/engine/kit';
import { circle, el, g, path, rect, tag, text, wavePath } from '../../../src/engine/svg';
import type { SceneContext, TouchHandle } from '../../../src/engine/types';
import { h, lerp, unlerp } from '../../../src/engine/util';

/**
 * "Shrink the light": the one bespoke touch moment in ai-chip (script 4.3).
 *
 * It is bespoke because it is the idea of the whole chapter in one drag: a shorter wave
 * prints finer detail. No generic kit moment says that. It still builds on the kit's
 * slider so it feels like the rest.
 *
 * Everything on screen is in true proportion: from 436 nm to 13.5 nm the wave and the
 * printed lines both shrink about 32 times.
 */
const LONG = 436; // nm, visible blue (script)
const SHORT = 13.5; // nm, extreme ultraviolet (script)
const VISIBLE_BELOW = 400; // nm: shorter than this, the eye sees nothing

const BLUE = [75, 107, 255];
const VIOLET = [138, 77, 255];
const GREY = [143, 155, 179];
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;

function colour(nm: number): string {
  if (nm >= VISIBLE_BELOW) return mix(BLUE, VIOLET, unlerp(LONG, VISIBLE_BELOW, nm));
  return mix(VIOLET, GREY, unlerp(VISIBLE_BELOW, 330, nm));
}

export function shrinkLight(ctx: SceneContext): TouchHandle {
  const { svg, overlay } = ctx;

  // Left: the wave itself.
  tag(svg, 430, 70, 'the light');
  const wave = path(svg, '', { 'stroke-width': 3 });
  const waveX0 = 110;
  const waveX1 = 750;
  const waveY = 250;

  // Right: what that light can print on the disc.
  const cx = 1190;
  const cy = 270;
  const r = 190;
  tag(svg, cx, 70 - 6, 'what it prints on the disc');
  circle(svg, cx, cy, r, { cls: 'solid' });
  const defs = el(svg, 'defs');
  const pattern = el(defs, 'pattern', { id: 'printed-lines', patternUnits: 'userSpaceOnUse', width: 10, height: 10, x: cx });
  const bar = rect(pattern, 0, 0, 5, 10, { cls: 'ink' });
  const disc = el(defs, 'clipPath', { id: 'printed-disc' });
  circle(disc, cx, cy, r - 12);
  const printedClip = g(svg, { 'clip-path': 'url(#printed-disc)' });
  const printed = rect(printedClip, cx - r - 60, cy - r - 60, 2 * r + 120, 2 * r + 120, { fill: 'url(#printed-lines)' });
  printed.style.stroke = 'none';
  circle(svg, cx, cy, r, {});

  // Readout.
  const number = text(svg, 430, 470, '', { cls: 'num', 'font-size': 64, 'font-weight': 700 });
  const band = text(svg, 430, 520, '', { 'font-size': 26 });
  gsap.set(band, { svgOrigin: '430 510' });

  const render = (v: number) => {
    const nm = lerp(LONG, SHORT, v);
    const done = v >= 1;
    wave.setAttribute('d', wavePath(waveX0, waveX1, waveY, 70, nm * 0.5));
    wave.style.stroke = colour(nm);

    const pitch = nm * 0.22;
    pattern.setAttribute('width', String(pitch));
    bar.setAttribute('width', String(pitch / 2));
    printed.style.filter = `blur(${(0.32 * (pitch - SHORT * 0.22)).toFixed(2)}px)`;

    number.textContent = `${done ? SHORT : Math.round(nm)} nm`;
    band.textContent = done ? 'Extreme ultraviolet.' : nm >= VISIBLE_BELOW ? 'visible light' : 'ultraviolet: invisible';
    band.style.fill = done ? 'var(--accent)' : 'var(--line)';
    band.style.fontWeight = done ? '700' : '400';
    number.style.fill = done ? 'var(--accent)' : 'var(--ink)';
  };

  const slider = createSlider(overlay, {
    x: 300,
    y: 560,
    w: 1000,
    value: 0,
    ariaLabel: 'Wavelength of the light',
    ticks: [
      { at: 0, label: `${LONG} nm` },
      { at: 1, label: `${SHORT} nm` },
    ],
    onInput: (v) => {
      // At the short end the slider locks: this is as far as the story goes.
      if (v >= 0.985) {
        slider.set(1, true);
        slider.lock();
        render(1);
        ctx.run(() => gsap.fromTo(band, { scale: 1.4 }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }));
      } else {
        render(v);
      }
      hint.classList.add('used');
    },
  });
  const hint = h('div', 'kit-hint', slider.el, 'Drag');
  render(0);

  return {
    nudge: (dir) => {
      if (!slider.locked()) slider.set(slider.get() + dir * 0.03);
    },
    demo: (p) => {
      if (!slider.locked()) slider.set(p);
      gsap.getTweensOf(band).forEach((t) => t.progress(1));
    },
    destroy: () => slider.destroy(),
  };
}
