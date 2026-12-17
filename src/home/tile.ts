/**
 * What a card on the Question Wall is made of, and a scene on a canvas of its own.
 * A topic brings its card in topics/<slug>/tile.ts and names it in its index.ts; where it hangs is in cards.ts.
 */
import type { Ctx } from '../engine/draw';

/** How a scene sits in a card: its scale, which point across the card its x = 800 stands at, and how far down its horizon is. */
export interface Framing {
  /** The question, broken into the lines it stands in. */
  lines: string;
  s: number;
  at?: number;
  hy: number;
  /** How much further right the dark face reaches under the words. */
  dark?: number;
}

export interface Tile {
  /** The card's dark, the colour of the question's last words, and the colour its light leans to on the wall. */
  face: string;
  lit: string;
  ring: string;
  /** Framed for a small card (208 units high), for the featured card (934×472), or both. */
  small?: Framing;
  big?: Framing;
  scene: (easel: Easel) => Paint;
  /**
   * If the scene is the film's own first shot, the card grows straight into it: the moment of that shot to show
   * until its clock gets there (leaving out a fade up from the dark), and the shot's `life` at the card's time `t`.
   * Without this the card dissolves into the first shot.
   */
  first?: { from: number; life(t: number): number };
}

/** The part of the 1600×900 scene that is painted. */
export interface View { x: number; y: number; w: number; h: number }
/** All that a small card, or its light, ever shows. */
const PART: View = { x: 200, y: 70, w: 1200, h: 620 };
const WHOLE: View = { x: 0, y: 0, w: 1600, h: 900 };

export interface Easel {
  /** Pixels per unit, and the part that is painted. */
  k: number;
  view: View;
  /** What never moves is painted once into a layer, and put into every frame. */
  layer(draw: (g: Ctx) => void): HTMLCanvasElement;
  put(c: Ctx, layer: HTMLCanvasElement): void;
}
/**
 * Paints a moment: the card's own clock `t` in seconds; how awake it is, `v` (0 in its gentle loop, 1 under the
 * pointer); and how far it has grown into the film, `g` (0 on the wall). Returns how much more (or less) light than
 * usual the scene gives at that moment, for the wall.
 */
export type Paint = (c: Ctx, t: number, v: number, g: number) => number;

export interface Living {
  cv: HTMLCanvasElement;
  c: Ctx;
  view: View;
  paint(t: number, v: number, g?: number): number;
}

/** A scene at `k` pixels a unit. `whole`: all of it, as the film shows it, not only what a small card needs. */
export function living(tile: Tile, k: number, whole = !tile.small): Living {
  const view = whole ? WHOLE : PART;
  const cv = document.createElement('canvas');
  cv.width = Math.round(view.w * k);
  cv.height = Math.round(view.h * k);
  const at = (c: Ctx) => c.setTransform(cv.width / view.w, 0, 0, cv.height / view.h, (-view.x * cv.width) / view.w, (-view.y * cv.height) / view.h);
  const c = cv.getContext('2d')!;
  const paint = tile.scene({
    k: cv.width / view.w,
    view,
    layer(draw) {
      const l = document.createElement('canvas');
      [l.width, l.height] = [cv.width, cv.height];
      const g = l.getContext('2d')!;
      at(g);
      draw(g);
      return l;
    },
    put: (to, l) => to.drawImage(l, view.x, view.y, view.w, view.h),
  });
  return {
    cv,
    c,
    view,
    paint(t, v, g = 0) {
      at(c);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      return paint(c, t, v, g);
    },
  };
}
