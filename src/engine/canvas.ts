/**
 * The canvas a scene paints on.
 *
 * A canvas scene is a painter: a function that draws one whole frame from nothing, given the
 * moment. The engine decides when to call it (every time the shot's timeline moves, and
 * whenever the scene says something else changed), how many pixels it gets, and what happens
 * on a slow machine. The painter only draws.
 *
 * That keeps the engine's rules intact on canvas:
 *  - a shot is rebuilt from nothing (a new canvas per mount, released when the shot leaves);
 *  - what it shows depends only on the moment, so any shot can be frozen and photographed;
 *  - the timeline is still a GSAP timeline, and still seekable. Painters read the time from
 *    it, or read plain objects that the timeline tweens.
 */
import { BUDGET } from './budget';
import { STAGE_H, STAGE_W } from './types';

export type Ctx2D = CanvasRenderingContext2D;

/** Everything a painter may depend on. Same frame in, same picture out. */
export interface Frame {
  /** Seconds on the shot's timeline. */
  t: number;
  /** The shot's length in seconds. */
  duration: number;
  /**
   * Seconds this shot has been on screen, for ambient motion that outlives the timeline
   * (a shimmer, a drift). It keeps running after the timeline ends. It is held at 0 under
   * reduced motion, and equals `t` when the shot is frozen for a photograph, so a frozen
   * frame is always the same frame.
   */
  life: number;
  /**
   * Seconds on the film's clock. Like `life`, but it does not start again when this shot is
   * entered by playing on from the one before: it carries on, so anything that drifts or
   * breathes (the air, the camera) is unbroken across a cut. Equal to `t` when the shot is
   * frozen, and held still under reduced motion.
   */
  film: number;
  /** Backing-store pixels per stage unit: use it for hairlines and cached sprites. */
  k: number;
  /**
   * CSS pixels per stage unit: how large the stage is on screen (1 on a 1600-wide window,
   * about 0.24 on a phone held upright). Painted text must stay readable at any size: see
   * `legible` in draw.ts.
   */
  scale: number;
  /** True when the viewer asked for reduced motion (the engine already shows stills). */
  reduced: boolean;
  /**
   * True while the film is running: the shot is playing in real time, not frozen for a
   * photograph and not shown as stills. Only then does one frame follow from the last, so
   * only then may a painter ease towards a value over several frames (see `airAt`).
   */
  live: boolean;
}

/** Draws one frame, in stage coordinates (1600×900), on a cleared canvas. */
export type Painter = (c: Ctx2D, frame: Frame) => void;

export interface PaintStats {
  /** Milliseconds each recent frame took to paint (newest last). */
  samples: number[];
  /** Backing-store size in pixels. */
  width: number;
  height: number;
  /** 1 at full resolution; lower if the governor stepped this shot down. */
  quality: number;
}

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export class CanvasSurface {
  /**
   * Test hook: extra milliseconds burnt in every paint. The performance check uses it to
   * prove that it fails a shot that paints too slowly. Always 0 otherwise.
   */
  static handicapMs = 0;

  readonly el: HTMLCanvasElement;
  private c: Ctx2D;
  private painters: Painter[] = [];
  private quality = 1;
  private samples: number[] = [];
  private recent: number[] = [];
  /** Set when anything other than time changed (size, fonts, a touch moment). */
  dirty = true;

  constructor(parent: HTMLElement, description: string) {
    this.el = document.createElement('canvas');
    this.el.className = 'scene-canvas';
    // The picture is described by the script's Screen line; the words are real text beside it.
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', description);
    parent.prepend(this.el);
    // Opaque pictures composite faster; scenes paint their own background.
    this.c = this.el.getContext('2d', { alpha: true })!;
  }

  add(painter: Painter) {
    this.painters.push(painter);
    this.dirty = true;
  }

  /**
   * Match the backing store to how large the stage is on screen. `scale` is CSS pixels per
   * stage unit. Returns true if the size changed (the picture must then be painted again).
   */
  fit(scale: number): boolean {
    const ratio = Math.min(window.devicePixelRatio || 1, BUDGET.maxPixelRatio);
    const cap = coarse() ? BUDGET.maxBackingWidthPhone : BUDGET.maxBackingWidth;
    const w = Math.max(64, Math.min(cap, Math.round(STAGE_W * scale * ratio * this.quality)));
    const h = Math.round((w * STAGE_H) / STAGE_W);
    if (this.el.width === w && this.el.height === h) return false;
    this.el.width = w;
    this.el.height = h;
    this.dirty = true;
    return true;
  }

  /** Paint one frame. `governed` lets a slow machine trade sharpness for smoothness. */
  paint(frame: Omit<Frame, 'k'>, governed: boolean) {
    const { c, el } = this;
    const k = el.width / STAGE_W;
    const started = performance.now();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, el.width, el.height);
    const full: Frame = { ...frame, k };
    for (const painter of this.painters) {
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      painter(c, full);
      c.restore();
    }
    this.dirty = false;
    if (CanvasSurface.handicapMs > 0) while (performance.now() - started < CanvasSurface.handicapMs);
    const ms = performance.now() - started;
    this.samples.push(ms);
    if (this.samples.length > 600) this.samples.shift();
    if (!governed) return;
    this.recent.push(ms);
    if (this.recent.length < BUDGET.governorFrames) return;
    const mean = this.recent.reduce((a, b) => a + b, 0) / this.recent.length;
    this.recent = [];
    if (mean > BUDGET.governorMs && this.quality > BUDGET.governorFloor) {
      // Too slow here: paint fewer pixels from now on. The next fit() applies it.
      this.quality = Math.max(BUDGET.governorFloor, this.quality * BUDGET.governorStep);
      this.dirty = true;
    }
  }

  stats(reset = false): PaintStats {
    const out = { samples: [...this.samples], width: this.el.width, height: this.el.height, quality: this.quality };
    if (reset) this.samples = [];
    return out;
  }

  destroy() {
    // Shrinking the canvas hands its memory back at once (phones cap total canvas memory).
    this.el.width = 0;
    this.el.height = 0;
    this.el.remove();
    this.painters = [];
  }
}
