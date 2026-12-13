/**
 * ai-chip: the topic's look in the house style (docs/art-direction.md, v1). The chip palette
 * (deep blue and violet), the air every finished shot sits in, and the point of light.
 *
 * Symbols that appear in more than one shot live with the chapter that introduces them.
 */
import './look.css';
import { AIR, atmosphere, type AirMoment, type Atmosphere, type Ring } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { spark as houseSpark } from '../../src/engine/house';
import type { Ctx } from '../../src/engine/draw';

/** The chip topic: deep blue and violet. */
export const CHIP = {
  bg0: '#04051A',
  bg1: '#0A0B2C',
  tint: '#1A1658',
  body: '#1B1A4E',
  mid: '#2B2A7A',
  hi: '#4D48B8',
  line: '#7F7AE6',
  violet: '#9E7BFF',
  blue: '#5B7BFF',
  pale: '#B9CCFF',
  hot: '#F1F0FF',
  ink: '#F4F0FF',
  dim: '#8F8BD0',
};

/** Where a chapter's subject sits: the middle of the picture above the words. */
export const CX = 800;
export const CY = 320;

/**
 * The air of a run of shots that cut into each other. Its seed and its light never change,
 * so the orbs and dust are in the same places on both sides of every cut; a shot varies only
 * how much there is (`intensity`), how bright its light is (`glow`) and its guide rings.
 */
export function chapterAir(seed: number, rings: Ring[] = [], bloom = 0.4): Atmosphere {
  return atmosphere(AIR.chip, { seed, light: [CX, CY], reach: 820, rings, clear: [[CX, CY, 250]], bloom });
}

/** How fast the air may change while the film runs: this much of its whole range a second. */
const AIR_RATE = 0.4;
let last = { film: -1, intensity: 0, glow: 0 };
/**
 * The moment the air is painted at: it drifts on the film's clock, so it is unbroken across a cut.
 *
 * The orbs must never pop. While the film is running, how much air there is and how brightly
 * it is lit only ever move slowly towards what a shot asks for, even if the shot asks for a
 * jump, and even across a cut to a shot that asks for something else. A frozen frame (or a
 * still) is exactly what the shot asks for, so a photograph is always the same photograph.
 */
export function airAt(f: Frame, intensity: number, glow: number): AirMoment {
  const dt = f.film - last.film;
  if (f.live && dt >= 0 && dt < 0.25) {
    const step = dt * AIR_RATE;
    intensity = last.intensity + Math.max(-step, Math.min(step, intensity - last.intensity));
    glow = last.glow + Math.max(-step, Math.min(step, glow - last.glow));
  }
  last = { film: f.film, intensity, glow };
  return { k: f.k, life: f.film, intensity, glow };
}

const SPARK = { skirt: CHIP.violet, body: CHIP.pale, hot: CHIP.hot };
/** The point of light the chapter follows: the question, on its way. */
export const spark = (c: Ctx, x: number, y: number, s = 1, a = 1) => houseSpark(c, x, y, s, SPARK, a);
