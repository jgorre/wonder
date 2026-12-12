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
  /** Shown in the chrome: the topic's title, and the chapter. */
  title: string;
  chapter: string;
  /** Where the shot sits among all the progress ticks (-1: nowhere, a range test). */
  index: number;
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
const allShots = content.chapters.flatMap((c) => c.shots);
const spec = (id: ShotId, tests: string, duration: number, cues: number[], hint?: string): ShotSpec => {
  const { shot, chapter } = find(id);
  return { id, tests, duration, cues, words: shot.words, screen: shot.screen, title: content.title, chapter, index: allShots.indexOf(shot), hint };
};
/**
 * A range test: a scene from a topic that has no script yet. Its caption is the brief for the
 * test, word for word, and says so. It is there to show how words sit in each style, not to
 * teach anything: nothing in these two shots has been researched (bible: Truth).
 */
const rangeTest = (id: ShotId, tests: string, chapter: string, brief: string): ShotSpec => ({
  id,
  tests,
  duration: RANGE_SECONDS,
  cues: [0.3, 0.3],
  words: `Range test. ${brief}`,
  screen: brief,
  title: 'Range test',
  chapter,
  index: -1,
});
/** Both range tests run for the same time, so all four pictures can share one clock. */
export const RANGE_SECONDS = 16;

export const SHOTS: Record<ShotId, ShotSpec> = {
  '1.3': spec('1.3', 'Scale', 11, [0.3, 4.9]),
  '4.5': spec('4.5', 'Spectacle', 20.5, [0.3, 4.0, 6.9, 12.3]),
  '5.3': spec('5.3', 'Explanation', 17.5, [0.3], 'Drag to build'),
  drive: rangeTest('drive', 'A place', 'A cattle drive at dusk', 'A cattle drive at dusk: riders and a herd crossing open country.'),
  bank: rangeTest('bank', 'An everyday system', 'Inside a bank', 'Inside a bank: money comes in as deposits and goes out as loans.'),
};
export const SHOT_IDS: ShotId[] = ['1.3', '4.5', '5.3', 'drive', 'bank'];
/** The two scenes of the range test, shown together as "all four". */
export const RANGE_IDS: ShotId[] = ['drive', 'bank'];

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

// ------------------------------------------------------------------ range test 1: a cattle drive at dusk

/**
 * The herd, the same in every direction. `along` runs from the stragglers (0) to the lead
 * steers (1); `across` from the far side (-1) to the near side (+1). The shape is the one a
 * trail herd takes: a few leaders, a wide middle, a ragged tail.
 */
export interface Cow {
  along: number;
  across: number;
  /** Where it is in its stride, 0..1, and how fast it steps. */
  phase: number;
  pace: number;
  /** 0.85..1.15 */
  size: number;
  /** Which coat, 0..1 (each direction has its own coats). */
  coat: number;
  /** Slow drift inside the herd, so it never looks like a marching grid. */
  drift: number;
}
const herdHalfWidth = (along: number) => {
  // narrow at the point, widest behind the middle, thinning to a ragged tail
  const body = Math.sin(Math.PI * clamp(along * 0.9 + 0.08)) ** 0.7;
  return 0.16 + 0.84 * body * (along > 0.86 ? 1 - (along - 0.86) * 4.6 : 1);
};
export const HERD: Cow[] = (() => {
  const rand = prng(1867);
  const out: Cow[] = [];
  let tries = 0;
  while (out.length < 96 && tries++ < 20000) {
    const along = rand();
    const across = (rand() * 2 - 1) * herdHalfWidth(along);
    // keep them a body apart (the herd is about four times as long as it is wide)
    if (out.some((o) => Math.hypot((o.along - along) * 4.4, o.across - across) < 0.2)) continue;
    out.push({ along, across, phase: rand(), pace: 0.9 + rand() * 0.2, size: 0.86 + rand() * 0.28, coat: rand(), drift: rand() * 6.283 });
  }
  return out;
})();

/** The cow that wanders off on the near side, and gets turned back. */
export const STRAY = (() => {
  let best = -1;
  HERD.forEach((cow, i) => {
    if (Math.abs(cow.along - 0.52) < 0.12 && (best < 0 || cow.across > HERD[best].across)) best = i;
  });
  return Math.max(0, best);
})();
const strayOut = (t: number) => bumpIo(t, 3.4, 6.2, 9.4);
function bumpIo(t: number, a: number, peak: number, b: number) {
  if (t <= a || t >= b) return 0;
  return t < peak ? ease.io((t - a) / (peak - a)) : 1 - ease.io((t - peak) / (b - peak));
}

/** Where a cow is at time t, in herd coordinates. */
export function cowAt(i: number, t: number): { along: number; across: number; stride: number } {
  const cow = HERD[i];
  let along = cow.along + 0.012 * Math.sin(t * 0.33 + cow.drift);
  let across = cow.across + 0.05 * Math.sin(t * 0.21 + cow.drift * 1.7);
  if (i === STRAY) {
    const out = strayOut(t);
    across += 0.62 * out;
    along -= 0.05 * out;
  }
  return { along, across, stride: cow.phase + t * DRIVE.stride * cow.pace };
}

export interface Rider {
  role: 'point' | 'flank' | 'drag';
  along: number;
  across: number;
  /** Which outfit, 0..2. */
  look: number;
}
export const RIDERS: Rider[] = [
  { role: 'point', along: 1.0, across: -0.5, look: 0 },
  { role: 'point', along: 1.03, across: 0.48, look: 1 },
  { role: 'flank', along: 0.6, across: -1.16, look: 2 },
  { role: 'flank', along: 0.5, across: 1.2, look: 0 },
  { role: 'drag', along: -0.07, across: 0.05, look: 1 },
];
/** The near-side flank rider: the one who goes after the stray. */
export const WRANGLER = 3;

