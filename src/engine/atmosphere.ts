/**
 * Atmosphere: the air a shot sits in.
 *
 * Objects alone look like a diagram. What makes a frame feel lit is everything between the
 * objects and the lens: a breath of colour where the light reaches the air, faint guide
 * rings or lines, soft out-of-focus orbs (bokeh) at several depths, specks of dust, light
 * bleeding out of whatever is bright (bloom), and film grain.
 *
 * This is one layer for every shot and every topic: a topic hands over its palette, a shot
 * says where its light is, and paints in four steps:
 *
 *   const air = atmosphere({ palette, seed, light: [800, 330] });
 *   air.behind(c, at);   // canvas, haze, guides, dust, far bokeh
 *   ...the shot's own things...
 *   air.over(c, at);     // bloom of everything painted so far, then near bokeh
 *   ...caption...
 *   air.grain(c, at);
 *
 * Like every painter here it is a pure function of the moment: `life` drifts the orbs and
 * dust, and the same `life` always gives the same picture.
 */
import { cached, circle, H, offscreen, prng, rgba, TAU, W, type Ctx } from './draw';

export interface AirPalette {
  /** The dark of the canvas, top and bottom. */
  bg0: string;
  bg1: string;
  /** The colour of the air where the light reaches it. */
  tint: string;
  /** Bokeh colours: the palette's own, most common first. */
  orbs: string[];
  /** One accent for the nearest, largest orbs at the frame's edge. */
  accent: string;
  /** Guide rings and lines. */
  line: string;
  /** Specks of dust. */
  dust: string;
}

/** A faint construction line: a ring (optionally squashed, to lie on the ground) or a straight line. */
export type Guide = { ring: [x: number, y: number, r: number]; squash?: number } | { line: [x0: number, y0: number, x1: number, y1: number] };

export interface Air {
  palette: AirPalette;
  /** Where the orbs and dust fall: change it to reshuffle them. */
  seed: number;
  /** Where the shot's light is. The haze gathers there, and the guides are brightest near it. */
  light: [x: number, y: number];
  /** How far the haze reaches, in stage units. */
  reach?: number;
  /** How thick the haze is, 0..1. */
  haze?: number;
  guides?: Guide[];
  /** How many far orbs. */
  orbs?: number;
  /** Circles the far orbs keep out of: the shot's own things, which should stay clean. */
  clear?: [x: number, y: number, r: number][];
  /** How strongly bright things bleed into the air, 0..1. */
  bloom?: number;
  grain?: number;
}

/** The moment: backing-store pixels per stage unit, and seconds on screen (0 for a still). */
export interface AirMoment {
  k: number;
  life?: number;
}

export interface Atmosphere {
  behind(c: Ctx, at: AirMoment): void;
  over(c: Ctx, at: AirMoment): void;
  grain(c: Ctx, at: AirMoment): void;
}

export function atmosphere(air: Air): Atmosphere {
  const { palette: p, seed, light } = air;
  const reach = air.reach ?? 760;
  const key = JSON.stringify(air);

  const behind = (c: Ctx, { k, life = 0 }: AirMoment) => {
    // The part that never moves is painted once: canvas, haze, vignette, guides.
    const still = cached(`air-${key}-${Math.round(k * 100)}`, () => {
      const [cv, g] = offscreen(W * k, H * k);
      g.scale(k, k);
      const lin = g.createLinearGradient(0, 0, 0, H);
      lin.addColorStop(0, p.bg0);
      lin.addColorStop(1, p.bg1);
      g.fillStyle = lin;
      g.fillRect(0, 0, W, H);
      // haze: the air lit from where the light is, with a long soft fall-off
      const rad = g.createRadialGradient(light[0], light[1], 0, light[0], light[1], reach);
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        rad.addColorStop(u, rgba(p.tint, (air.haze ?? 0.9) * (1 - u * u) ** 2));
      }
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
      const vig = g.createRadialGradient(W / 2, H * 0.44, 480, W / 2, H * 0.44, 1080);
      vig.addColorStop(0, rgba(p.bg0, 0));
      vig.addColorStop(1, rgba(p.bg0, 0.8));
      g.fillStyle = vig;
      g.fillRect(0, 0, W, H);
      // guides: hairlines that catch the light near its source and are lost in the dark
      const lit = g.createRadialGradient(light[0], light[1], 0, light[0], light[1], reach * 1.25);
      lit.addColorStop(0, rgba(p.line, 0.42));
      lit.addColorStop(0.45, rgba(p.line, 0.2));
      lit.addColorStop(1, rgba(p.line, 0.03));
      g.strokeStyle = lit;
      g.lineWidth = 1.5;
      g.globalCompositeOperation = 'lighter';
      for (const gd of air.guides ?? []) {
        g.beginPath();
        if ('ring' in gd) g.ellipse(gd.ring[0], gd.ring[1], gd.ring[2], gd.ring[2] * (gd.squash ?? 1), 0, 0, TAU);
        else {
          g.moveTo(gd.line[0], gd.line[1]);
          g.lineTo(gd.line[2], gd.line[3]);
        }
        g.stroke();
      }
      return cv;
    });
    c.drawImage(still, 0, 0, W, H);

    // dust: sharp specks far behind everything
    const rand = prng(seed);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const x = (rand() * W + life * (2 + rand() * 5)) % W;
      const y = rand() * 660;
      const r = 0.7 + rand() * 1.3;
      const a = 0.18 + rand() * 0.5;
      soft(c, x, y, r * 5, p.dust, a * 0.35);
      c.fillStyle = rgba(p.dust, a);
      circle(c, x, y, r);
      c.fill();
    }
    // far bokeh: mid-sized discs, well out of focus
    const n = air.orbs ?? 9;
    for (let i = 0; i < n; i++) {
      // spread across the frame in loose columns, so they never clump
      const x = (((i + 0.15 + rand() * 0.7) / n) * (W + 200) - 100 + life * (4 + rand() * 7)) % (W + 200);
      const r = 24 + rand() ** 1.6 * 78;
      const color = p.orbs[Math.floor(rand() ** 1.7 * p.orbs.length)];
      const a = 0.06 + rand() * 0.07;
      // try a few heights, and take the first that is clear of the shot's own things
      let y = 0;
      for (let tries = 0; tries < 8; tries++) {
        y = 30 + rand() * 570;
        if (!(air.clear ?? []).some(([qx, qy, qr]) => Math.hypot(x - qx, y - qy) < qr + r)) break;
        if (tries === 7) y = -999;
      }
      orb(c, x, y, r, color, a);
    }
    c.restore();
  };

  const over = (c: Ctx, { life = 0 }: AirMoment) => {
    bloom(c, air.bloom ?? 0.5);
    // near bokeh: a few very large, very soft discs at the frame's edges, in the accent colour
    const rand = prng(seed + 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const side = i === 1 ? -1 : 1;
      const x = W / 2 + side * (700 + rand() * 150) + life * 5;
      const y = 80 + rand() * 520;
      orb(c, x, y, 70 + rand() * 80, i === 2 ? p.orbs[0] : p.accent, 0.07 + rand() * 0.05, true);
    }
    c.restore();
  };

  const grain = (c: Ctx, { k }: AirMoment) => {
    const tile = cached('air-grain', () => {
      const [cv, g] = offscreen(256, 256);
      const img = g.createImageData(256, 256);
      const rand = prng(7);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = rand() * 255;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      return cv;
    });
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = air.grain ?? 0.045;
    c.fillStyle = c.createPattern(tile, 'repeat')!;
    c.fillRect(0, 0, W * k, H * k);
    c.restore();
  };

  return { behind, over, grain };
}

