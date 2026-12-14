/**
 * Pictures more than one shot shares: the plain in low sun (1.1, 1.7), and the overhead herd
 * with its crew (Chapters 2 to 5).
 */
import type { Frame } from '../../../src/engine/canvas';
import { clamp, lerp, rgba, type Ctx } from '../../../src/engine/draw';
import { haze, spark } from '../../../src/engine/house';
import { drawFigure, mountedPose } from '../figures';
import { dustOver, lensOf, skyAndLand, tufts, type Cam, type View } from '../ground';
import { drawCrew, drawHerd, dust, ground, MAIN_HEAD, mainView, REMUDA_AT, remuda, riderAt, wagon, WAGON_AT, type HerdView, type Placed, type Rider } from '../herd';
import { C } from '../look';

// ---------------------------------------------------------------- the plain, from low down

/** Where the gathered herd stands on the ground, before it strings out along the trail. */
export const MASS_AT: [number, number] = [610, 346];
/** The camera on the plain: on a low rise, looking across the herd into the sun. */
export const LOW: Cam = { tx: 590, ty: 378, cx: 800, cy: 472, dist: 540, pitch: (16.5 * Math.PI) / 180 };
/** The one of the twelve who is the rider on the rise in front of us. */
export const FORE = 9;
/** Where the low view's sun and horizon are on the stage (for a shot's air). */
export const HORIZON = lensOf(LOW).horizon;
export const SUN: [number, number] = [lensOf(LOW).sun.x, lensOf(LOW).sun.y];

export interface PlainOpts {
  cam?: Cam;
  /** How gathered the herd still is, by an animal's place in the line (1: all in the mass). */
  gathered?: (lag: number) => number;
  /** Where the leaders have got to along the trail, beyond their usual place. */
  ahead?: number;
  /** How brightly each rider's light burns, 0..1, and whether it is there. */
  lit?: (i: number) => number;
  shown?: (i: number) => number;
  /** Dust, 0..1. */
  dust?: number;
  /** The rider on the rise in front of us, 0..1; `sink` drops the rise out of the picture as the camera lifts. */
  fore?: number;
  sink?: number;
  /** How brightly the leaders are lit. */
  leaders?: number;
  /** The light of the rider in front of us, 0..1. */
  foreLit?: number;
  /** Anything else about the herd (how its horns catch the sun). */
  view?: Partial<HerdView>;
}

/** The plain in low sun: the herd, the riders at its edges, dust hanging. Returns the view, for a shot that adds to it. */
export function plain(c: Ctx, f: Frame, o: PlainOpts = {}): { L: View; view: HerdView; crew: Placed[] } {
  const L = lensOf(o.cam ?? LOW);
  const life = f.life;
  const view: HerdView = { ...mainView(life), head: MAIN_HEAD + (o.ahead ?? 0), lens: L, leaders: o.leaders ?? 0, mass: { x: MASS_AT[0], y: MASS_AT[1], k: o.gathered ?? (() => 1) }, ...o.view };
  const amount = o.dust ?? 0.6;
  // how far the camera has come up to the view from straight above (which every later chapter uses)
  const up = clamp((L.down - 0.8) / 0.2);
  // how much of a horizon there still is
  const sky = clamp((L.horizon + 420) / 300);
  skyAndLand(c, L, life, sky);
  tufts(c, L, 0.9 * (1 - up));
  if (up > 0) {
    c.save();
    c.globalAlpha *= up;
    ground(c, life, 10);
    c.restore();
  }
  // the light on the ground where the herd is, and the dust behind it, lit through
  const mid = L.at(MASS_AT[0] + 60, MASS_AT[1]);
  const flat = lerp(0.42, 1, L.down);
  haze(c, lerp(mid.x, POOL.x, up), lerp(mid.y + 10 * L.tall, POOL.y, up), lerp(700 * mid.s, POOL.rx, up), lerp(360 * mid.s * flat, POOL.ry, up), POOL.color, lerp(0.3, POOL.a, up));
  haze(c, mid.x + 120 * mid.s, mid.y - 30 * L.tall, 380 * mid.s, 150 * mid.s * flat, C.amber, 0.16 * (1 - up));
  dustOver(c, L, life, MASS_AT[0] - 520, MASS_AT[0] + 760, MASS_AT[1] - 150, 70, amount * lerp(1.3, 0.5, L.down) * (1 - up));
  drawHerd(c, view);
  const crew = drawCrew(c, view, { lit: (_, i) => o.lit?.(i) ?? 0.5, alpha: (_, i) => (o.shown?.(i) ?? 1) * (i === FORE ? 1 - (o.fore ?? 0) : 1) });
  dustOver(c, L, life + 40, MASS_AT[0] - 560, MASS_AT[0] + 700, MASS_AT[1] + 40, 110, amount * lerp(1, 0.45, L.down) * (1 - up));
  if (up > 0) tailDust(c, view, 0.25 * up);
  foreground(c, f, o.fore ?? 0, o.sink ?? 0, o.foreLit ?? 0.5);
  return { L, view, crew };
}