/** Where a rider is at time t. `stride` is the horse's stride (a trot when it is chasing). */
export function riderAt(i: number, t: number): { along: number; across: number; stride: number } {
  const r = RIDERS[i];
  let along = r.along + 0.014 * Math.sin(t * 0.4 + i * 2.1);
  let across = r.across + 0.04 * Math.sin(t * 0.27 + i * 1.3);
  let stride = t * DRIVE.stride * 1.12 + i * 0.37;
  if (r.role === 'drag') across += 0.5 * Math.sin(t * 0.34 + 0.6); // the drag rider weaves behind the stragglers
  if (i === WRANGLER) {
    // rides out and around the stray, a beat behind it, then falls back into place
    const go = bumpIo(t, 4.1, 6.9, 10.2);
    const stray = cowAt(STRAY, t);
    along = lerp(along, stray.along + 0.035, go * 0.9);
    across = lerp(across, Math.max(across, stray.across + 0.2), go);
    stride += 0.5 * go * Math.sin(t * 3);
  }
  return { along, across, stride };
}

export const DRIVE = {
  /** Strides a second: an unhurried walk. */
  stride: 1.05,
  /** Herd lengths travelled per second: the ground slides by at this rate. */
  speed: 0.052,
  /** The sun's centre is on the horizon, and the moment the last of it is gone. */
  half: 8.6,
  set: 11.2,
};
/** The sun's height: 1 at the start, 0 with its centre on the horizon, -1 well below it. */
export const sunAt = (t: number) => (t < DRIVE.half ? lerp(1, 0, seg(t, 0, DRIVE.half)) : lerp(0, -1, seg(t, DRIVE.half, DRIVE.half + 6)));
/** 0..1: how far the light has gone from golden hour to last light. */
export const duskAt = (t: number) => seg(t, 2.5, 15.0, ease.sine);
/** 0..1: the lantern on the wagon ahead, lit as the sun goes. */
export const lanternAt = (t: number) => seg(t, DRIVE.half + 0.4, DRIVE.half + 2.4, ease.sine);
/** 0..1: stars. */
export const starsAt = (t: number) => seg(t, DRIVE.set - 0.6, 15.6, ease.sine);

// ------------------------------------------------------------------ range test 2: inside a bank

export const BANK = {
  /** The bank opens up so we can see inside. */
  openFrom: 0.5,
  openTo: 2.2,
  /** The first deposit leaves a saver's hand. */
  depositsFrom: 2.4,
  /** The first loan leaves the vault. */
  loansFrom: 7.6,
  /** Both run together, at the same rate, from here. */
  steadyFrom: 12.2,
  /** Seconds a coin takes from a saver's hand to the vault, and from the vault to a borrower. */
  inTrip: 1.9,
  outTrip: 2.3,
  /** Loans a borrower needs before what they are building is finished. */
  need: 4,
};
export const SAVERS = 3;
export const BORROWERS = 3;

export interface Coin {
  /** When it leaves the saver, and which saver. */
  tIn: number;
  saver: number;
  /** When it leaves the vault as a loan (Infinity: it is still in the vault at the end), and to whom. */
  tOut: number;
  borrower: number;
}
/**
 * Every coin in the shot. First deposits pile up in the vault, then loans draw the pile down
 * faster than deposits refill it, then both settle to the same pace: money in, money out.
 */
export const COINS: Coin[] = (() => {
  const coins: Coin[] = [];
  // deposits: brisk at first, slower while the loans are the story, then steady
  let t = BANK.depositsFrom;
  let n = 0;
  while (t < RANGE_SECONDS + 4) {
    coins.push({ tIn: t, saver: n++ % SAVERS, tOut: Infinity, borrower: 0 });
    t += t < 6.4 ? 0.3 : t < BANK.steadyFrom - BANK.inTrip ? 0.95 : 0.62;
  }
  // loans: first in, first out, never taking a coin that has not arrived
  let out = BANK.loansFrom;
  let k = 0;
  for (const coin of coins) {
    out = Math.max(out, coin.tIn + BANK.inTrip + 0.4);
    if (out > RANGE_SECONDS + 4) break;
    coin.tOut = out;
    coin.borrower = k++ % BORROWERS;
    out += out < BANK.steadyFrom ? 0.36 : 0.62;
  }
  return coins;
})();

/** How many coins are in the vault at time t. */
export function vaultAt(t: number): number {
  let n = 0;
  for (const coin of COINS) if (coin.tIn + BANK.inTrip <= t && coin.tOut > t) n++;
  return n;
}
/** 0..1: how far borrower k's project has got. Each loan that lands adds a step, eased in. */
export function builtAt(k: number, t: number): number {
  let got = 0;
  for (const coin of COINS) {
    if (coin.borrower !== k || coin.tOut === Infinity) continue;
    got += seg(t, coin.tOut + BANK.outTrip, coin.tOut + BANK.outTrip + 0.9, ease.out);
  }
  return clamp(got / BANK.need);
}
/** How far the bank has opened, 0..1. */
export const bankOpenAt = (t: number) => seg(t, BANK.openFrom, BANK.openTo, ease.io);
/** The two labels of the shot (short labels, the words of the brief itself). */
export const BANK_LABELS = { in: 'deposits', out: 'loans' };
