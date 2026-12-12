/**
 * The three spike shots as beat sheets: what happens when. Every direction paints the
 * same beats, so the comparison is about the look and nothing else.
 *
 * Words come from the approved script (topics/ai-chip/content.ts) and are never retyped.
 */
import { SAFE_FLASH_GAP, safeFlashTimes } from '../engine/motion';
import { content } from '../../topics/ai-chip/content';
import { clamp, ease, lerp, prng, seg } from './canvas';
import type { ShotId } from './types';

export interface ShotSpec {
  id: ShotId;
  /** What the shot tests, for the comparison page. */
  tests: string;
  duration: number;
  /** When each sentence of the words appears. */
  cues: number[];
  words: string;
  chapter: string;
  /** The script's Screen line. */
  screen: string;
  /** 5.3: the scrubber's prompt (a short label, allowed by the bible). */
  hint?: string;
}

const find = (id: string) => {
  for (const [i, ch] of content.chapters.entries())
    for (const shot of ch.shots) if (shot.id === id) return { shot, chapter: `Chapter ${i + 1} · ${ch.title}` };
  throw new Error(`No shot ${id}`);
};
const spec = (id: ShotId, tests: string, duration: number, cues: number[], hint?: string): ShotSpec => {
  const { shot, chapter } = find(id);
  return { id, tests, duration, cues, words: shot.words, screen: shot.screen, chapter, hint };
};

export const SHOTS: Record<ShotId, ShotSpec> = {
  '1.3': spec('1.3', 'Scale', 11, [0.3, 4.9]),
  '4.5': spec('4.5', 'Spectacle', 20.5, [0.3, 4.0, 6.9, 12.3]),
  '5.3': spec('5.3', 'Explanation', 17.5, [0.3], 'Drag to build'),
};
export const SHOT_IDS: ShotId[] = ['1.3', '4.5', '5.3'];

// ------------------------------------------------------------------ 1.3: the zoom

/** The levels of the zoom, outermost first (script: building, aisle, rack, a board, one chip). */
export const ZOOM_LEVELS = ['building', 'aisle', 'rack', 'board', 'chip'] as const;

/**
 * Zoom value (0 = building ... 4 = chip) at time t. The camera never stops, but it lingers
 * at each level long enough to read it: a steady drift plus an eased step per level.
 */
export function zoomAt(t: number): number {
  const start = 0.7;
  const per = 2.05;
  let z = 0;
  for (let i = 0; i < 4; i++) z += seg(t, start + i * per, start + (i + 1) * per + 0.25, ease.io);
  return clamp(z, 0, 4);
}
/** 0..1: the chip "lit from within", once the camera has arrived. */
export const chipGlowAt = (t: number) => seg(t, 8.6, 10.4, ease.sine);

// ------------------------------------------------------------------ 4.5: tin, laser, plasma

/** Key moments of 4.5, in seconds. */
export const TIN = {
  /** The camera pushes in and time slows down. */
  slowFrom: 0.9,
  slowTo: 3.0,
  /** First, weaker laser pulse: the drop flattens into a pancake. */
  prePulse: 4.7,
  flatFrom: 4.75,
  flatTo: 5.5,
  /** Second, stronger pulse: plasma. */
  mainPulse: 8.2,
  ignite: 8.3,
  /** "That flash is the light." */
  swell: 12.3,
  /** Then speed it up. */
  speedFrom: 14.4,
  speedTo: 16.6,
};

/** How close the camera is: 1 = the wide chamber, 0 = the slow-motion close-up. */
export const tinWide = (t: number) =>
  t < 8 ? 1 - seg(t, TIN.slowFrom, TIN.slowTo, ease.io) : seg(t, TIN.speedFrom, TIN.speedTo, ease.io);

/** Distance the drop stream has travelled by time t, in stage units of the wide view. */
const STREAM_FAST = 620;
const STREAM_SLOW = 5;
const streamTable: number[] = [];
{
  const dt = 1 / 120;
  let s = 0;
  for (let i = 0; i <= 30 * 120; i++) {
    const t = i * dt;
    streamTable.push(s);
    s += lerp(STREAM_SLOW, STREAM_FAST, tinWide(t) ** 2) * dt;
  }
}
export function streamAt(t: number): number {
  const x = clamp(t, 0, 30) * 120;
  const i = Math.min(streamTable.length - 2, Math.floor(x));
  return lerp(streamTable[i], streamTable[i + 1], x - i);
}
/** Gap between drops in the stream, in wide-view units. */
export const DROP_GAP = 74;
/**
 * Offsets (along the stream, in wide-view units, relative to the focus point) of the drops
 * near the focus at time t. The hero drop is the one that reaches the focus at `ignite`.
 * Negative = still on its way.
 */
