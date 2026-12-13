import { gsap } from 'gsap';
import { circle, crect, el, g, line, path, rect, text, wavePath } from '../../src/engine/svg';
import type { SceneContext, ShotContent, Timeline } from '../../src/engine/types';
import { splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

/**
 * The chip topic's placeholder parts: rough, labelled shapes for the narrated animatic (flow
 * step 4). They exist to test the story and its pacing, not to be looked at for long: the real
 * art comes at step 6, a chapter at a time.
 */

export const CX = 800;
/** The middle of the picture: everything meaningful stays above SAFE_H (640), where the words begin. */
export const CY = 300;

// ---------------------------------------------------------------- pacing

/** Before the first sentence: the shot has dissolved in. */
const LEAD = 0.5;
/** Between one sentence ending and the next beginning: more than the player's breath (0.28 s), so the shot never has to wait. */
const GAP = 0.45;

const clips = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;

export interface Pace {
  /** When sentence k begins and ends, on the shot's timeline. */
  at: number[];
  end: number[];
  /** The moment the last sentence ends. */
  total: number;
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  in(k: number, f?: number): number;
}

/**
 * The shot's sentences, timed to the narrator: each begins when the one before has been said,
 * plus a breath. The captions take the same cues, so reading without sound keeps the same
 * rhythm. A shot with no clips yet is timed at a speaking pace.
 */
export function pace(ctx: SceneContext): Pace {
  const sentences = splitSentences(ctx.shot.words);
  const said = clips[ctx.shot.id];
  const at: number[] = [];
  const end: number[] = [];
  let t = LEAD;
  sentences.forEach((s, k) => {
    const seconds = said?.[k]?.seconds ?? 0.4 + s.split(/\s+/).length / 2.6;
    at.push(t);
    end.push(t + seconds);
    ctx.cue(k, t);
    t += seconds + GAP;
  });
  const total = end[end.length - 1] ?? LEAD;
  return { at, end, total, in: (k, f = 0) => at[k] + (end[k] - at[k]) * f };
}

// ---------------------------------------------------------------- labels

/** The parts of the shot's Label line (the script writes them separated by " · "): the only names and numbers on screen. */
export const labels = (shot: ShotContent): string[] => (shot.label ? shot.label.split(' · ') : []);

/** A label from the script, drawn in the picture. */
export const lab = (p: Element, x: number, y: number, str: string, size = 26) => text(p, x, y, str, { cls: 'lab', 'font-size': size });

/** A small placeholder tag: names a rough shape so the animatic reads. Never a name or a number. */
export const tag = (p: Element, x: number, y: number, str: string) => text(p, x, y, str, { cls: 'ph' });

// ---------------------------------------------------------------- motion

export const hide = (els: gsap.TweenTarget) => gsap.set(els, { autoAlpha: 0 });
export const show = (tl: Timeline, els: gsap.TweenTarget, at: number, duration = 0.5) => tl.to(els, { autoAlpha: 1, duration, ease: 'power1.out' }, at);
export const gone = (tl: Timeline, els: gsap.TweenTarget, at: number, duration = 0.4) => tl.to(els, { autoAlpha: 0, duration, ease: 'power1.in' }, at);
/** Appear by growing from nothing about its own middle. */
export const pop = (tl: Timeline, els: gsap.TweenTarget, at: number, duration = 0.5) =>
  tl.fromTo(els, { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration, ease: 'back.out(1.6)' }, at);

// ---------------------------------------------------------------- shapes

/** The chip, seen from above: a square package with its die, softly lit. */
export function chip(p: Element, cx: number, cy: number, size: number) {
  const el = g(p);
  crect(el, cx, cy, size, size, { rx: size * 0.06, cls: 'solid' });
  const die = crect(el, cx, cy, size * 0.62, size * 0.62, { rx: 4, cls: 'accent' });
  for (let i = 1; i < 6; i++) {
    const d = (size * 0.62 * i) / 6 - size * 0.31;
    line(el, cx - size * 0.31, cy + d, cx + size * 0.31, cy + d, { cls: 'dimline thin' });
    line(el, cx + d, cy - size * 0.31, cx + d, cy + size * 0.31, { cls: 'dimline thin' });
  }
  return { el, die };
}

/** A low building: the data centre. */
export function building(p: Element, cx: number, base: number, w = 300, h = 110) {
  const el = g(p);
  rect(el, cx - w / 2, base - h, w, h, { cls: 'solid' });
  for (let i = 0; i < 6; i++) rect(el, cx - w / 2 + 22 + i * ((w - 44) / 6), base - h + 30, (w - 44) / 6 - 14, 16, { cls: 'accentfill' });
  line(el, cx - w / 2 - 40, base, cx + w / 2 + 40, base, { cls: 'dimline' });
  return el;
}

/** A small factory outline: a saw-tooth roof and a chimney. */
export function factory(p: Element, cx: number, base: number, w = 180, cls = '') {
  const el = g(p, { cls });
  const h = w * 0.45;
  const x0 = cx - w / 2;
  path(el, `M${x0} ${base} V${base - h} l${w / 4} -${h * 0.35} v${h * 0.35} l${w / 4} -${h * 0.35} v${h * 0.35} l${w / 4} -${h * 0.35} v${h * 0.35} H${x0 + w} V${base} Z`, {});
  return el;
}

/** The chat bubble from 1.1, with its question. */
export function bubble(p: Element, cx: number, cy: number, question: string) {
  const el = g(p);
  const w = 560;
  const h = 96;
  path(el, `M${cx - w / 2 + 20} ${cy - h / 2} H${cx + w / 2 - 20} q20 0 20 20 V${cy + h / 2 - 20} q0 20 -20 20 H${cx - w / 2 + 70} l-34 26 v-26 H${cx - w / 2 + 20} q-20 0 -20 -20 V${cy - h / 2 + 20} q0 -20 20 -20 Z`, { cls: 'solid' });
  text(el, cx, cy + 10, question, { 'font-size': 32 });
  return el;
}

/** A wafer: a disc with a faint grid of identical squares. Returns the squares inside the disc. */
export function wafer(p: Element, cx: number, cy: number, r: number, n = 9) {
  const el = g(p);
  circle(el, cx, cy, r, { cls: 'solid' });
  const s = (r * 1.7) / n;
  const squares: SVGRectElement[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = cx - (n * s) / 2 + i * s;
      const y = cy - (n * s) / 2 + j * s;
      const far = Math.max(Math.hypot(x - cx, y - cy), Math.hypot(x + s - cx, y - cy), Math.hypot(x - cx, y + s - cy), Math.hypot(x + s - cx, y + s - cy));
      if (far > r - 4) continue;
      squares.push(rect(el, x + 2, y + 2, s - 4, s - 4, { cls: 'dimline thin' }));
    }
  return { el, squares };
}

/**
 * The printing setup from 2.1: three slots in a column, a pattern above, a light in the middle,
 * a surface below. Each slot can be filled or left as an empty, pulsing outline.
 */
export function printSetup(p: Element, cx: number, top: number, scale = 1) {
  const el = g(p, { transform: `translate(${cx} ${top}) scale(${scale})` });
  const slot = (y: number, w: number, h: number) => crect(el, 0, y, w, h, { rx: 8, cls: 'dimline dash' });
  const slots = { pattern: slot(40, 260, 60), light: slot(170, 120, 120), surface: slot(330, 300, 50) };
  return { el, slots };
}

/** A sine wave (the light), as a path. */
export const wave = (p: Element, x0: number, x1: number, y: number, amp: number, wavelength: number, cls = 'blue thick') => path(p, wavePath(x0, x1, y, amp, wavelength), { cls });

/** A row of `n` fine ticks between x0 and x1: switches, side by side. */
export function ticks(p: Element, x0: number, x1: number, y: number, h: number, n: number, cls = 'accent thin') {
  const el = g(p, { cls });
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    d += `M${x.toFixed(2)} ${y - h / 2}V${y + h / 2}`;
  }
  path(el, d, { 'stroke-width': Math.min(2, ((x1 - x0) / n) * 0.5) });
  return el;
}

