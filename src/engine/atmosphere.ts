/**
 * Atmosphere: the air a shot sits in. A dial, not wallpaper (docs/art-direction.md).
 *
 * Two things decide it:
 *
 *   the preset     what the air is made of. One per topic, from that topic's world: the chip's
 *                  is light in a dark vacuum (bokeh, lens flare, faint orbit rings), the bank's
 *                  a quiet warm hall (lamplight, ruled ledger lines, gold motes with money).
 *   the intensity  how much of it, 0..1. Set per shot, and it defaults to LOW: most shots have
 *                  barely any. A shot may turn it up for a spectacle, moment by moment.
 *
 *   const air = atmosphere(AIR.chip, { seed, light: [800, 330] });
 *   air.behind(c, at);   // canvas, lit air, guide lines, dust, far bokeh
 *   ...the shot's own things...
 *   air.over(c, at);     // motes, bloom of everything painted so far, near bokeh
 *   ...caption...
 *   air.grain(c, at);
 *
 * Like every painter here it is a pure function of the moment: `life` drifts things, and the
 * same moment always gives the same picture. The subject always wins: if the air is noticed
 * before the idea, the intensity is too high.
 */
import { cached, circle, clamp, H, lerp, offscreen, prng, rgba, TAU, W, type Ctx } from './draw';

export interface AirPalette {
  /** The dark of the canvas, top and bottom. */
  bg0: string;
  bg1: string;
  /** The colour of the air where the light reaches it. */
  tint: string;
  /** Bokeh colours: the palette's own, most common first. */
  orbs: string[];
  /** Guide rings and lines. */
  line: string;
  /** Specks of dust, and motes. */
  dust: string;
}

/** What a topic's air is made of. */
export interface AirPreset {
  palette: AirPalette;
  /** How thick the lit air is at full intensity, 0..1. */
  haze: number;
  /** A second pool of light from overhead (a lamp), 0..1. */
  lamp: number;
  /** How many out-of-focus orbs far behind, and how many very soft ones at the frame's edge. */
  bokeh: number;
  near: number;
  /** Lens-flare logic: orbs are lit by the shot's light, and ghosts of it sit on the axis through the lens. */
  flare: boolean;
  /** Whether this world draws the shot's guide rings. */
  rings: boolean;
  /** Ruled horizontal lines, this far apart in stage units (0 for none). */
  ledger: number;
  /** Specks of dust. */
  dust: number;
  /** Slow motes that exist only while a shot says there is money (see AirMoment.money). */
  motes: number;
}

export const AIR = {
  /** The chip topic: light in a dark vacuum. Blue and violet only: warm orbs go muddy on blue. */
  chip: {
    palette: { bg0: '#04051A', bg1: '#0A0B2C', tint: '#221C74', orbs: ['#8E86F0', '#5B7BFF', '#58C8FF'], line: '#9A93FF', dust: '#B9CCFF' },
    haze: 0.7,
    lamp: 0,
    bokeh: 11,
    near: 2,
    flare: true,
    rings: true,
    ledger: 0,
    dust: 34,
    motes: 0,
  },
  /** The bank topic: a quiet, warm hall. No orbs, no rings: lamplight, the lines of the books, gold motes. */
  bank: {
    palette: { bg0: '#030A07', bg1: '#07140E', tint: '#143524', orbs: [], line: '#E9C877', dust: '#FFD98A' },
    haze: 0.8,
    lamp: 0.5,
    bokeh: 0,
    near: 0,
    flare: false,
    rings: false,
    ledger: 46,
    dust: 0,
    motes: 9,
  },
  /** The cattle drive: dust hanging in low sun. Dusk oranges and purples; no orbs, no rings, just warm haze and dust. */
  cattle: {
    palette: { bg0: '#0B0612', bg1: '#170B19', tint: '#5C2E1C', orbs: [], line: '#E8A15C', dust: '#FFCF94' },
    haze: 0.75,
    lamp: 0,
    bokeh: 0,
    near: 0,
    flare: false,
    rings: false,
    ledger: 0,
    dust: 46,
    motes: 0,
  },
} satisfies Record<string, AirPreset>;

/** The default intensity: barely there. */
export const LOW = 0.3;

