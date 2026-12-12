/**
 * Reduced motion and flash safety. Bible, production rules: "No harmful flashing. Rapid
 * flashes must stay below accessibility flash thresholds, and the experience respects the
 * system's reduced-motion setting."
 */

let override: boolean | null = null;

/** Force reduced motion on or off (the `?rm=1` address option and the test scripts). */
export function setReducedMotion(value: boolean | null) {
  override = value;
}

/** True when the viewer's system (or the override) asks for reduced motion. */
export function prefersReducedMotion(): boolean {
  if (override !== null) return override;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The flash limit (WCAG 2.3.1, "three flashes or below threshold"): no more than three
 * flashes in any one second, where a flash is a pair of opposing changes in relative
 * luminance of 10% or more. We do not rely on the standard's small-area exemption, because
 * the stage can fill a large screen.
 *
 * `SAFE_FLASH_GAP` is the closest two full flashes may be: 0.42 s means at most three can
 * start inside any one-second window. `npm run check:flash` measures the rendered frames
 * and fails if any shot breaks the limit, so this is checked, not just promised.
 */
export const SAFE_FLASH_GAP = 0.42;

/**
 * Times for a train of flashes that speeds up (each gap is `ratio` times the one before)
 * but never gets faster than the flash limit. To show "faster than that", raise the glow's
 * floor so the swing shrinks to nothing, or move things faster. Never flash faster.
 */
export function safeFlashTimes(start: number, firstGap: number, ratio: number, count: number): number[] {
  const out: number[] = [];
  let t = start;
  let gap = firstGap;
  for (let i = 0; i < count; i++) {
    out.push(t);
    t += Math.max(SAFE_FLASH_GAP, gap);
    gap *= ratio;
  }
  return out;
}
