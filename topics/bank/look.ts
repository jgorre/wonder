/**
 * bank: the topic's look. The chip film (topics/chip-v3) is the visual reference; this is the
 * same light on a dark canvas, in the bank's own colours: deep green and jade. The palette,
 * the air every shot sits in, and the point of light.
 */
import './look.css';
import { atmosphere, type AirMoment, type AirPreset, type Atmosphere, type Ring } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { spark as houseSpark } from '../../src/engine/house';
import type { Ctx } from '../../src/engine/draw';

/** The bank topic: deep green and jade. */
export const G = {
  bg0: '#020D0A',
  bg1: '#051C16',
  tint: '#0B4A36',
  /** What solid things are made of, from their shadowed side to their lit one. */
  deep: '#07261D',
  body: '#0C3A2C',
  mid: '#12573F',
  hi: '#1E8E66',
  line: '#58CFA2',
  /** The two lights: jade (the wide, soft one) and a cooler sea green. */
  jade: '#34E0A1',
  sea: '#2CC9BA',
  pale: '#BDF7DE',
  hot: '#F0FFF8',
  ink: '#F1FFF8',
  dim: '#7FBFA6',
};

/** The one warm light in a cool film: cash, the only money anyone printed; and whatever is going wrong. */
export const WARM = { amber: '#FF9E2C', gold: '#FFCB6B', hot: '#FFF2D8', deep: '#6B3F0C' };

/** Where a shot's subject sits: the middle of the picture above the words. */
export const CX = 800;
export const CY = 320;

/** What the bank's air is made of: the chip film's (light in a dark vacuum), in green. */
const AIR: AirPreset = {
  palette: { bg0: G.bg0, bg1: G.bg1, tint: '#0E5A40', orbs: ['#3FD9A0', '#2CC9BA', '#7BE8B4'], line: '#6FE3B8', dust: '#BDF7DE' },
  haze: 0.7,
  lamp: 0,
  bokeh: 11,
  near: 2,
  flare: true,
  rings: true,
  ledger: 0,
  dust: 34,
  motes: 0,
};

/**
 * The air of the film. Its seed and its light never change, so the orbs and dust are in the
 * same places on both sides of every join; a shot varies only how much there is (`intensity`),
 * how bright its light is (`glow`) and its guide rings.
 */
export function filmAir(seed: number, rings: Ring[] = [], bloom = 0.4): Atmosphere {
  return atmosphere(AIR, { seed, light: [CX, CY], reach: 820, rings, clear: [[CX, CY, 250]], bloom });
}

/** How fast the air may change while the film runs: this much of its whole range a second. */
const AIR_RATE = 0.4;
let last = { film: -1, intensity: 0, glow: 0 };
/**
 * The moment the air is painted at: it drifts on the film's clock, so it is unbroken across a
 * join. While the film runs, how much air there is and how brightly it is lit only ever move
 * slowly towards what a shot asks for; a frozen frame is exactly what the shot asks for.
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

const SPARK = { skirt: G.jade, body: G.pale, hot: G.hot };
const GOLD = { skirt: WARM.amber, body: WARM.gold, hot: WARM.hot };
/** A point of light: money on its way. */
export const spark = (c: Ctx, x: number, y: number, s = 1, a = 1) => houseSpark(c, x, y, s, SPARK, a);
/** The same, in gold: cash. */
export const goldSpark = (c: Ctx, x: number, y: number, s = 1, a = 1) => houseSpark(c, x, y, s, GOLD, a);