export function dropOffsets(t: number, range: number): { x: number; hero: boolean; index: number }[] {
  const s = streamAt(t) - streamAt(TIN.ignite);
  const out: { x: number; hero: boolean; index: number }[] = [];
  const first = Math.floor((-range - s) / DROP_GAP);
  const last = Math.ceil((range - s) / DROP_GAP);
  for (let i = first; i <= last; i++) {
    const x = s + i * DROP_GAP;
    if (x >= -range && x <= range) out.push({ x, hero: i === 0, index: i });
  }
  return out;
}

/** How flat the hero drop is: 0 = a ball, 1 = a pancake. */
export const flatAt = (t: number) => seg(t, TIN.flatFrom, TIN.flatTo, ease.out);

/** A laser pulse seen over time: 0..1 brightness. `main` = the second, stronger blast. */
export const prePulseAt = (t: number) => (t < TIN.prePulse ? 0 : Math.exp(-(t - TIN.prePulse) * 3.2));
export const mainPulseAt = (t: number) => (t < TIN.mainPulse ? 0 : Math.exp(-(t - TIN.mainPulse) * 2.4));

/**
 * The flash train of "then speed it up". The drops speed up as much as they like; the
 * flashes never come faster than the flash limit, and each falls back less than the one
 * before, so they merge into a steady glow (bible: no harmful flashing).
 */
const nextDropArrives = (() => {
  const target = streamAt(TIN.ignite) + DROP_GAP;
  let t = TIN.ignite;
  while (t < 30 && streamAt(t) < target) t += 1 / 120;
  return t;
})();
/** The first flash of the train is the next drop reaching the focus. */
export const TRAIN = safeFlashTimes(nextDropArrives, 0.85, 0.78, 8);
export const TRAIN_END = TRAIN[TRAIN.length - 1] + SAFE_FLASH_GAP;

/** Plasma brightness 0..1 at time t. */
export function plasmaAt(t: number): number {
  if (t < TIN.ignite) return 0;
  // ignition: straight to full, then a long fall to a glowing ember
  let v = 0.42 + 0.58 * Math.exp(-(t - TIN.ignite) * 0.95);
  v *= seg(t, TIN.ignite, TIN.ignite + 0.07);
  if (t >= TIN.swell) v = Math.max(v, 0.42 + 0.58 * seg(t, TIN.swell, TIN.swell + 0.55, ease.sine) - 0.3 * seg(t, TIN.swell + 0.9, TIN.speedFrom + 0.4, ease.sine));
  for (let i = 0; i < TRAIN.length; i++) {
    const at = TRAIN[i];
    if (t < at) break;
    const floor = lerp(0.55, 0.93, i / (TRAIN.length - 1));
    const gap = (TRAIN[i + 1] ?? TRAIN_END) - at;
    v = floor + (1 - floor) * Math.exp(-((t - at) / gap) * 3.2);
    if (i === TRAIN.length - 1) v = Math.max(v, seg(t, at + 0.2, TRAIN_END + 0.4, ease.sine));
  }
  return clamp(v);
}

/** Whole-frame bloom 0..1: one big flash at ignition, a soft one at the swell, little after. */
export function bloomAt(t: number): number {
  let v = 0;
  if (t >= TIN.ignite) v = Math.max(v, seg(t, TIN.ignite, TIN.ignite + 0.06) * Math.exp(-(t - TIN.ignite) * 2.6));
  if (t >= TIN.swell) v = Math.max(v, 0.3 * seg(t, TIN.swell, TIN.swell + 0.5, ease.sine) * Math.exp(-Math.max(0, t - TIN.swell - 0.5) * 1.6));
  for (let i = 0; i < TRAIN.length; i++) {
    if (t < TRAIN[i]) break;
    const depth = lerp(0.2, 0.03, i / (TRAIN.length - 1));
    v = Math.max(v, depth * Math.exp(-(t - TRAIN[i]) * 5));
  }
  return clamp(v);
}