/** A faint ring (optionally squashed, to lie on the ground). */
export interface Ring {
  ring: [x: number, y: number, r: number];
  squash?: number;
}

/** What a shot says about its air. */
export interface Air {
  /** Where the orbs and dust fall: change it to reshuffle them. */
  seed: number;
  /** Where the shot's light is. The haze gathers there, and the guides are brightest near it. */
  light: [x: number, y: number];
  /** How much atmosphere, 0..1. Defaults to LOW. A moment may override it. */
  intensity?: number;
  /** How far the haze reaches, in stage units. */
  reach?: number;
  rings?: Ring[];
  /** Circles the far orbs keep out of: the shot's own things, which should stay clean. */
  clear?: [x: number, y: number, r: number][];
  /** How strongly bright things bleed into the air, 0..1. This is the subject's light, not the dial. */
  bloom?: number;
  grain?: number;
}

/** The moment: backing-store pixels per stage unit, and seconds on screen (0 for a still). */
export interface AirMoment {
  k: number;
  life?: number;
  /** The dial right now, if the shot turns it during the shot. */
  intensity?: number;
  /** How bright the shot's light is right now, 0..1: the orbs and flare are lit by it. */
  glow?: number;
  /** How much money is on screen right now, 0..1: the motes exist only then. */
  money?: number;
}

export interface Atmosphere {
  behind(c: Ctx, at: AirMoment): void;
  over(c: Ctx, at: AirMoment): void;
  grain(c: Ctx, at: AirMoment): void;
}

