/**
 * volcanoes: the topic's look in the house style (docs/art-direction.md; decided by Jordan,
 * 2026-12-19). Deep night blue for the world; warm orange-gold light for heat and magma.
 * Light means heat: the hotter something is, the more it glows. Cold things (rock, snow,
 * water, ash) are the night's own blues and never glow warm.
 *
 * Everything is painted with the house kit (src/engine/house-kit); this file is only the
 * palette, the air and the scale from cold to hot.
 */
import './look.css';
import type { AirPreset } from '../../src/engine/atmosphere';
import { hexMix } from '../../src/engine/draw';
import { stageFor, type Palette } from '../../src/engine/house-kit';

/** The air of a clear night: a few far, cold lights and specks like stars. Nothing warm: warmth belongs to the subject. */
const NIGHT: AirPreset = {
  palette: { bg0: '#03060F', bg1: '#07102A', tint: '#12256A', orbs: ['#3E5FC4', '#2E4AA8'], line: '#7C97D8', dust: '#C9D8FF' },
  haze: 0.55,
  lamp: 0,
  bokeh: 4,
  near: 1,
  flare: false,
  rings: false,
  ledger: 0,
  dust: 44,
  motes: 0,
};

/** The volcano palette. */
export const V: Palette = {
  bg0: '#03060F',
  bg1: '#07102A',
  // rock: the night's blue, from its dark body to its lit edge
  body: '#0E1A3C',
  mid: '#1A2B5E',
  hi: '#34508F',
  line: '#7C97D8',
  // heat: the orange of its glow, the gold of its body, its white heart
  halo: '#FF8A2A',
  pale: '#FFC878',
  hot: '#FFF3DC',
  // water
  second: '#4FB4FF',
  ink: '#F6F1E8',
  dim: '#8E9BC4',
  air: NIGHT,
};

/** Cold light: snow, steam, a watcher's lamp. Pale and blue-white, never warm. */
export const COLD = { snow: '#DCE8FF', pale: '#A9C4FF', water: '#4FB4FF', deep: '#2C6FD8' };

/** From cold rock to white heat, 0..1. Snapped to a few steps so it can key cached lights. */
const SCALE: [number, string][] = [
  [0, '#1A2B5E'],
  [0.22, '#6A1C14'],
  [0.45, '#D8471A'],
  [0.68, '#FF8A2A'],
  [0.86, '#FFC878'],
  [1, '#FFF3DC'],
];
export function heat(v: number): string {
  const x = Math.max(0, Math.min(1, Math.round(v * 24) / 24));
  for (let i = 1; i < SCALE.length; i++) {
    if (x <= SCALE[i][0]) return hexMix(SCALE[i - 1][1], SCALE[i][1], (x - SCALE[i - 1][0]) / (SCALE[i][0] - SCALE[i - 1][0]));
  }
  return SCALE[SCALE.length - 1][1];
}

/** The one stage of the film: one air, so a cut never moves a star. */
export const stage = stageFor(V, { seed: 23, light: [800, 360], reach: 880, clear: [[800, 360, 300]] });