/** Rings of light leaving the plasma: age in seconds of each ring alive at time t. */
export function ringAges(t: number): number[] {
  const starts = [TIN.ignite, TIN.swell, TIN.swell + 0.5, ...TRAIN];
  return starts.filter((s) => t >= s && t - s < 2.6).map((s) => t - s);
}

// ------------------------------------------------------------------ 5.3: building the layers

export const LAYERS = 24;
/**
 * The first storey shows every step of the loop. After that the steps would come several times
 * a second, which is both unreadable and a flashing risk, so from this storey on the picture
 * goes quiet: wiring simply grows, storey after storey, and "repeat" carries the meaning.
 */
export const BUILD_QUIET_FROM = 1;
/**
 * 0..1: how far the camera has pulled back from the first storey to the framing that holds the
 * whole finished chip. It gets there early, while storeys are still slow. After that the frame
 * is still and the stack rises inside it: a camera that kept pulling back while storeys arrive
 * several a second would make the rows of wiring scroll and shimmer.
 */
export const buildPullBack = (height: number) => seg(height, 0.6, 3.2, ease.io);
export const PHASES = ['deposit', 'print', 'etch', 'clean'] as const;
/** The loop's names, as the script's Screen line gives them. */
export const LOOP_LABELS = ['deposit', 'print', 'etch', 'clean', 'repeat'];
/** Shown when the chip is done (script: "the full journey takes three to four months"). */
export const BUILD_TOTAL = 'three to four months';
const WEEKS = 16;

/** Each layer gets less of the drag than the one before: the first can be read, the rest fly. */
const shares = Array.from({ length: LAYERS }, (_, i) => 0.8 ** i);
const total = shares.reduce((a, b) => a + b, 0);
const starts: number[] = [];
{
  let acc = 0;
  for (const s of shares) {
    starts.push(acc / total);
    acc += s;
  }
  starts.push(1);
}
/** The last sliver of the drag is the finished chip. */
const DONE_FROM = 0.965;

export interface BuildState {
  /** Layers completely finished. */
  done: number;
  /** The layer being made (equals LAYERS when everything is finished). */
  layer: number;
  /** 0 deposit, 1 print, 2 etch, 3 clean. */
  phase: number;
  /** 0..1 through the phase. */
  f: number;
  /** Continuous layers built, e.g. 2.4. Use for cameras. */
  height: number;
  finished: boolean;
  /** 0..1: how settled the finished state is. */
  finale: number;
  week: number;
}

export function buildState(p: number): BuildState {
  p = clamp(p);
  const q = clamp(p / DONE_FROM);
  if (q >= 1) {
    return { done: LAYERS, layer: LAYERS, phase: 3, f: 1, height: LAYERS, finished: true, finale: seg(p, DONE_FROM, 1), week: WEEKS };
  }
  let i = 0;
  while (i < LAYERS - 1 && q >= starts[i + 1]) i++;
  const within = (q - starts[i]) / (starts[i + 1] - starts[i]);
  const phase = Math.min(3, Math.floor(within * 4));
  return {
    done: i,
    layer: i,
    phase,
    f: within * 4 - phase,
    height: i + within,
    finished: false,
    finale: 0,
    week: p <= 0 ? 0 : Math.min(WEEKS, 1 + Math.floor(((i + within) / LAYERS) * WEEKS)),
  };
}

/** Autoplay stands in for the viewer's hand: the drag over time. */
export const buildAuto = (t: number) => seg(t, 2.0, 15.2, (x) => 0.5 - Math.cos(Math.PI * x) / 2);

export interface Wire {
  /** Left edge and width, as fractions of the chip's width. */
  x: number;
  w: number;
}
/**
 * The wires of every layer, the same in all directions. Low layers are fine and dense,
 * high layers are broad: like streets growing into avenues.
 */
export const WIRES: Wire[][] = (() => {
  const rand = prng(53);
  return Array.from({ length: LAYERS }, (_, i) => {
    const scale = 1 + (i / LAYERS) * 3.2;
    const out: Wire[] = [];
    let x = rand() * 0.012;
    while (x < 0.985) {
      const w = Math.min((0.022 + rand() * 0.05) * scale, 1 - x);
      if (w > 0.012) out.push({ x, w });
      x += w + (0.012 + rand() * 0.02) * Math.sqrt(scale);
    }
    return out;
  });
})();

/** The switches along the bottom, as fractions of the chip's width. */
export const SWITCHES: number[] = Array.from({ length: 34 }, (_, i) => (i + 0.5) / 34);
