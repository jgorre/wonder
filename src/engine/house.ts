/**
 * The house style's vocabulary (docs/art-direction.md, v1): light on a plain dark canvas.
 *
 * Everything a finished shot is drawn with that is not the air (./atmosphere.ts) or plain
 * geometry (./draw.ts): the soft lights, the point of light, the breathing camera, cached
 * sprites and the small label. A topic brings its own palette; nothing here has a colour.
 *
 * A scene opts in with `ctx.look('house')`, which also dresses the player's words, chrome and
 * touch-moment kit for that shot (./house.css).
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './house.css';
import { cached, circle, clamp, offscreen, rgba, W, type Ctx } from './draw';

export const SERIF = '"Newsreader Variable", "Iowan Old Style", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

/** A soft round light. Drawn additively, so several of them burn towards white. */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, a = 1) {
  if (a <= 0.003 || r <= 0.2) return;
  const sprite = cached(`lumen-glow-${color}`, () => {
    const [cv, g] = offscreen(256, 256);
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    // close to a gaussian: a hot centre and a very long, faint skirt
    for (const [stop, alpha] of [[0, 1], [0.06, 0.82], [0.14, 0.52], [0.26, 0.28], [0.42, 0.13], [0.6, 0.05], [0.8, 0.014], [1, 0]])
      grad.addColorStop(stop, rgba(color, alpha));
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return cv;
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  c.restore();
}

/**
 * Light with no source in it: lit dust, mist, the spill of a lamp on a wall. The same as
 * `glow` but with no hot centre, so a cloud of them reads as haze and not as a string of lamps.
 */
export function haze(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, a = 1) {
  if (a <= 0.003 || rx <= 0.2 || ry <= 0.2) return;
  const sprite = cached(`lumen-haze-${color}`, () => {
    const [cv, g] = offscreen(256, 256);
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      grad.addColorStop(u, rgba(color, (1 - u * u) ** 2));
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return cv;
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}

/**
 * The opposite of light: a soft pool of the canvas's own dark, laid under a solid thing so it
 * stands clear of the lit air behind it.
 */
export function shade(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, a = 1) {
  if (a <= 0.003) return;
  const sprite = cached(`house-shade-${color}`, () => {
    const [cv, g] = offscreen(256, 256);
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      grad.addColorStop(u, rgba(color, Math.min(1, 1.5 * (1 - u * u) ** 2)));
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return cv;
  });
  c.save();
  c.globalAlpha *= clamp(a);
  c.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}

/** A streak of light: a glow stretched along one axis (lens flare, beam, reflection). */
export function streak(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, a = 1, angle = 0) {
  if (a <= 0.003) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(rx / 100, ry / 100);
  glow(c, 0, 0, 100, color, a);
  c.restore();
}

/** The colours of a point of light: its wide skirt, its body, and its white-hot heart. */
export interface SparkColors {
  skirt: string;
  body: string;
  hot: string;
}

/**
 * A point of light with a small four-armed flare: the thing the eye follows (a question in
 * flight, a slider's bead). `s` is its size, 1 for one at rest in the middle of a frame.
 */
export function spark(c: Ctx, x: number, y: number, s: number, col: SparkColors, a = 1) {
  if (a <= 0.003 || s <= 0.01) return;
  glow(c, x, y, 150 * s, col.skirt, 0.34 * a);
  glow(c, x, y, 70 * s, col.body, 0.8 * a);
  glow(c, x, y, 30 * s, col.hot, a);
  streak(c, x, y, 120 * s, 3.8 * Math.max(0.6, s), col.hot, 0.7 * a);
  streak(c, x, y, 3.2 * Math.max(0.6, s), 72 * s, col.hot, 0.45 * a);
  c.fillStyle = rgba('#FFFFFF', Math.min(1, a * 1.4));
  circle(c, x, y, 6.5 * Math.sqrt(s));
  c.fill();
}

/**
 * A camera that is never quite still: it breathes in and out a little and drifts a few pixels.
 * Give it the film clock (`frame.film`), which runs on across a cut, so the camera does too.
 */
export function camera(c: Ctx, film: number, draw: () => void) {
  const s = 1.02 + 0.008 * Math.sin(film * 0.42);
  c.save();
  c.translate(W / 2 + 5 * Math.sin(film * 0.23), 330 + 3.5 * Math.sin(film * 0.31 + 1));
  c.scale(s, s);
  c.translate(-W / 2, -330);
  draw();
  c.restore();
}

/** Where the breathing camera puts a point of the picture, for things that must meet it from outside. */
export function throughCamera(film: number, x: number, y: number): [number, number] {
  const s = 1.02 + 0.008 * Math.sin(film * 0.42);
  return [W / 2 + 5 * Math.sin(film * 0.23) + (x - W / 2) * s, 330 + 3.5 * Math.sin(film * 0.31 + 1) + (y - 330) * s];
}

/** Something painted once, on a canvas just large enough for it, and placed by its corner. */
export interface Sprite {
  cv: HTMLCanvasElement;
  box: [x: number, y: number, w: number, h: number];
}
export function sprite(key: string, k: number, box: Sprite['box'], draw: (g: Ctx) => void): Sprite {
  const cv = cached(`${key}-${Math.round(k * 100)}`, () => {
    const [cv, g] = offscreen(box[2] * k, box[3] * k);
    g.scale(k, k);
    g.translate(-box[0], -box[1]);
    draw(g);
    return cv;
  });
  return { cv, box };
}
export const put = (c: Ctx, s: Sprite) => c.drawImage(s.cv, ...s.box);

/**
 * A short label: small capitals, widely spaced. `size` is in stage units; pass a size from
 * `legible()` so it can still be read on a phone.
 */
export function tag(c: Ctx, str: string, x: number, y: number, color: string, a = 1, align: CanvasTextAlign = 'center', size = 14) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `600 ${size}px ${SANS}`;
  const track = size * 0.23;
  c.letterSpacing = `${track}px`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  // (the tracking adds a trailing gap: nudge so the letters, not the gap, are centred)
  c.fillText(str.toUpperCase(), x + (align === 'center' ? track / 2 : align === 'right' ? track : 0), y);
  c.restore();
}

/** A rounded rectangle path whose four corners may differ (clockwise from top left). */
export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
