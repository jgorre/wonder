/**
 * The performance budget. Bible, production rules: the product is laptop first, and a shot
 * that stutters is a broken shot. The rule is simple: **every shot holds 60 frames a second
 * on a laptop.** These numbers are what that means, in one place, so the engine and the check
 * (`npm run check:perf`) cannot drift apart.
 *
 * No DOM here: the check loads this file in Node.
 */
export const BUDGET = {
  /** Frames a second every shot must hold. One frame is 16.7 ms. */
  fps: 60,

  /**
   * A canvas scene's own drawing, per frame, in milliseconds, measured on the reference
   * laptop at full size (1600×900 stage, two device pixels per stage pixel).
   *
   * A frame has 16.7 ms. The browser needs part of it to put the picture on screen and run
   * everything else, and the viewer's laptop may be half as fast as ours. So a scene gets
   * well under half a frame in the typical case, and may never take a whole frame.
   */
  paintMs: 6, // 95 frames in 100 must paint within this
  paintWorstMs: 14, // no single frame may take longer than this

  /** A frame that arrives later than this was visibly dropped (60 fps is 16.7 ms a frame). */
  droppedFrameMs: 25,
  /** The share of a shot's frames that may be dropped: one in fifty. */
  maxDroppedShare: 0.02,

  /**
   * How many pixels a canvas scene may fill. Painting cost follows pixel count, so the
   * backing store is capped whatever the screen: at most two device pixels per CSS pixel,
   * and at most this many pixels across. Phones (coarse pointers) get a lower cap; their
   * screens are small enough that it still looks sharp.
   */
  maxPixelRatio: 2,
  maxBackingWidth: 2560,
  maxBackingWidthPhone: 1600,

  /**
   * The safety net for machines slower than the reference laptop. If a scene's drawing
   * averages more than `governorMs` over `governorFrames` frames, the engine paints that
   * shot at a lower resolution (each step is `governorStep` of the last, never below
   * `governorFloor` of full size). The picture gets softer; it does not stutter.
   *
   * This is not part of the budget: on the reference laptop the governor must never act,
   * and the check fails any shot where it does.
   */
  governorMs: 11,
  governorFrames: 24,
  governorStep: 0.75,
  governorFloor: 0.5,
} as const;
