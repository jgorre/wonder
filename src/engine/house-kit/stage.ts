/**
 * The frame every house shot is painted in: the topic's air behind, the subject through the
 * breathing camera, the air over it, the grain.
 *
 * Source: every shot of the pilot's Chapter 1 paints exactly this by hand
 * (topics/ai-chip/scenes/ch1/s11.ts to s17.ts, with `chapterAir` and `airAt` from
 * topics/ai-chip/look.ts); the produced film folded it into one call
 * (topics/chip-v3/scenes/kit.ts, `stage`). This is that call, with the palette passed in.
 */
import { atmosphere, LOW, type AirMoment, type Ring } from '../atmosphere';
import type { Frame } from '../canvas';
import type { Ctx } from '../draw';
import { camera } from '../house';
import type { Palette } from './palette';

export { LOW };

/** Where a shot's subject sits: the middle of the picture above the words. */
export const CX = 800;
export const CY = 320;

export interface StageSetup {
  /** Where the orbs and dust fall. One seed for a whole film, so a cut never moves an orb. */
  seed?: number;
  /** Where the light is, how far it reaches, and the circle the far orbs keep out of. */
  light?: [x: number, y: number];
  reach?: number;
  clear?: [x: number, y: number, r: number][];
}

export interface StageNow {
  /** The atmosphere's dial, 0..1: LOW unless the shot is a spectacle. */
  intensity?: number;
  /** How brightly the subject lights the air, 0..1. */
  glow?: number;
  /** Faint guide rings (drawn only by a palette whose air has them). */
  rings?: Ring[];
  /** How strongly bright things bleed into the air. */
  bloom?: number;
}

export type Stage = (c: Ctx, f: Frame, now: StageNow, draw: () => void) => void;

/** How fast the air may change while the film runs: this much of its whole range a second. */
const AIR_RATE = 0.4;

/**
 * A topic's stage. Make one for the film and paint every shot through it: the air then drifts
 * on the film's clock and is unbroken across a cut, and how much of it there is only ever
 * moves slowly towards what a shot asks for, so nothing in it pops. A frozen frame is exactly
 * what the shot asks for.
 */
export function stageFor(p: Palette, setup: StageSetup = {}): Stage {
  const light = setup.light ?? [CX, CY];
  let last = { film: -1, intensity: 0, glow: 0 };
  const airAt = (f: Frame, intensity: number, glow: number): AirMoment => {
    const dt = f.film - last.film;
    if (f.live && dt >= 0 && dt < 0.25) {
      const step = dt * AIR_RATE;
      intensity = last.intensity + Math.max(-step, Math.min(step, intensity - last.intensity));
      glow = last.glow + Math.max(-step, Math.min(step, glow - last.glow));
    }
    last = { film: f.film, intensity, glow };
    return { k: f.k, life: f.film, intensity, glow };
  };
  return (c, f, now, draw) => {
    const air = atmosphere(p.air, {
      seed: setup.seed ?? 11,
      light,
      reach: setup.reach ?? 820,
      rings: now.rings ?? [],
      clear: setup.clear ?? [[light[0], light[1], 250]],
      bloom: now.bloom ?? 0.4,
    });
    const at = airAt(f, now.intensity ?? LOW, now.glow ?? 0.8);
    camera(c, f.film, () => {
      air.behind(c, at);
      draw();
      air.over(c, at);
    });
    air.grain(c, at);
  };
}
