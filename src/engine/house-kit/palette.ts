/**
 * A topic's palette. Every block in the house kit takes one, so a topic changes the colour
 * of a block and never its shape, its light or its motion (docs/art-direction.md, "one
 * language, a palette per topic").
 *
 * Lifted from the pilot's palette (topics/ai-chip/look.ts, `CHIP`) with its fields named for
 * what they do instead of for their colour.
 */
import { AIR, type AirPreset } from '../atmosphere';

export interface Palette {
  /** The dark of the canvas, top and bottom. */
  bg0: string;
  bg1: string;
  /** Solid things, from their dark body to their lit edge. */
  body: string;
  mid: string;
  hi: string;
  /** Lines of structure: guides, a chain, the quiet side of a hairline. */
  line: string;
  /** The coloured light: skirts, haze, the air round anything lit (the pilot's violet). */
  halo: string;
  /** The palette's second colour, for a light that is not the subject's (the pilot's blue). */
  second: string;
  /** The body of the light: hairlines of light, labels, anything pale. */
  pale: string;
  /** The white-hot heart of a light. */
  hot: string;
  /** Words in the picture, and quieter words. */
  ink: string;
  dim: string;
  /** What the topic's air is made of (src/engine/atmosphere.ts). */
  air: AirPreset;
}

/**
 * The pilot's palette: deep blue and violet, light in a dark vacuum. The one palette that has
 * been on screen in the kit's sources (topics/ai-chip Chapter 1, topics/chip-v3).
 */
export const CHIP_PALETTE: Palette = {
  bg0: '#04051A',
  bg1: '#0A0B2C',
  body: '#1B1A4E',
  mid: '#2B2A7A',
  hi: '#4D48B8',
  line: '#7F7AE6',
  halo: '#9E7BFF',
  second: '#5B7BFF',
  pale: '#B9CCFF',
  hot: '#F1F0FF',
  ink: '#F4F0FF',
  dim: '#8F8BD0',
  air: AIR.chip,
};