export function atmosphere(preset: AirPreset, air: Air): Atmosphere {
  const { palette: p } = preset;
  const { seed, light } = air;
  const reach = air.reach ?? 760;
  const key = JSON.stringify([p, preset.haze, preset.lamp, light, reach]);
  const dial = (at: AirMoment) => clamp(at.intensity ?? air.intensity ?? LOW);
  const clearOf = (x: number, y: number, r: number) => !(air.clear ?? []).some(([qx, qy, qr]) => Math.hypot(x - qx, y - qy) < qr + r);

  const behind = (c: Ctx, at: AirMoment) => {
    const life = at.life ?? 0;
    const i = dial(at);
    const glow = at.glow ?? 1;
    // The canvas, and the air lit from where the light is. Both are soft, so they are painted
    // once, small, and stretched: the same at any size.
    const base = cached(`air-base-${p.bg0}-${p.bg1}`, () => {
      const [cv, g] = offscreen(W / 2, H / 2);
      g.scale(0.5, 0.5);
      const lin = g.createLinearGradient(0, 0, 0, H);
      lin.addColorStop(0, p.bg0);
      lin.addColorStop(1, p.bg1);
      g.fillStyle = lin;
      g.fillRect(0, 0, W, H);
      return cv;
    });
    const lit = cached(`air-lit-${key}`, () => {
      const [cv, g] = offscreen(W / 2, H / 2);
      g.scale(0.5, 0.5);
      const rad = g.createRadialGradient(light[0], light[1], 0, light[0], light[1], reach);
      for (let n = 0; n <= 10; n++) {
        const u = n / 10;
        rad.addColorStop(u, rgba(p.tint, preset.haze * (1 - u * u) ** 2));
      }
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
      if (preset.lamp > 0) {
        // lamplight: a wide pool falling from above the frame
        g.save();
        g.translate(light[0], -260);
        g.scale(1.25, 1);
        const lamp = g.createRadialGradient(0, 0, 0, 0, 0, 900);
        for (let n = 0; n <= 10; n++) {
          const u = n / 10;
          lamp.addColorStop(u, rgba(p.tint, preset.lamp * (1 - u * u) ** 2));
        }
        g.fillStyle = lamp;
        g.fillRect(-W, 0, W * 2, H + 300);
        g.restore();
      }
      // the light is lost towards the corners
      g.globalCompositeOperation = 'destination-out';
      const vig = g.createRadialGradient(W / 2, H * 0.44, 480, W / 2, H * 0.44, 1080);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.8)');
      g.fillStyle = vig;
      g.fillRect(0, 0, W, H);
      return cv;
    });
    c.save();
    // (plain smoothing: asking for 'high' here stalls the GPU for a tenth of a second a frame)
    c.drawImage(base, 0, 0, W, H);
    c.globalAlpha = lerp(0.5, 1, i);
    c.drawImage(lit, 0, 0, W, H);
    c.restore();

    // guides: hairlines that catch the light near its source and are lost in the dark
    const guide = lerp(0.3, 1, i);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 1.5;
    if (preset.rings && air.rings?.length) {
      const g = c.createRadialGradient(light[0], light[1], 0, light[0], light[1], reach * 1.25);
      g.addColorStop(0, rgba(p.line, 0.42 * guide));
      g.addColorStop(0.45, rgba(p.line, 0.2 * guide));
      g.addColorStop(1, rgba(p.line, 0.03 * guide));
      c.strokeStyle = g;
      for (const { ring, squash } of air.rings) {
        c.beginPath();
        c.ellipse(ring[0], ring[1], ring[2], ring[2] * (squash ?? 1), 0, 0, TAU);
        c.stroke();
      }
    }
    if (preset.ledger > 0) {
      // the ruled lines of the books: level, evenly spaced, and read only where the lamplight falls
      const g = c.createLinearGradient(light[0] - reach, 0, light[0] + reach, 0);
      g.addColorStop(0, rgba(p.line, 0));
      g.addColorStop(0.5, rgba(p.line, 0.2 * guide));
      g.addColorStop(1, rgba(p.line, 0));
      c.strokeStyle = g;
      c.lineWidth = 1;
      c.beginPath();
      for (let y = light[1] % preset.ledger; y < 640; y += preset.ledger) {
        c.moveTo(light[0] - reach, Math.round(y) + 0.5);
        c.lineTo(light[0] + reach, Math.round(y) + 0.5);
      }
      c.stroke();
    }

    // dust: sharp specks far behind everything
    const rand = prng(seed);
    const speck = lerp(0.4, 1, i);
    for (let n = 0; n < preset.dust; n++) {
      // (it leaves the frame before it comes round again: a speck never vanishes in view)
      const x = ((rand() * (W + 48) + life * (2 + rand() * 5)) % (W + 48)) - 24;
      const y = rand() * 660 + Math.sin(life * 0.2 + n) * 6;
      const r = 0.7 + rand() * 1.3;
      const a = (0.18 + rand() * 0.5) * speck;
      soft(c, x, y, r * 5, p.dust, a * 0.35);
      c.fillStyle = rgba(p.dust, a);
      circle(c, x, y, r);
      c.fill();
    }
    // far bokeh: mid-sized discs, well out of focus, lit by the shot's light: the nearer it, the brighter
    const lens = clamp(i / 0.7) * (preset.flare ? 0.25 + 0.75 * glow : 1);
    for (const o of farOrbs(preset, air, life)) if (o.a * lens > 0.0005) orb(c, o.x, o.y, o.r, o.color, o.a * lens);
    // flare ghosts: small images of the light, strung along the line from it through the lens's centre
    if (preset.flare) {
      const dx = W / 2 - light[0];
      const dy = H * 0.4 - light[1];
      const off = clamp((Math.hypot(dx, dy) - 120) / 200);
      const ghosts: [number, number][] = [[0.55, 20], [0.9, 46], [1.22, 30]];
      ghosts.forEach(([u, r], n) => {
        const x = light[0] + dx * u;
        const y = light[1] + dy * u;
        if (clearOf(x, y, r)) orb(c, x, y, r, p.orbs[n % p.orbs.length], 0.1 * off * lens * glow);
      });
    }
    c.restore();
  };

  const over = (c: Ctx, at: AirMoment) => {
    const life = at.life ?? 0;
    const i = dial(at);
    c.save();
    c.globalCompositeOperation = 'lighter';
    // motes: a few slow specks of gold in the lamplight, there only while the money is
    const money = clamp(at.money ?? 0);
    if (preset.motes > 0 && money > 0.003) {
      const rand = prng(seed + 2);
      const BAND = 400;
      for (let n = 0; n < preset.motes; n++) {
        const x = light[0] + (rand() - 0.5) * 900 + Math.sin(life * (0.12 + rand() * 0.1) + n) * 16;
        // each rises slowly through a band around the light, fading in at the bottom and out at the top
        const u = (rand() + (life * (5 + rand() * 6)) / BAND) % 1;
        const y = light[1] + 170 - u * BAND;
        const r = 1 + rand() * 1.4;
        const a = Math.sin(Math.PI * u) ** 0.7 * (0.45 + rand() * 0.45) * money;
        soft(c, x, y, r * 7, p.dust, a * 0.5);
        c.fillStyle = rgba(p.dust, a);
        circle(c, x, y, r);
        c.fill();
      }
    }
    c.restore();
    bloom(c, air.bloom ?? 0.35);
    // near bokeh: very large, very soft discs at the frame's edges
    const rand = prng(seed + 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < preset.near; n++) {
      const side = n === 1 ? -1 : 1;
      const x = W / 2 + side * (700 + rand() * 150) + Math.sin(life * 0.11 + n) * 24;
      const y = 80 + rand() * 520;
      orb(c, x, y, 70 + rand() * 80, p.orbs[n % p.orbs.length], (0.07 + rand() * 0.05) * clamp(i / 0.7), true);
    }
    c.restore();
  };

  const grain = (c: Ctx, { k }: AirMoment) => {
    const tile = cached('air-grain', () => {
      const [cv, g] = offscreen(256, 256);
      const img = g.createImageData(256, 256);
      const rand = prng(7);
      for (let n = 0; n < img.data.length; n += 4) {
        img.data[n] = img.data[n + 1] = img.data[n + 2] = rand() * 255;
        img.data[n + 3] = 255;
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

/** One far orb at one moment: where it is, how large, and how strongly it shows. */
export interface FarOrb {
  x: number;
  y: number;
  r: number;
  color: string;
  a: number;
}

const smooth = (u: number) => u * u * (3 - 2 * u);
/** How wide the bands are in which an orb fades: near the frame's edge, and near a place it must keep clear of. */
const EDGE = 150;
const CLEAR = 130;

/**
 * The far bokeh at a moment: mid-sized discs, well out of focus, drifting slowly across the
 * frame. An orb is never there one frame and gone the next. Its path is fixed; it fades out
 * as it nears the edge of the frame (it has gone before the edge can cut it), fades out as it
 * drifts towards the shot's own things, and fades in again on the far side. A pure function
 * of `life`, so `npm run check:air` can prove it. Every orb is returned at every moment, in
 * the same order; one that cannot be seen has an `a` of 0.
 */
export function farOrbs(preset: AirPreset, air: Air, life: number): FarOrb[] {
  const { palette: p } = preset;
  const reach = air.reach ?? 760;
  // the same stream of numbers as `behind` draws its dust from, so both stay where they were
  const rand = prng(air.seed);
  for (let n = 0; n < preset.dust; n++) for (let k = 0; k < 5; k++) rand();
  const out: FarOrb[] = [];
  /** How far past each side of the frame an orb travels before it comes round again. */
  const M = 160;
  const span = W + 2 * M;
  for (let n = 0; n < preset.bokeh; n++) {
    // spread across the frame in loose columns, so they never clump
    const x = ((((n + 0.15 + rand() * 0.7) / preset.bokeh) * span + life * (4 + rand() * 7)) % span) - M;
    const r = 24 + rand() ** 1.6 * 78;
    const color = p.orbs[Math.floor(rand() ** 1.7 * p.orbs.length)];
    let a = 0.06 + rand() * 0.07;
    const y = 30 + rand() * 570 + Math.sin(life * 0.17 + n * 1.7) * 9;
    if (preset.flare) a *= 0.35 + 0.65 * (1 - clamp(Math.hypot(x - air.light[0], y - air.light[1]) / (reach * 1.1))) ** 1.5 * 1.6;
    // the frame's edges: gone by the time its middle reaches one
    a *= smooth(clamp(x / EDGE)) * smooth(clamp((W - x) / EDGE));
    // the shot's own things: it thins as it drifts towards them, and is gone before it touches
    for (const [qx, qy, qr] of air.clear ?? []) a *= smooth(clamp((Math.hypot(x - qx, y - qy) - (qr + r)) / CLEAR));
    out.push({ x, y, r, color, a });
  }
  return out;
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
export function bloom(c: Ctx, strength: number) {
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
