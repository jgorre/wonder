/**
 * Direction B, "Riso": every frame is a printed page. Three spot inks on warm paper,
 * overprinting where they overlap, shaded only with halftone dots. No gradients, no glow.
 *
 * It is drawn the way a press prints: each ink has its own plate (a canvas holding only
 * "how much ink here"), the plates are tinted, given a little unevenness, and laid onto
 * the paper one after another with multiply, each a hair out of register.
 */
import { cached, H, offscreen, prng, W, type Affine, type Ctx } from '../canvas';
import type { Env } from '../types';

export const R = {
  paper: '#F3EBDC',
  blue: '#2A3EAE',
  red: '#FF5445',
  yellow: '#FFC42E',
};
export const SERIF = '"Fraunces Variable", Georgia, serif';

export type Ink = 'blue' | 'red' | 'yellow';
const INKS: Ink[] = ['yellow', 'red', 'blue']; // printing order: lightest first
const ANGLE: Record<Ink, number> = { blue: 0.5, red: 1.31, yellow: 0.05 }; // screen angles, radians
const REGISTER: Record<Ink, [number, number]> = { blue: [0, 0], red: [1.5, 0.9], yellow: [-1.1, 1.3] };
/** Halftone cell, in stage units. Big enough to see: the dots are part of the look. */
const CELL = 6.5;

export type Tones = Partial<Record<Ink, number>>;

/** The press for one frame: three plates that share one transform. */
export class Press {
  readonly plates: Record<Ink, Ctx>;
  /**
   * 0..1: how far to close the page up toward one even tint. Dark ink beside bare paper is the
   * highest contrast there is, and when the camera rushes across such a page it strobes. So at
   * speed a painter raises this: solid blue thins, bare paper takes a tint, the warm inks fade,
   * and the page comes back into full contrast as the camera settles.
   */
  flat = 0;
  private patterns = new Map<string, CanvasPattern>();
  constructor(
    readonly env: Env,
    plates: Record<Ink, Ctx>,
  ) {
    this.plates = plates;
  }

  /** The amount of an ink actually printed, after `flat`. */
  private amount(ink: Ink, tones: Tones, over: boolean): number {
    const a = tones[ink] ?? 0;
    if (this.flat <= 0 || (over && a <= 0)) return a;
    return ink === 'blue' ? a + (0.5 - a) * this.flat : a * (1 - 0.85 * this.flat);
  }

  private each(fn: (c: Ctx, ink: Ink) => void) {
    for (const ink of INKS) fn(this.plates[ink], ink);
  }

  /** Halftone screen of one ink at one density (0..1), fixed to the page, not the picture. */
  private screen(ink: Ink, amount: number): CanvasPattern | string {
    if (amount >= 0.97) return '#000';
    const step = Math.round(amount * 20) / 20;
    const key = `${ink}-${step}-${Math.round(this.env.k * 100)}`;
    let pat = this.patterns.get(key);
    if (!pat) {
      const tile = cached(`riso-dot-${step}`, () => {
        const size = 64;
        const [cv, g] = offscreen(size, size);
        g.fillStyle = '#000';
        if (step <= 0.6) {
          g.beginPath();
          g.arc(size / 2, size / 2, size * Math.sqrt(step / Math.PI), 0, Math.PI * 2);
          g.fill();
        } else {
          // dense tones: ink everywhere except a small hole of paper
          g.fillRect(0, 0, size, size);
          g.globalCompositeOperation = 'destination-out';
          for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size]]) {
            g.beginPath();
            g.arc(x, y, size * Math.sqrt((1 - step) / Math.PI), 0, Math.PI * 2);
            g.fill();
          }
        }
        return cv;
      });
      pat = this.plates[ink].createPattern(tile, 'repeat')!;
      const sc = (CELL * this.env.k) / 64;
      pat.setTransform(new DOMMatrix().rotate((ANGLE[ink] * 180) / Math.PI).scale(sc, sc));
      this.patterns.set(key, pat);
    }
    return pat;
  }

  /**
   * Print a shape. It is opaque: it first clears whatever was under it on every plate, then
   * lays down its own inks. `over: true` prints on top instead (overprint: inks add up).
   */
  fill(path: (c: Ctx) => void, tones: Tones, over = false) {
    this.each((c, ink) => {
      const amount = this.amount(ink, tones, over);
      if (over && amount <= 0) return;
      path(c);
      const m = c.getTransform();
      c.setTransform(1, 0, 0, 1, 0, 0); // the halftone screen belongs to the page
      if (!over) {
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = '#000';
        c.fill();
        c.globalCompositeOperation = 'source-over';
      }
      if (amount > 0.02) {
        c.fillStyle = this.screen(ink, amount);
        c.fill();
      }
      c.setTransform(m);
    });
  }

  /** A stroked line. Opaque by default, like `fill`. */
  stroke(path: (c: Ctx) => void, width: number, tones: Tones, over = false) {
    this.each((c, ink) => {
      const amount = this.amount(ink, tones, over);
      if (over && amount <= 0) return;
      path(c);
      c.lineWidth = width;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      if (!over) {
        c.globalCompositeOperation = 'destination-out';
        c.strokeStyle = '#000';
        c.stroke();
        c.globalCompositeOperation = 'source-over';
      }
      if (amount > 0.02) {
        c.strokeStyle = amount >= 0.97 ? '#000' : (this.screen(ink, amount) as CanvasPattern);
        c.stroke();
      }
    });
  }

  rect(x: number, y: number, w: number, h: number, tones: Tones, over = false) {
    this.fill((c) => (c.beginPath(), c.rect(x, y, w, h)), tones, over);
  }
  rrect(x: number, y: number, w: number, h: number, r: number, tones: Tones, over = false) {
    this.fill((c) => (c.beginPath(), c.roundRect(x, y, w, h, Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)))), tones, over);
  }
  circle(x: number, y: number, r: number, tones: Tones, over = false) {
    if (r <= 0) return;
    this.fill((c) => (c.beginPath(), c.arc(x, y, r, 0, Math.PI * 2)), tones, over);
  }
  poly(pts: number[][], tones: Tones, over = false) {
    this.fill((c) => {
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    }, tones, over);
  }
  line(x1: number, y1: number, x2: number, y2: number, width: number, tones: Tones, over = false) {
    this.stroke((c) => (c.beginPath(), c.moveTo(x1, y1), c.lineTo(x2, y2)), width, tones, over);
  }

  /** Text, set in the serif. `tones` all zero knocks the letters out to bare paper. */
  text(str: string, x: number, y: number, font: string, tones: Tones, align: CanvasTextAlign = 'left', over = false) {
    this.each((c, ink) => {
      const amount = this.amount(ink, tones, over);
      if (over && amount <= 0) return;
      c.font = font;
      c.textAlign = align;
      c.textBaseline = 'alphabetic';
      if (!over) {
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = '#000';
        c.fillText(str, x, y);
        c.globalCompositeOperation = 'source-over';
      }
      if (amount > 0.02) {
        c.fillStyle = '#000';
        c.globalAlpha = amount;
        c.fillText(str, x, y);
        c.globalAlpha = 1;
      }
    });
  }
  measure(str: string, font: string): number {
    const c = this.plates.blue;
    c.font = font;
    return c.measureText(str).width;
  }

  /** Run `draw` with every plate transformed (and optionally clipped to a rectangle). */
  within(a: Affine, draw: () => void, clip?: (c: Ctx) => void) {
    this.each((c) => {
      c.save();
      if (clip) {
        clip(c);
        c.clip();
      }
      c.translate(a.x, a.y);
      c.scale(a.s, a.s);
    });
    draw();
    this.each((c) => c.restore());
  }
  /** Run `draw` clipped to a path given in the current coordinates. */
  clipped(clip: (c: Ctx) => void, draw: () => void) {
    this.each((c) => {
      c.save();
      clip(c);
      c.clip();
    });
    draw();
    this.each((c) => c.restore());
  }
}

