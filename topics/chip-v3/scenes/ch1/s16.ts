/**
 * 1.6: the number, and what it means. The number counts up under the chip; then the chip
 * steps aside and its switches pour out across a map of the world until the land is dense
 * with them. On the last sentence the chip turns out to be one small light in a rack of
 * them, and the map blazes.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, haze } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import type { SceneContext } from '../../../../src/engine/types';
import { h, prng, withCommas } from '../../../../src/engine/util';
import { airAt, chapterAir, CHIP, CX } from '../../look';
import { WORLD_COLS, WORLD_ROW_STEP, WORLD_ROWS } from '../../world';
import type { Beat } from '../../../../src/engine/captions';
import { handover, settle, waiting } from '../kit';
import { liveChip } from './s14';
import { script, timing } from './timing';
import { GUESS, guessed, PERCH } from './s15';
import { CHIP_SIZE, DIE, RACK, rack, rackTrayY, TRAY, trayChipX } from './symbols';

/** How long one switch is in flight. */
const FLIGHT = 0.95;
/** When things happen, in seconds. */
const FLOW = {
  seconds: 11.7,
  cues: [0.15, 2.9, 7.7],
  beats: undefined as Beat[] | undefined,
  /** The number appears, and counts up. */
  appear: 0.1,
  count: [0.35, 2.0],
  /** The chip and its number step aside. */
  aside: [2.8, 3.7],
  /** The switches pour out: the first leaves and the last lands. */
  pour: [3.4, 7.4],
  /** The chip becomes one light in a rack; the map blazes. */
  rack: [7.7, 8.9],
  blaze: [8.1, 9.6],
};
/**
 * The same, in beats: each sentence, then what it sets off. Someone who has just watched the
 * number arrive in 1.5 is already looking at it, so for them there is no count to wait for.
 */
const beats = (counted: boolean): typeof FLOW => {
  const b = script('1.6');
  b.move(0.55); // the chip under its line (the dissolve from 1.5)
  b.say(); // "336 billion."
  const appear = b.move(counted ? 2.5 : 0); // the number counts up
  b.say(); // "That's about forty switches for every person on Earth, on one chip."
  const aside = b.move(0.6); // the chip and its number step aside
  const pour = b.move(3.8 + 0.7); // and the switches pour out across the world
  b.say(); // "And one rack of these servers holds over 200 trillion."
  const rack = b.move(2.3); // one light in a rack; the map blazes
  return {
    seconds: b.now,
    cues: b.beats.map((s) => s.at),
    beats: b.beats,
    appear,
    count: [appear + 0.3, appear + 1.95],
    aside: [aside, aside + 0.9],
    pour: [pour, pour + 3.8],
    rack: [rack, rack + 1.2],
    blaze: [rack + 0.4, rack + 1.9],
  };
};
const BEATS = { counted: beats(true), known: beats(false) };
export const T16 = () => timing(FLOW, guessed.revealed ? BEATS.known : BEATS.counted);

/**
 * While the shot waits, the switches on the map go on switching, and it shows: slow waves of
 * work roll across the world the way the switches poured out over it. Between two crests the
 * blaze sinks far enough for every point to be seen flicking on and off; on a crest it is
 * white again. It comes in from nothing, and a wave has no first crest.
 */
const ROLL = { length: 560, every: 4.6, dip: 0.6 };
const wait = waiting();
/** How long 1.6 had waited when the viewer moved on: 1.7 cuts in on this map, and lets the waves die away. */
export const roll16 = handover<number>();
/** The waves at `w` seconds into the wait, `a` (0..1) of the way in. */
export interface Roll {
  a: number;
  w: number;
}
export const rollAt = (w: number): Roll => ({ a: settle(w, 2.2), w });

/** Where things rest once the chip has stepped aside. */
const SIDE = { x: 222, y: 232, size: 150, number: 352, numberScale: 0.36 };
const MAP = { x: 438, y: 76, w: 1100 };
const STEP = MAP.w / WORLD_COLS;
/** The rack the chip turns out to sit in, and the slot that is the chip. */
const RACK_AT = { x: SIDE.x, y: 286, s: 0.92, tray: 3, chip: 1 };
export const SLOT = {
  x: RACK_AT.x + trayChipX(RACK_AT.chip) * (RACK.tray / TRAY.w) * RACK_AT.s,
  y: RACK_AT.y + rackTrayY(RACK_AT.tray) * RACK_AT.s,
  size: TRAY.chip * (RACK.tray / TRAY.w) * RACK_AT.s,
};

