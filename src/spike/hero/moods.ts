/**
 * The four lighting moods of the hero frame. A mood is a key light, an ambient, an
 * atmosphere and a set of switches (which lamps burn, how busy the room is). The scene's
 * geometry never changes; everything that looks different between moods comes from here
 * and from the passes each mood turns on (sun shafts, lamp pools, spill, bokeh).
 */
import { ease, seg } from '../canvas';
import { norm, type RGB, type V3 } from './iso';

export type MoodId = 'night' | 'golden' | 'dusk' | 'day';

export interface Mood {
  id: MoodId;
  name: string;
  /** One line for the comparison page. */
  blurb: string;
  /** Unit vector from the ground towards the key light (sun or moon). */
  key: V3;
  /** Key colour times its strength. */
  keyCol: RGB;
  /** Ambient outdoors: from above, and bounced from below. */
  sky: RGB;
  bounce: RGB;
  /** Ambient indoors: what sky gets in, plus the fill from the room's own lamps. */
  inSky: RGB;
  inBounce: RGB;
  /** How dark cast shadows are (1 = fully unlit) and how soft (stage units per shadow pixel). */
  shadow: number;
  soft: number;
  /** Atmosphere: what distance fades to, and what the far edge of the frame becomes. */
  haze: RGB;
  hazeTop: RGB;
  fog: number;
  /** The top of the sky, where the cinematic lens can see it. */
  zenith: RGB;
  /** A glow in the haze where the sun or moon is (stage coordinates), if any. */
  glow: { x: number; y: number; r: number; col: RGB; a: number } | null;
  /** Level of interior lamp `i` at time t (0..1), and the colour of their light. */
  lamp: (i: number, t: number) => number;
  lampCol: RGB;
  /** Level of street lamp `i` at time t. */
  street: (i: number, t: number) => number;
  /** Share of the neighbours' windows that are lit, and how bright. */
  windows: number;
  windowLight: number;
  /** What the bank's own windows show (top, bottom) and how much they blaze. */
  out: [RGB, RGB];
  outGlow: number;
  /** Strength of visible light shafts through the windows. */
  shafts: number;
  /** Warm light spilling out of the room onto the street. */
  spill: number;
  /** How strongly the strongroom's own cold lamp reads against the room. */
  vault: number;
  /** Post: bloom, grade, vignette, grain. */
  bloom: number;
  bloomMode: GlobalCompositeOperation;
  gradeTop: RGB;
  gradeBottom: RGB;
  grade: number;
  vignette: number;
  grain: number;
  /** How many of the room's customers are present (0..1). */
  crowd: number;
}

const flickerOn = (t: number, at: number) => {
  // a lamp coming on: a stutter, then steady
  const u = t - at;
  if (u <= 0) return 0;
  if (u < 0.12) return 0.5;
  if (u < 0.22) return 0.12;
  return 0.2 + 0.8 * seg(u, 0.22, 0.7, ease.out);
};