const plateCanvases: Partial<Record<Ink, HTMLCanvasElement>> = {};

/** Print one frame: `draw` puts ink on the plates, then the plates go onto the paper. */
export function print(c: Ctx, env: Env, draw: (p: Press) => void) {
  const bw = c.canvas.width;
  const bh = c.canvas.height;
  // the paper: warm, a little uneven, a few fibres
  const paper = cached(`riso-paper-${bw}`, () => {
    const [cv, g] = offscreen(bw, bh);
    g.fillStyle = R.paper;
    g.fillRect(0, 0, bw, bh);
    const tile = noiseTile();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.1;
    g.fillStyle = g.createPattern(tile, 'repeat')!;
    g.fillRect(0, 0, bw, bh);
    g.globalAlpha = 1;
    const rand = prng(21);
    g.strokeStyle = 'rgba(120,96,60,0.10)';
    g.lineWidth = Math.max(1, env.k * 0.8);
    for (let i = 0; i < 260; i++) {
      const x = rand() * bw;
      const y = rand() * bh;
      const a = rand() * Math.PI;
      const len = (6 + rand() * 16) * env.k;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }
    return cv;
  });
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.drawImage(paper, 0, 0);
  c.restore();

  const plates = {} as Record<Ink, Ctx>;
  for (const ink of INKS) {
    const cv = (plateCanvases[ink] ??= document.createElement('canvas'));
    if (cv.width !== bw || cv.height !== bh) {
      cv.width = bw;
      cv.height = bh;
    }
    const g = cv.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, bw, bh);
    g.setTransform(env.k, 0, 0, env.k, 0, 0);
    plates[ink] = g;
  }
  draw(new Press(env, plates));

  const mottle = c.createPattern(noiseTile(), 'repeat')!;
  for (const ink of INKS) {
    const g = plates[ink];
    g.setTransform(1, 0, 0, 1, 0, 0);
    // tint the coverage with the ink
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = R[ink];
    g.fillRect(0, 0, bw, bh);
    // riso ink never lies perfectly flat: take a little away, unevenly
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = ink === 'yellow' ? 0.1 : 0.17;
    g.fillStyle = mottle;
    g.fillRect(0, 0, bw, bh);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'multiply';
    c.drawImage(g.canvas, REGISTER[ink][0] * env.k, REGISTER[ink][1] * env.k);
    c.restore();
  }
}

function noiseTile(): HTMLCanvasElement {
  return cached('riso-noise', () => {
    const [cv, g] = offscreen(256, 256);
    const img = g.createImageData(256, 256);
    const rand = prng(5);
    for (let i = 0; i < img.data.length; i += 4) {
      // soft, clumpy: mostly nothing, sometimes a speck
      const v = rand();
      const a = v > 0.9 ? 255 : v > 0.55 ? 130 * rand() : 40 * rand();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 60;
      img.data[i + 3] = a;
    }
    g.putImageData(img, 0, 0);
    return cv;
  });
}

/** Stage size, re-exported for painters. */
export { H, W };