/** Every point of land: where it rests, when it leaves the chip, and its own beat once it has landed. */
const DOTS = (() => {
  const rand = prng(16);
  const out: number[] = [];
  WORLD_ROWS.forEach((row, r) => {
    for (let col = 0; col < row.length; col++) {
      if (row[col] !== '#') continue;
      const x = MAP.x + (col + (r % 2 ? 0.75 : 0.25)) * STEP;
      const y = MAP.y + r * STEP * WORLD_ROW_STEP;
      // they pour out across the map: the near side fills first
      const order = 0.72 * ((x - MAP.x) / MAP.w) + 0.28 * rand();
      out.push(x, y, order, (rand() - 0.5) * 2, (rand() - 0.5) * 2, 0.5 + rand() * 2.2, rand() * 6.283);
    }
  });
  return { p: new Float32Array(out), n: out.length / 7 };
})();
const LEVELS = ['rgba(143,134,240,0.62)', 'rgba(185,204,255,0.8)', 'rgba(226,230,255,0.95)', '#FFFFFF'];
export const MAP_MID: [number, number] = [MAP.x + MAP.w / 2, MAP.y + (WORLD_ROWS.length * STEP * WORLD_ROW_STEP) / 2];

/**
 * The map of switches at shot time `t` (any time after the pour has ended draws it full).
 * `blaze` brightens every point; `drain` (0..1) takes them away again, far side first.
 */
export function world(c: Ctx, t: number, film: number, blaze = 0, drain = 0, roll?: Roll) {
  const T = T16();
  const P = DOTS.p;
  const side = STEP * 0.5;
  const paths = LEVELS.map(() => new Path2D());
  const span = T.pour[1] - T.pour[0] - FLIGHT;
  const die = SIDE.size * DIE;
  const rolling = roll && roll.a > 0.003 ? roll : null;
  for (let i = 0; i < DOTS.n; i++) {
    const o = i * 7;
    const u = (t - T.pour[0] - P[o + 2] * span) / FLIGHT;
    if (u <= 0) continue;
    if (drain > 0 && P[o + 2] > 1 - drain * 1.05) continue;
    let x = P[o];
    let y = P[o + 1];
    let level: number;
    let size = side;
    if (u < 1) {
      // in flight: out of the die, along a shallow arc, landing softly
      const e = ease.io(u);
      const sx = SIDE.x + P[o + 3] * die * 0.42;
      const sy = SIDE.y + P[o + 4] * die * 0.42;
      x = lerp(sx, x, e);
      y = lerp(sy, y, e) + P[o + 4] * 70 * Math.sin(Math.PI * e);
      // (in flight they are small and soft: a stream, not a flicker; they light as they land)
      level = 1;
      size = side * lerp(0.5, 0.9, e);
    } else {
      // landed: flicking on and off on its own beat, like the switch it is
      const beat = 0.5 + 0.5 * Math.sin(film * P[o + 5] + P[o + 6]);
      const fresh = 1 - seg(u, 1, 1.6);
      // (while the shot waits: between two crests of the wave the blaze sinks, and the switch shows)
      const trough = rolling ? rolling.a * (0.5 - 0.5 * Math.cos(6.2832 * ((x - MAP.x) / ROLL.length + (y - MAP.y) / (ROLL.length * 2.2) - rolling.w / ROLL.every))) : 0;
      level = Math.min(3, Math.floor((0.25 + 0.5 * beat + fresh + blaze * (1 - ROLL.dip * trough) * 0.9) * 2.4));
    }
    paths[level].rect(x - size / 2, y - size / 2, size, size);
  }
  paths.forEach((path, level) => {
    c.fillStyle = LEVELS[level];
    c.fill(path);
  });
}

/** The rack the chip sits in. `shown` fades it in; `lit` sets its computers working, from the chip's own outwards. */
export function chipRack(c: Ctx, shown: number, lit: number) {
  if (shown <= 0.003) return;
  c.save();
  c.globalAlpha = shown;
  c.translate(RACK_AT.x, RACK_AT.y);
  c.scale(RACK_AT.s, RACK_AT.s);
  rack(c, RACK_AT.s, (i) => (i === RACK_AT.tray ? 1 : seg(lit, 0.2 + 0.1 * Math.abs(i - RACK_AT.tray), 0.6 + 0.1 * Math.abs(i - RACK_AT.tray))), 0);
  c.restore();
}

