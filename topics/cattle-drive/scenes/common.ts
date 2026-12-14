/**
 * Pictures more than one shot shares: the plain in low sun (1.1, 1.7), and the overhead herd
 * with its crew (Chapters 2, 3, 4 and 5.5).
 */
import type { Frame } from '../../../src/engine/canvas';
import { clamp, lerp, mixHex, prng, rgba, W, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import { horseman, longhorn } from '../figures';
import { drawCrew, drawHerd, dust, ground, mainView, REMUDA_AT, remuda, riderAt, wagon, WAGON_AT, type HerdView, type Placed, type Rider } from '../herd';
import { C } from '../look';

// ---------------------------------------------------------------- the plain, side on

export const HORIZON = 400;
export const SUN: [number, number] = [1230, 372];

const PLAIN = (() => {
  const r = prng(5);
  const rows = [
    { y: 418, s: 0.42, n: 30, x0: 380, x1: 1180 },
    { y: 438, s: 0.52, n: 28, x0: 330, x1: 1230 },
    { y: 464, s: 0.64, n: 24, x0: 300, x1: 1270 },
    { y: 498, s: 0.8, n: 18, x0: 330, x1: 1250 },
  ];
  return rows.flatMap((row) =>
    Array.from({ length: row.n }, (_, i) => ({ x: row.x0 + ((i + r() * 0.8) / row.n) * (row.x1 - row.x0), y: row.y + (r() - 0.5) * 8, s: row.s * (0.9 + r() * 0.2), ph: r() * 6.28, fat: r() })),
  );
})();

/** The wide plain in low golden light, the herd on it, riders at its edges, dust hanging. */
export function plain(c: Ctx, f: Frame, a = 1) {
  c.save();
  c.globalAlpha *= a;
  // sky: warm at the horizon, dusk above
  const sky = c.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, rgba(C.dusk, 0.0));
  sky.addColorStop(0.6, rgba(C.rose, 0.18));
  sky.addColorStop(1, rgba(C.amber, 0.42));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, HORIZON);
  // the low sun
  glow(c, SUN[0], SUN[1], 520, C.amber, 0.45);
  glow(c, SUN[0], SUN[1], 140, C.sun, 0.8);
  glow(c, SUN[0], SUN[1], 40, C.hot, 1);
  // the land
  const land = c.createLinearGradient(0, HORIZON, 0, 640);
  land.addColorStop(0, mixHex(C.ground, C.amber, 0.25));
  land.addColorStop(0.3, C.ground);
  land.addColorStop(1, '#0B0612');
  c.fillStyle = land;
  c.fillRect(0, HORIZON, W, 900 - HORIZON);
  // the herd, back rows first
  const walk = f.life * 2.2;
  for (const b of PLAIN) {
    const dx = Math.sin(f.life * 0.3 + b.ph) * 2;
    longhorn(c, b.x + dx, b.y, b.s, '#160B16', C.sun, b.fat, walk + b.ph, mixHex(C.horn, C.sun, 0.3));
  }
  // dust in the low sun, over the herd
  haze(c, 800, 430, 620, 70, C.dust, 0.22);
  haze(c, 1050, 410, 380, 50, C.sun, 0.12);
  // riders at the edges
  horseman(c, 205, 520, 0.95, '#120912', C.sun, walk);
  horseman(c, 1365, 512, 0.9, '#120912', C.sun, walk + 1);
  horseman(c, 860, 414, 0.45, '#160B16', C.sun, walk + 2);
  c.restore();
}

// ---------------------------------------------------------------- overhead

export interface OverheadOpts {
  view?: Partial<HerdView>;
  /** Draw the crew; `lit` and `alpha` per rider. */
  crew?: { lit?: (r: Rider, i: number) => number; alpha?: (r: Rider, i: number) => number } | false;
  /** The dust at the back of the herd, 0..1. */
  dust?: number;
  wagon?: number;
  /** Where the wagon is, if not in its usual place (it rolls ahead to the next camp in 2.4). */
  wagonAt?: Rider;
  remuda?: number;
  lit?: { wagon?: number; remuda?: number };
  /** How fast the ground goes by (0: still). */
  pace?: number;
  /** A camera around a point: zoom about (x, y). */
  zoom?: { s: number; x: number; y: number };
}

/** The overhead herd of Chapter 2, as a shot sets it up. Returns the view and where the crew is. */
export function overhead(c: Ctx, f: Frame, o: OverheadOpts = {}): { view: HerdView; crew: Placed[] } {
  const view = mainView(f.life, o.view);
  c.save();
  if (o.zoom) {
    c.translate(o.zoom.x, o.zoom.y);
    c.scale(o.zoom.s, o.zoom.s);
    c.translate(-o.zoom.x, -o.zoom.y);
  }
  ground(c, f.life, o.pace ?? 10);
  if ((o.remuda ?? 0) > 0) {
    const p = riderAt(REMUDA_AT, view);
    c.save();
    c.globalAlpha *= o.remuda!;
    remuda(c, p.x, p.y, p.a, f.life, o.lit?.remuda ?? 0);
    c.restore();
  }
  if ((o.wagon ?? 0) > 0) {
    const p = riderAt(o.wagonAt ?? WAGON_AT, view);
    c.save();
    c.globalAlpha *= o.wagon!;
    wagon(c, p.x, p.y, p.a, o.lit?.wagon ?? 0.3);
    c.restore();
  }
  drawHerd(c, view);
  const crew = o.crew === false ? [] : drawCrew(c, view, o.crew ?? {});
  // dust at the back
  const d = o.dust ?? 0.25;
  if (d > 0) {
    const tail = view.trail.at(view.head - (view.length ?? 1000) * 1.0);
    dust(c, tail.x - 20, tail.y, 190, 90, 0.3 * d);
    dust(c, tail.x + 60, tail.y, 260, 70, 0.16 * d);
  }
  c.restore();
  return { view, crew };
}

/** A zoomed point as it lands on the stage. */
export const zoomed = (x: number, y: number, z?: { s: number; x: number; y: number }): [number, number] => (z ? [z.x + (x - z.x) * z.s, z.y + (y - z.y) * z.s] : [x, y]);

export const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export { lerp };
