/**
 * Direction A, "Lumen": the world is dark and everything that matters is a light source.
 * Shapes are deep, desaturated silhouettes; colour arrives as light, added on top
 * ('lighter' compositing), so overlapping glows burn towards white the way real light does.
 */
import { cached, circle, clamp, H, offscreen, prng, rgba, TAU, W, type Ctx } from '../canvas';
import type { Env } from '../types';

export const L = {
  bg0: '#070618',
  bg1: '#15113A',
  deep: '#14123A',
  body: '#1D1A4C',
  mid: '#2C2870',
  hi: '#4B45AE',
  line: '#7A74DA',
  ink: '#F3EFFF',
  dim: '#9D97D6',
  amber: '#FFB23E',
  gold: '#FFCB6B',
  hot: '#FFF2D8',
  cyan: '#58E1FF',
  blue: '#4D7CFF',
  violet: '#9E7BFF',
  rose: '#FF4777',
};
export const SANS = '"Sora Variable", system-ui, sans-serif';
export const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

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

/** Night backdrop: a deep gradient, one large breath of violet, a vignette. Cached per size. */
export function backdrop(c: Ctx, env: Env, tint = L.bg1, cx = 0.5, cy = 0.42) {
  const key = `lumen-bg-${tint}-${cx}-${cy}-${Math.round(env.k * 100)}`;
  const cv = cached(key, () => {
    const [bg, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);
    const lin = g.createLinearGradient(0, 0, 0, H);
    lin.addColorStop(0, L.bg0);
    lin.addColorStop(1, '#0E0B2A');
    g.fillStyle = lin;
    g.fillRect(0, 0, W, H);
    const rad = g.createRadialGradient(W * cx, H * cy, 0, W * cx, H * cy, 900);
    rad.addColorStop(0, rgba(tint, 0.95));
    rad.addColorStop(0.5, rgba(tint, 0.4));
    rad.addColorStop(1, rgba(tint, 0));
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(W / 2, H * 0.45, 500, W / 2, H * 0.45, 1050);
    vig.addColorStop(0, 'rgba(3,2,12,0)');
    vig.addColorStop(1, 'rgba(3,2,12,0.72)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    return bg;
  });
  c.drawImage(cv, 0, 0, W, H);
}

/** Fine film grain over the finished frame: it hides gradient banding in the darks. */
export function grain(c: Ctx, env: Env, strength = 0.05) {
  const tile = cached('lumen-grain', () => {
    const [cv, g] = offscreen(256, 256);
    const img = g.createImageData(256, 256);
    const rand = prng(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  });
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = strength;
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  c.fillRect(0, 0, W * env.k, H * env.k);
  c.restore();
}

/** Dust drifting in the light: slow, sparse, the same every time. */
export function dust(c: Ctx, t: number, seed: number, count: number, color: string, a = 0.5, scale = 1) {
  const rand = prng(seed);
  for (let i = 0; i < count; i++) {
    const x0 = rand() * W;
    const y0 = rand() * 640;
    const sp = 4 + rand() * 10;
    const ph = rand() * TAU;
    const r = (0.8 + rand() * 1.8) * scale;
    const tw = 0.45 + 0.55 * Math.sin(t * (0.3 + rand() * 0.5) + ph);
    const x = (x0 + t * sp) % W;
    const y = y0 + Math.sin(t * 0.25 + ph) * 14;
    glow(c, x, y, r * 5, color, a * tw * 0.5);
    c.fillStyle = rgba(color, a * tw);
    circle(c, x, y, r * 0.6);
    c.fill();
  }
}

/** A small technical label: mono caps with a hairline leader. Short labels only (bible). */
export function label(c: Ctx, x: number, y: number, str: string, a: number, opts: { to?: [number, number]; align?: CanvasTextAlign; color?: string } = {}) {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha *= clamp(a);
  const color = opts.color ?? L.dim;
  if (opts.to) {
    c.strokeStyle = rgba(color, 0.55);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y + 8);
    c.lineTo(opts.to[0], opts.to[1]);
    c.stroke();
    c.fillStyle = color;
    circle(c, opts.to[0], opts.to[1], 2.6);
    c.fill();
  }
  c.font = `500 15px ${MONO}`;
  c.textAlign = opts.align ?? 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.letterSpacing = '2.2px';
  c.fillText(str.toUpperCase(), x, y);
  c.restore();
}
