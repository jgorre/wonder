/** Tiny SVG builder. Scenes are plain code: make shapes, hand them to the timeline. */

const NS = 'http://www.w3.org/2000/svg';

export type Attrs = Record<string, string | number | undefined>;

const STYLE_KEYS = new Set(['font-size', 'font-weight', 'fill', 'stroke', 'stroke-width', 'opacity']);

export function el<K extends keyof SVGElementTagNameMap>(
  parent: Element | null,
  tag: K,
  attrs: Attrs = {},
  text?: string,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined) continue;
    // Presentation attributes lose to any stylesheet rule, so these go in as inline styles.
    if (STYLE_KEYS.has(k)) e.style.setProperty(k, typeof v === 'number' && k === 'font-size' ? `${v}px` : String(v));
    else e.setAttribute(k === 'cls' ? 'class' : k, String(v));
  }
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

export const g = (p: Element | null, attrs: Attrs = {}) => el(p, 'g', attrs);

export const rect = (p: Element | null, x: number, y: number, w: number, h: number, attrs: Attrs = {}) =>
  el(p, 'rect', { x, y, width: w, height: h, ...attrs });

/** Rect given by its centre. Handy for things that scale or flip around their middle. */
export const crect = (p: Element | null, cx: number, cy: number, w: number, h: number, attrs: Attrs = {}) =>
  rect(p, cx - w / 2, cy - h / 2, w, h, attrs);

export const circle = (p: Element | null, cx: number, cy: number, r: number, attrs: Attrs = {}) =>
  el(p, 'circle', { cx, cy, r, ...attrs });

export const ellipse = (p: Element | null, cx: number, cy: number, rx: number, ry: number, attrs: Attrs = {}) =>
  el(p, 'ellipse', { cx, cy, rx, ry, ...attrs });

export const line = (p: Element | null, x1: number, y1: number, x2: number, y2: number, attrs: Attrs = {}) =>
  el(p, 'line', { x1, y1, x2, y2, ...attrs });

export const path = (p: Element | null, d: string, attrs: Attrs = {}) => el(p, 'path', { d, ...attrs });

export const polygon = (p: Element | null, points: [number, number][], attrs: Attrs = {}) =>
  el(p, 'polygon', { points: points.map((pt) => pt.join(',')).join(' '), ...attrs });

export const text = (p: Element | null, x: number, y: number, str: string, attrs: Attrs = {}) =>
  el(p, 'text', { x, y, 'text-anchor': 'middle', ...attrs }, str);

/**
 * A placeholder label: small, dim, monospace. It names a rough shape so the animatic
 * reads; it is scaffolding, not script text.
 */
export const tag = (p: Element | null, x: number, y: number, str: string, attrs: Attrs = {}) =>
  text(p, x, y, str, { cls: 'ph', ...attrs });

/**
 * Prepare a path or line to be drawn on: it starts invisible, and tweening
 * `strokeDashoffset` to 0 draws it from its start. (The gap is longer than the path so a
 * round line cap never leaves a stray dot at the far end.)
 */
export function drawOn<T extends SVGGeometryElement>(shape: T): T {
  const len = shape.getTotalLength();
  shape.style.strokeDasharray = `${len} ${len * 2 + 10}`;
  shape.style.strokeDashoffset = String(len);
  return shape;
}

/** Even-odd point-in-polygon test. */
export function inPolygon(x: number, y: number, pts: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

let clipCount = 0;

/** A group clipped to a rectangle. Use it for scenes whose art would spill into the words. */
export function clipped(parent: Element, x: number, y: number, w: number, h: number): SVGGElement {
  const id = `clip-${clipCount++}`;
  const cp = el(parent, 'clipPath', { id });
  rect(cp, x, y, w, h);
  return g(parent, { 'clip-path': `url(#${id})` });
}

/** A sine wave as a path, sampled every pixel so short wavelengths stay true. */
export function wavePath(x0: number, x1: number, y: number, amp: number, wavelength: number, phase = 0): string {
  let d = '';
  for (let x = x0; x <= x1; x += 0.5) {
    const v = y + amp * Math.sin(((x - x0) / wavelength) * Math.PI * 2 + phase);
    d += `${x === x0 ? 'M' : 'L'}${x} ${v.toFixed(1)}`;
  }
  return d;
}