/** A soft round light with a hot centre and a long faint skirt. Draw it additively. */
function soft(c: Ctx, x: number, y: number, r: number, color: string, a: number) {
  const sprite = cached(`air-soft-${color}`, () => {
    const [cv, g] = offscreen(128, 128);
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [stop, alpha] of [[0, 1], [0.14, 0.52], [0.42, 0.13], [0.8, 0.014], [1, 0]]) grad.addColorStop(stop, rgba(color, alpha));
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return cv;
  });
  c.globalAlpha = Math.min(1, a);
  c.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}

/**
 * One out-of-focus point of light: an even disc with a slightly brighter rim, as a lens
 * draws it. `near` ones are further out of focus still: no rim, a softer edge.
 */
function orb(c: Ctx, x: number, y: number, r: number, color: string, a: number, near = false) {
  const sprite = cached(`air-orb-${color}-${near}`, () => {
    const [cv, g] = offscreen(256, 256);
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    const stops = near
      ? [[0, 0.7], [0.6, 0.62], [0.82, 0.4], [1, 0]]
      : [[0, 0.5], [0.7, 0.56], [0.9, 0.84], [0.955, 1], [1, 0]];
    for (const [stop, alpha] of stops) grad.addColorStop(stop, rgba(color, alpha));
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return cv;
  });
  c.globalAlpha = a;
  c.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}

const mips: HTMLCanvasElement[] = [];
/**
 * Bloom: what is bright in the picture so far bleeds into the air around it. The picture is
 * halved again and again (each halving is a small blur), the darks are dropped so only light
 * bleeds, and the small copies are added back on top, wide ones and tight ones together.
 * It reads the canvas it is painting on, costs a handful of small draws, and its reach is a
 * share of the frame, so it looks the same at any resolution.
 */
function bloom(c: Ctx, strength: number) {
  if (strength <= 0.003) return;
  const src = c.canvas;
  const LEVELS = 6;
  let prev: HTMLCanvasElement = src;
  for (let i = 0; i < LEVELS; i++) {
    const cv = (mips[i] ??= document.createElement('canvas'));
    const w = Math.max(1, Math.round(src.width / 2 ** (i + 1)));
    const h = Math.max(1, Math.round(src.height / 2 ** (i + 1)));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const g = cv.getContext('2d')!;
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'copy';
    g.drawImage(prev, 0, 0, w, h);
    if (i === 1) {
      // keep the light, drop the dark: the picture multiplied by itself, twice over
      g.globalCompositeOperation = 'multiply';
      g.drawImage(cv, 0, 0);
      g.drawImage(cv, 0, 0);
    }
    prev = cv;
  }
  // back up the chain, each level adding the wider one below it: a smooth, wide falloff
  for (let i = LEVELS - 2; i >= 2; i--) {
    const g = mips[i].getContext('2d')!;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.9;
    g.imageSmoothingQuality = 'high';
    g.drawImage(mips[i + 1], 0, 0, mips[i].width, mips[i].height);
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingQuality = 'high';
  c.globalAlpha = Math.min(1, strength);
  c.drawImage(mips[2], 0, 0, src.width, src.height);
  c.restore();
}