/** The whole picture, for 1.6 and for the shot that opens on its last frame. */
export function picture16(c: Ctx, f: Frame, t: number, o: { drain?: number; unrack?: number; chipAt?: [number, number, number]; detail?: number; roll?: Roll } = {}) {
  const T = T16();
  const aside = seg(t, T.aside[0], T.aside[1], ease.io);
  const racked = seg(t, T.rack[0], T.rack[1], ease.io) * (1 - (o.unrack ?? 0));
  const blaze = seg(t, T.blaze[0], T.blaze[1], ease.io) * (1 - (o.drain ?? 0));
  const pouring = seg(t, T.pour[0], T.pour[0] + 0.6) * (1 - seg(t, T.pour[1] - 0.8, T.pour[1]));

  if (blaze > 0) haze(c, MAP_MID[0], MAP_MID[1], 760, 360, CHIP.violet, 0.3 * blaze);
  world(c, t, f.film, blaze, o.drain ?? 0, o.roll);
  chipRack(c, seg(racked, 0.15, 0.8), seg(t, T.blaze[0], T.blaze[1]) * (1 - (o.unrack ?? 0)));

  // the chip: under its number, then aside, then one small light in the rack
  let x = lerp(PERCH.x, SIDE.x, aside);
  let y = lerp(PERCH.y, SIDE.y, aside);
  let size = lerp(PERCH.size, SIDE.size, aside);
  x = lerp(x, SLOT.x, racked);
  y = lerp(y, SLOT.y, racked);
  size = lerp(size, SLOT.size, racked);
  if (o.chipAt) [x, y, size] = o.chipAt;
  c.save();
  c.globalAlpha = 1 - seg(racked, 0.9, 1);
  c.translate(x, y);
  liveChip(c, size, size / CHIP_SIZE, f.film, { lit: 1 + 0.5 * pouring, busy: 0.5 + 0.4 * pouring, detail: o.detail ?? lerp(0.55, 0, seg(racked, 0, 0.5)) });
  c.restore();
}

export function paint16(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T16();
  const blaze = seg(t, T.blaze[0], T.blaze[1], ease.io);
  const air = chapterAir(11);
  // the shot before left the dial up; it settles, and rises again for the rack
  const at = airAt(f, lerp(lerp(0.42, LOW, seg(t, 0.3, 2.6, ease.io)), 0.5, blaze), 1);
  camera(c, f.film, () => air.behind(c, at));
  // the number's halo: the number is real text above the picture, so its light is painted
  // in plain stage space, where the text is, not in the breathing camera's
  const aside = seg(t, T.aside[0], T.aside[1], ease.io);
  const k = lerp(1, SIDE.numberScale, aside);
  const arriving = guessed.revealed ? 1 : seg(t, T.appear, T.appear + 0.4) * (0.6 + 0.4 * seg(t, T.count[1], T.count[1] + 0.45));
  const shown = arriving * (1 - seg(t, T.rack[0], T.rack[0] + 0.5));
  haze(c, lerp(CX, SIDE.x - 10, aside), lerp(GUESS.number, SIDE.number, aside), 620 * k, 150 * k, CHIP.violet, 0.5 * shown);
  camera(c, f.film, () => {
    // (while the shot waits, work rolls across the map)
    const w = wait(f);
    roll16.leave(f, w);
    picture16(c, f, t, { roll: rollAt(w) });
    air.over(c, at);
  });
  air.grain(c, at);
}

/** The number: real text above the picture, set exactly like the answer in the shot before. */
export function number16(ctx: SceneContext, value: number) {
  const T = T16();
  // The digits sit in fixed places and the number grows leftwards, like a counter: nothing
  // jumps sideways as it gets longer. It is dimmer while it runs, and lights when it lands.
  const el = h('div', 'house-number', ctx.overlay);
  el.style.top = `${GUESS.number - 56}px`;
  const digits = h('span', 'house-number-digits', el);
  const sizer = h('span', 'house-number-sizer', digits, withCommas(value));
  const live = h('span', 'house-number-live', digits, '0');
  void sizer;
  if (guessed.revealed) {
    // the viewer has just watched this number arrive: it stays, exactly where it was
    live.textContent = withCommas(value);
  } else {
    const count = { u: 0 };
    // it counts up through the sizes of number: thousands, millions, billions
    const show = () => (live.textContent = withCommas(count.u >= 1 ? value : Math.max(1, value ** (count.u ** 0.6) * 0.999)));
    show();
    ctx.tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, T.appear);
    ctx.tl.fromTo(live, { opacity: 0.5 }, { opacity: 0.5, duration: 0.01 }, 0);
    ctx.tl.to(count, { u: 1, duration: T.count[1] - T.count[0], ease: 'power1.out', onUpdate: show }, T.count[0]);
    ctx.tl.to(live, { opacity: 1, duration: 0.45, ease: 'power2.out' }, T.count[1]);
  }
  ctx.tl.to(
    el,
    { x: SIDE.x - 10 - CX, y: SIDE.number - GUESS.number, scale: SIDE.numberScale, duration: T.aside[1] - T.aside[0], ease: 'sine.inOut' },
    T.aside[0],
  );
  ctx.tl.to(el, { autoAlpha: 0, duration: 0.5 }, T.rack[0]);
}