/** The warm light on the ground under the herd, seen from above. */
const POOL = { x: 800, y: 330, rx: 880, ry: 300, color: '#9A4E24', a: 0.24 };
/** Dust at the back of the herd, from above. */
function tailDust(c: Ctx, view: HerdView, d: number) {
  const tail = view.trail.at(view.head - (view.length ?? 1000) * 1.0);
  dust(c, tail.x - 20, tail.y, 190, 90, 0.3 * d);
  dust(c, tail.x + 60, tail.y, 260, 70, 0.16 * d);
}

/** The rise we stand on, and the rider on it: dark against the dust, the sun on his edges. */
function foreground(c: Ctx, f: Frame, a: number, sink: number, lit: number) {
  if (a <= 0.003 || sink >= 1) return;
  c.save();
  c.globalAlpha *= a;
  c.translate(-60 * sink, 520 * sink * sink + 60 * sink);
  // the rise: one long dark slope in the corner, its crest catching a little light
  const hill = c.createLinearGradient(0, 560, 0, 700);
  hill.addColorStop(0, '#150A12');
  hill.addColorStop(0.5, '#0C0510');
  hill.addColorStop(1, '#090410');
  const crest = () => {
    c.beginPath();
    c.moveTo(-20, 592);
    c.bezierCurveTo(120, 572, 330, 568, 480, 604);
    c.bezierCurveTo(610, 636, 760, 668, 900, 700);
  };
  crest();
  c.lineTo(-20, 700);
  c.closePath();
  c.fillStyle = hill;
  c.fill();
  const edge = c.createLinearGradient(0, 0, 700, 0);
  edge.addColorStop(0, rgba(C.amber, 0));
  edge.addColorStop(0.42, rgba(C.sun, 0.5));
  edge.addColorStop(1, rgba(C.amber, 0));
  c.strokeStyle = edge;
  c.lineWidth = 1.4;
  crest();
  c.stroke();
  // dust behind him, so that the horse's legs stand clear
  haze(c, 190, 548, 250, 56, C.amber, 0.16);
  const fig = mountedPose({ head: -0.45 + 0.12 * Math.sin(f.life * 0.5), tail: Math.sin(f.life * 0.8) * 0.8 });
  drawFigure(c, fig, 176, 579, 2.05, { fill: '#0E0610', rim: C.sun, rimA: 0.9 });
  // his light, like the others': the twelfth
  spark(c, 179, 579 - 95.5 * 2.05, 0.08 + 0.1 * lit, { skirt: C.amber, body: C.rider, hot: C.hot }, 0.3 + 0.7 * lit);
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
  haze(c, POOL.x, POOL.y, POOL.rx, POOL.ry, POOL.color, POOL.a);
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
  if (d > 0) tailDust(c, view, d);
  c.restore();
  return { view, crew };
}

/** A zoomed point as it lands on the stage. */
export const zoomed = (x: number, y: number, z?: { s: number; x: number; y: number }): [number, number] => (z ? [z.x + (x - z.x) * z.s, z.y + (y - z.y) * z.s] : [x, y]);

export const fade = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export { lerp };
