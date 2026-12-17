/**
 * volcanoes: the topic's look, "Cold mountain, hot rock" (concepts/README.md). Everything above
 * ground is cold blue light; deep rock is bottle green; the only warm thing anywhere is magma.
 *
 * Here: the palette, the skies, the air, the finish, and the lettering.
 */
import './look.css';
import { cached, clamp, offscreen, prng, rgba, type Ctx } from '../../src/engine/draw';
import { SANS, SERIF } from '../../src/engine/house';
import type { AshTone } from './art/puffs';
import type { Light } from './art/mountain';

export const C = {
  night: '#050b18',
  deep: '#0a1a3a',
  blue: '#3b629b',
  pale: '#c4d0da',
  ink: '#eef3fb',
  dim: '#8ea6c6',
  ember: '#e25c1c',
  fire: '#ff8a34',
  hot: '#ffd08a',
  water: '#6fc3ff',
  /** Mantle rock. */
  green: '#1f4a3c',
};

/** A clear, cold morning; the sun is low on the left, which is south-east when we look west. */
export const MORNING: Light = { sun: [-0.86, 0.36, 0.42], key: '#ffdcb8', fill: '#6488c2', haze: '#7d9cc4', thick: 0.03, snow: '#eef3fb', rock: '#5d5552', forest: '#14282b', gain: 1.02 };

/** Ash in that light. */
export const ASH: AshTone = { name: 'ash', lit: '#d9d2cc', mid: '#7b7680', dark: '#23222e', sun: [-0.7, -0.55] };
export const STEAM: AshTone = { name: 'steam', lit: '#ffffff', mid: '#c3d2e6', dark: '#8fa6c6', sun: [-0.7, -0.55] };

/** A sky: colours from the top down to the horizon. */
export function sky(c: Ctx, stops: string[], horizon = 440) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(-100, -100, 1800, 1100);
}
export const DAY = ['#0a1a3a', '#1f3f74', '#4a74ad', '#c4d0da'];

/** A bank of mist lying across the picture. */
export function mist(c: Ctx, y: number, h: number, a: number, col = '#9db4d0') {
  const g = c.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, rgba(col, 0));
  g.addColorStop(0.55, rgba(col, a));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  c.fillRect(-100, y - h, 1800, h * 2);
}

/** The dark the words are said over: the picture sinks into it from `from` down. */
export function scrim(c: Ctx, from = 470, a = 0.94) {
  const g = c.createLinearGradient(0, from, 0, 900);
  g.addColorStop(0, rgba(C.night, 0));
  g.addColorStop(0.45, rgba(C.night, 0.74 * a));
  g.addColorStop(1, rgba(C.night, a));
  c.fillStyle = g;
  c.fillRect(0, from, 1600, 900 - from);
}

/** The finish on every frame: corners a little darker, and a fine grain that keeps the wide skies from banding. */
export function finish(c: Ctx, life = 0, corners = 0.34) {
  const v = cached('vol-vignette', () => {
    const [cv, g] = offscreen(400, 225);
    const r = g.createRadialGradient(200, 92, 70, 200, 100, 250);
    r.addColorStop(0, 'rgba(2,5,14,0)');
    r.addColorStop(1, 'rgba(2,5,14,1)');
    g.fillStyle = r;
    g.fillRect(0, 0, 400, 225);
    return cv;
  });
  c.save();
  c.globalAlpha = corners;
  c.drawImage(v, 0, 0, 1600, 900);
  const n = cached('vol-grain', () => {
    const [cv, g] = offscreen(512, 512);
    const im = g.createImageData(512, 512);
    const r = prng(5);
    for (let i = 0; i < im.data.length; i += 4) {
      const k = r() < 0.5 ? 0 : 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = k;
      im.data[i + 3] = r() * 15;
    }
    g.putImageData(im, 0, 0);
    return cv;
  });
  // (the grain steps at twelve a second, as film's does; it is too faint to read as motion)
  const s = Math.floor(life * 12);
  const ox = (s * 197) % 512, oy = (s * 331) % 512;
  c.globalAlpha = 1;
  for (let x = -ox; x < 1600; x += 512) for (let y = -oy; y < 900; y += 512) c.drawImage(n, x, y);
  c.restore();
}

/** A soft round light. */
export function light(c: Ctx, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.003 || r <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(0.4, rgba(col, a * 0.36));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** Slow, smooth wandering between -1 and 1, for things that must never sit quite still. */
export const drift = (t: number, seed = 0) => Math.sin(t * 0.61 + seed * 2.1) * 0.6 + Math.sin(t * 1.07 + seed * 5.3) * 0.4;

/** A small label in spaced capitals. */
export function label(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, align: CanvasTextAlign = 'center') {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `600 ${size}px ${SANS}`;
  const gap = size * 0.2;
  c.letterSpacing = `${gap}px`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str.toUpperCase(), x + (align === 'center' ? gap / 2 : 0), y);
  c.restore();
}

/** A figure in the serif. */
export function figure(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, align: CanvasTextAlign = 'center') {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `500 ${size}px ${SERIF}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str, x, y);
  c.restore();
}