/** A field of dots in a box. Returns them, in reading order. */
export function dots(p: Element, x: number, y: number, w: number, h: number, step: number, r = 3, cls = 'soft') {
  const out: SVGCircleElement[] = [];
  for (let yy = y + step / 2; yy < y + h; yy += step) for (let xx = x + step / 2; xx < x + w; xx += step) out.push(circle(p, xx, yy, r, { cls }));
  return out;
}

/** The five stations of the journey (6.1, 6.3): circles in a row, with their names below. */
export function stations(p: Element, names: string[], y: number) {
  const el = g(p);
  const x0 = 220;
  const step = (1600 - 2 * x0) / Math.max(1, names.length - 1);
  const xs = names.map((_, i) => x0 + i * step);
  line(el, xs[0], y, xs[xs.length - 1], y, { cls: 'dimline' });
  const rings = xs.map((x) => circle(el, x, y, 34, { cls: 'solid' }));
  const names_ = names.map((n, i) => lab(el, xs[i], y + 76, n, 20));
  return { el, xs, rings, names: names_ };
}

/** A filled glow dot (the question travelling). */
export const glowDot = (p: Element, x: number, y: number, r = 12) => circle(p, x, y, r, { cls: 'accentfill glow' });

/** An SVG text that counts a number up on the timeline (written with commas). */
export function counter(tl: Timeline, node: SVGTextElement, to: number, at: number, duration: number) {
  const c = { v: 0 };
  node.textContent = '0';
  tl.to(c, { v: to, duration, ease: 'power2.in', onUpdate: () => (node.textContent = Math.round(c.v).toLocaleString('en-US')) }, at);
}

export { el };