export const MOODS: Record<MoodId, Mood> = {
  night: {
    id: 'night',
    name: 'Night',
    blurb: 'Dark street, warm lit interior: the bank glows like a lantern.',
    key: norm([0.5, -0.5, 0.72]),
    keyCol: [0.1, 0.15, 0.3],
    sky: [0.075, 0.095, 0.21],
    bounce: [0.05, 0.05, 0.13],
    inSky: [0.43, 0.3, 0.18],
    inBounce: [0.36, 0.22, 0.14],
    shadow: 0.85,
    soft: 4,
    haze: [0.07, 0.08, 0.21],
    hazeTop: [0.05, 0.05, 0.15],
    fog: 0.78,
    zenith: [0.02, 0.03, 0.1],
    glow: { x: 1240, y: 30, r: 620, col: [0.3, 0.42, 0.85], a: 0.3 },
    lamp: () => 1,
    lampCol: [1, 0.72, 0.38],
    street: () => 1,
    windows: 0.4,
    windowLight: 1,
    out: [[0.1, 0.14, 0.34], [0.16, 0.2, 0.42]],
    outGlow: 0,
    shafts: 0,
    spill: 1,
    vault: 1,
    bloom: 0.55,
    bloomMode: 'lighter',
    gradeTop: [0.2, 0.26, 0.6],
    gradeBottom: [0.55, 0.3, 0.2],
    grade: 0.22,
    vignette: 0.62,
    grain: 0.075,
    crowd: 0.55,
  },
  golden: {
    id: 'golden',
    name: 'Golden hour',
    blurb: 'Low warm sun through the tall windows, long shadows across the floor.',
    key: norm([-0.86, 0.2, 0.4]),
    keyCol: [1.42, 0.9, 0.46],
    sky: [0.22, 0.31, 0.55],
    bounce: [0.36, 0.25, 0.3],
    inSky: [0.26, 0.3, 0.49],
    inBounce: [0.4, 0.27, 0.29],
    shadow: 0.92,
    soft: 3,
    haze: [1, 0.7, 0.5],
    hazeTop: [1, 0.8, 0.56],
    fog: 0.85,
    zenith: [0.36, 0.47, 0.78],
    glow: { x: 150, y: 60, r: 900, col: [1, 0.72, 0.36], a: 0.75 },
    lamp: () => 0.22,
    lampCol: [1, 0.74, 0.4],
    street: () => 0,
    windows: 0.08,
    windowLight: 0.7,
    out: [[1, 0.93, 0.74], [1, 0.74, 0.44]],
    outGlow: 1,
    shafts: 1,
    spill: 0,
    vault: 0.55,
    bloom: 0.42,
    bloomMode: 'screen',
    gradeTop: [1, 0.6, 0.28],
    gradeBottom: [0.3, 0.2, 0.55],
    grade: 0.24,
    vignette: 0.55,
    grain: 0.07,
    crowd: 0.8,
  },
  dusk: {
    id: 'dusk',
    name: 'Blue hour',
    blurb: 'Cool sky after sunset; the first lamps come on inside, one by one.',
    key: norm([-0.8, 0.3, 0.42]),
    keyCol: [0.3, 0.16, 0.2],
    sky: [0.2, 0.31, 0.6],
    bounce: [0.13, 0.17, 0.36],
    inSky: [0.3, 0.32, 0.5],
    inBounce: [0.26, 0.22, 0.3],
    shadow: 0.5,
    soft: 6,
    haze: [0.24, 0.33, 0.66],
    hazeTop: [0.78, 0.5, 0.6],
    fog: 0.8,
    zenith: [0.06, 0.1, 0.34],
    glow: { x: 120, y: 20, r: 760, col: [1, 0.5, 0.5], a: 0.5 },
    lamp: (i, t) => flickerOn(t, 1 + ((i * 7) % 11) * 0.52),
    lampCol: [1, 0.7, 0.36],
    street: (i, t) => flickerOn(t, 5.2 + (i % 5) * 0.28),
    windows: 0.22,
    windowLight: 0.9,
    out: [[0.42, 0.52, 0.95], [0.72, 0.56, 0.78]],
    outGlow: 0.35,
    shafts: 0,
    spill: 0.55,
    vault: 0.85,
    bloom: 0.5,
    bloomMode: 'lighter',
    gradeTop: [0.2, 0.36, 0.9],
    gradeBottom: [0.35, 0.26, 0.5],
    grade: 0.2,
    vignette: 0.55,
    grain: 0.07,
    crowd: 0.7,
  },
  day: {
    id: 'day',
    name: 'Soft day',
    blurb: 'Morning light from high on the right: bright, with soft shade and clear colour.',
    key: norm([0.42, -0.52, 0.66]),
    keyCol: [0.98, 0.82, 0.56],
    sky: [0.33, 0.43, 0.66],
    bounce: [0.42, 0.37, 0.4],
    inSky: [0.33, 0.42, 0.62],
    inBounce: [0.42, 0.36, 0.38],
    shadow: 0.92,
    soft: 5,
    haze: [0.8, 0.87, 0.95],
    hazeTop: [0.9, 0.93, 0.97],
    fog: 0.8,
    zenith: [0.36, 0.58, 0.9],
    glow: { x: 1450, y: 20, r: 800, col: [1, 0.95, 0.8], a: 0.5 },
    lamp: () => 0.12,
    lampCol: [1, 0.78, 0.46],
    street: () => 0,
    windows: 0,
    windowLight: 0,
    out: [[0.72, 0.84, 0.98], [0.93, 0.95, 0.98]],
    outGlow: 0.25,
    shafts: 0.35,
    spill: 0,
    vault: 0.3,
    bloom: 0.34,
    bloomMode: 'screen',
    gradeTop: [0.45, 0.7, 1],
    gradeBottom: [1, 0.7, 0.45],
    grade: 0.16,
    vignette: 0.42,
    grain: 0.06,
    crowd: 1,
  },
};
