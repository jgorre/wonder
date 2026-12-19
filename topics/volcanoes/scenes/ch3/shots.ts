/**
 * Chapter 3: the bottle. Gas dissolved under pressure comes out as bubbles when the pressure
 * drops: in a bottle of fizzy drink, and in magma on its way up.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { during, glow, haze, lightLine, serif, size } from '../../../../src/engine/house-kit';
import { COLD, stage, V } from '../../look';
import { BOTTLE, bubble, cap, DEEP, halfWidth, JOIN, outline, vessel } from '../bottle';
import { bucket, buckets, field, fieldLight } from '../buckets';
import { label, labelOf, plan } from '../kit';
import { ground, mountain } from '../mountain';

type Pt = [number, number];

/** Small arrowheads pointing down, drifting down: something pressing. `sites` are where; each is seen only above `floor`. */
function pressing(c: Ctx, f: Frame, sites: Pt[], a: number, floor = 1e6) {
  if (a <= 0.003) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  sites.forEach(([x, y0], k) => {
    const u = (((f.film * 0.4 + k * 0.37) % 1) + 1) % 1;
    const y = y0 + 22 * u;
    const seen = a * Math.sin(Math.PI * u) * (1 - seg(y, floor - 26, floor - 8));
    if (seen <= 0.003) return;
    c.strokeStyle = rgba(COLD.pale, 0.75 * seen);
    c.beginPath();
    c.moveTo(x - 9, y - 8);
    c.lineTo(x, y);
    c.lineTo(x + 9, y - 8);
    c.stroke();
  });
  c.restore();
}

// ---------------------------------------------------------------- the fizz in the bottle

const FIZZ = (() => {
  const rand = prng(11);
  return Array.from({ length: 96 }, () => ({
    fx: rand() * 2 - 1,
    y0: lerp(BOTTLE.level + 70, BOTTLE.base - 14, rand() ** 0.7),
    every: 2.2 + rand() * 2.2,
    phase: rand(),
    r: 2 + rand() * 4.4,
  }));
})();

/** Bubbles streaming up through the drink and out of the bottle's mouth. `since` is seconds since it was opened. */
function fizz(c: Ctx, since: number, a: number) {
  if (since <= 0 || a <= 0.003) return;
  for (const b of FIZZ) {
    const life = since / b.every - b.phase * 1.6;
    if (life < 0) continue;
    const u = life % 1;
    // (the ones near the middle go on up, out of the mouth)
    const out = Math.abs(b.fx) < 0.34;
    const top = out ? BOTTLE.lip - 96 : BOTTLE.level + 4;
    const y = lerp(b.y0, top, u ** 0.85);
    const r = b.r * (0.55 + 0.65 * u);
    const inside = y > BOTTLE.lip;
    // (inside, the glass keeps it in; outside, it drifts a little apart)
    const reach = inside ? Math.max(2, halfWidth(y) - r - 5) : 22 + 60 * seg(y, BOTTLE.lip, BOTTLE.lip - 96);
    const x = BOTTLE.x + b.fx * reach + Math.sin(u * 14 + b.phase * 9) * 2;
    const gone = out ? 1 - seg(y, BOTTLE.lip - 20, BOTTLE.lip - 96) : 1 - seg(u, 0.9, 1);
    bubble(c, x, y, r, a * seg(u, 0, 0.08) * gone);
  }
}

// ---------------------------------------------------------------- 3.1

export const T31 = plan('3.1', { lead: 1.3, gap: [0.6, 0.8], tail: 2.6 });
const COLDLINE = { ...V, halo: COLD.pale, pale: COLD.snow };
/** Above the cap: where what holds the gas in presses. */
const ON_CAP: Pt[] = [
  [BOTTLE.x, BOTTLE.lip - 44],
  [BOTTLE.x, BOTTLE.lip - 70],
];

/** The closed bottle, standing in soft light. */
function bottle(c: Ctx, f: Frame, o: { a?: number; lift?: number; glint?: number } = {}) {
  const a = o.a ?? 1;
  // the soft light it stands in
  haze(c, BOTTLE.x, 380, 330, 330, COLD.deep, 0.2 * a);
  vessel(c, { a, clock: f.film });
  cap(c, { a, lift: o.lift ?? 0, glint: o.glint ?? 1, clock: f.film });
}

export function paint31(c: Ctx, f: Frame) {
  const { t } = f;
  const drawn = seg(t, 0.3, 2.0, ease.io);
  const there = seg(t, 1.3, 2.6, ease.io);
  // "The cap keeps it under pressure"
  const held = seg(t, T31.cues[2] + 0.2, T31.cues[2] + 1.4, ease.io);
  stage(c, f, { glow: 0.3, bloom: 0.22 }, () => {
    bottle(c, f, { a: there, glint: seg(t, 2.2, 3.2, ease.io) });
    if (there < 1) lightLine(c, COLDLINE, outline(0), drawn, 1 - there);
    pressing(c, f, ON_CAP, held);
    label(c, f, 'pressure', BOTTLE.x + 64, BOTTLE.lip - 12, held, 'left', COLD.pale, 17);
  });
}

// ---------------------------------------------------------------- 3.2

export const T32 = plan('3.2', { lead: 0.5, gap: [0.8], tail: 3.2 });
/** "Open it": the cap comes off. */
const OPENS = T32.cues[0] + 0.25;

export function paint32(c: Ctx, f: Frame) {
  const { t } = f;
  const lift = seg(t, OPENS, OPENS + 1.1, ease.io);
  const held = 1 - seg(t, OPENS - 0.1, OPENS + 0.5);
  stage(c, f, { glow: 0.3, bloom: 0.22 }, () => {
    haze(c, BOTTLE.x, 380, 330, 330, COLD.deep, 0.2);
    vessel(c, { clock: f.film });
    fizz(c, t - OPENS - 0.55, 1);
    cap(c, { lift, glint: 1 - 0.6 * lift, clock: f.film, a: 1 - 0.45 * lift });
    pressing(c, f, ON_CAP, held);
    label(c, f, 'pressure', BOTTLE.x + 64, BOTTLE.lip - 12, held, 'left', COLD.pale, 17);
  });
}

// ---------------------------------------------------------------- 3.3 to 3.5: deep under the mountain

/** The rock above the chamber: where its weight presses. */
const ON_CHAMBER: Pt[] = [-176, -116, 116, 176].flatMap((dx, i) => [0, 1, 2].map((k) => [DEEP.x + dx, DEEP.ground + 44 + k * 62 + (i % 2) * 20] as Pt));
/** Beside the way up. */
const BESIDE: Pt[] = [-1, 1].flatMap((side) => [0, 1, 2, 3].map((k) => [DEEP.x + side * (DEEP.cw + 34), DEEP.ground + 30 + k * 50] as Pt));

/** The ground with the mountain small on it, over the chamber. */
function above(c: Ctx, a: number) {
  if (a <= 0.003) return;
  ground(c, DEEP.x, DEEP.ground, 760, a);
  c.save();
  c.globalAlpha *= a;
  c.translate(DEEP.x, DEEP.ground);
  c.scale(0.36, 0.36);
  mountain(c, { px: 0.36 });
  c.restore();
}

/** How far up the magma can be brought: from the top of the chamber to just short of the top of its way. */
const frontAt = (p: number) => lerp(JOIN + 2, DEEP.top + 30, clamp(p));
/** Where bubbles begin to appear: a little way up out of the chamber. */
const BEGIN = JOIN - 18;

const GAS = (() => {
  const rand = prng(5);
  return Array.from({ length: 52 }, () => ({ fx: rand() * 2 - 1, phase: rand(), speed: 0.04 + rand() * 0.04, r: 0.5 + rand() * 0.5 }));
})();

/** The bubbles in the rising magma: none deep down; more, and larger, the higher it has come. */
function gas(c: Ctx, clock: number, front: number, a: number) {
  if (a <= 0.003 || front > BEGIN) return;
  for (const b of GAS) {
    const u = (((b.phase + clock * b.speed) % 1) + 1) % 1;
    const y = lerp(BEGIN, DEEP.top + 12, u);
    // (how much less rock is above it than above the chamber)
    const up = (BEGIN - y) / (BEGIN - DEEP.top);
    const r = 19 * b.r * up ** 1.2;
    if (y - r < front + 3) continue;
    const x = DEEP.x + b.fx * Math.max(0, DEEP.cw - r - 3);
    bubble(c, x, y, r, a * seg(y - r, front + 3, front + 16) * seg(up, 0, 0.08), 1);
  }
}

/** The chamber, the way up, and the magma brought up to `p` of the way. */
function deep(c: Ctx, f: Frame, o: { p: number; upper?: number; press?: number; beside?: number; a?: number }) {
  const front = frontAt(o.p);
  above(c, o.a ?? 1);
  vessel(c, { m: 1, hot: 1, level: front, upper: o.upper ?? 1, clock: f.film, a: o.a ?? 1 });
  gas(c, f.film, front, (o.upper ?? 1) * (o.a ?? 1));
  pressing(c, f, ON_CHAMBER, o.press ?? 0);
  pressing(c, f, BESIDE, o.beside ?? 0, front);
}

export const T33 = plan('3.3', { lead: 0.6, gap: [0.9], tail: 2.8 });
const TURNS = T33.cues[0] + 0.5;
/** "mostly water: the same water that helped melt the rock" */
const WATER = T33.cues[0] + 3.3;

const DISSOLVED = (() => {
  const rand = prng(3);
  return Array.from({ length: 11 }, (_, i) => {
    const a = rand() * Math.PI * 2;
    const d = 0.25 + rand() * 0.55;
    return { x: DEEP.x + Math.cos(a) * DEEP.rx * d, y: DEEP.y + Math.sin(a) * DEEP.ry * d, at: i * 0.16 + rand() * 0.1 };
  });
})();

export function paint33(c: Ctx, f: Frame) {
  const { t } = f;
  // closed again: the cap comes back, and the last bubbles go
  const shut = seg(t, 0.1, 1.2, ease.io);
  const m = seg(t, TURNS, TURNS + 4.2, ease.io);
  const press = seg(t, T33.cues[1] + 0.2, T33.cues[1] + 1.4, ease.io);
  stage(c, f, { glow: 0.3 + 0.4 * m, bloom: 0.24 }, () => {
    haze(c, BOTTLE.x, 380, 330, 330, COLD.deep, 0.2 * (1 - m));
    above(c, seg(m, 0.45, 1));
    vessel(c, { m, hot: seg(m, 0.1, 0.9), level: lerp(BOTTLE.level, JOIN + 2, ease.io(m)), clock: f.film });
    fizz(c, T32.seconds - OPENS - 0.55 + t, 1 - seg(t, 0, 1.1));
    cap(c, { lift: 1 - shut, glint: (0.4 + 0.6 * shut) * (1 - seg(m, 0, 0.2)), clock: f.film, a: (0.55 + 0.45 * shut) * (1 - seg(m, 0.02, 0.3)) });
    // the water, dissolved: there, and then not to be seen
    for (const d of DISSOLVED) {
      const seen = during(t, WATER + d.at, WATER + d.at + 2.6, 0.7, 1.5);
      const y = d.y + 6 * Math.sin(f.film * 0.8 + d.at * 20);
      c.fillStyle = rgba(COLD.deep, 0.95 * seen);
      c.beginPath();
      c.arc(d.x, y, 5.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = rgba(COLD.snow, 0.9 * seen);
      c.lineWidth = 1.4;
      c.stroke();
    }
    pressing(c, f, ON_CHAMBER, press);
  });
}

export const T34 = plan('3.4', { lead: 0.5, tail: 1.2 });
export interface RiseState {
  /** 0..1: how far up the viewer has brought the magma. */
  p: number;
}

export function paint34(c: Ctx, f: Frame, s: RiseState) {
  stage(c, f, { glow: 0.7 + 0.15 * s.p, bloom: 0.24 }, () => {
    deep(c, f, { p: s.p, press: 1 - seg(f.t, 0.2, 1.4), beside: 0.55 });
  });
}

export const T35 = plan('3.5', { lead: 0.6, gap: [0.6, 0.8], tail: 2.6 });
/** One climb, and the breath before the next. The shot ends with the second climb at its top. */
const CLIMBS = 0.7;
const LOOP = (T35.seconds - CLIMBS) / 1.8;

export function paint35(c: Ctx, f: Frame) {
  const { t } = f;
  const u = t < CLIMBS ? 0 : ((t - CLIMBS) / LOOP) % 1;
  // it climbs slowly at first and then faster and faster; then it is let go, and begins again
  const p = u < 0.8 ? (u / 0.8) ** 2.3 : u < 0.93 ? 1 : 0;
  const upper = 1 - seg(u, 0.82, 0.93, ease.io);
  stage(c, f, { glow: 0.7 + 0.15 * p * upper, bloom: 0.24 }, () => {
    deep(c, f, { p, upper, beside: 0.55 + 0.35 * during(t, T35.cues[0] + 0.6, T35.ends[0] + 0.4, 0.6) });
  });
}

// ---------------------------------------------------------------- 3.6

export const T36 = plan('3.6', { lead: 0.9, gap: [0.6, 0.8], tail: 2.4 });
/** The one bucket: where it stands, and how large. */
const ONE = { x: 800, y: 368, s: 196 };

export function paint36(c: Ctx, f: Frame) {
  const { t } = f;
  const there = seg(t, 0.2, 1.5, ease.io);
  // "brought all the way up at once"
  const up = seg(t, T36.cues[1] + 1.3, T36.cues[1] + 4.4, ease.io);
  stage(c, f, { glow: 0.55, bloom: 0.25 }, () => {
    bucket(c, ONE.x, ONE.y + 46 * (1 - up), ONE.s, there, f.film);
  });
}

// ---------------------------------------------------------------- 3.7

export const T37 = plan('3.7', { lead: 1.5, tail: 1.0 });
/** The kit's slider, and the thousand places above it: one column of ten for every hundredth of the line. */
export const GUESS = { x: 300, y: 292, w: 1000, rows: { slider: 163, button: 250 }, track: 482 };
const THOUSAND = field(GUESS.x, 84, 100, 10, [10, 17], 'columns');

export interface GuessState {
  /** The viewer's guess, in buckets (1 before there is one). */
  n: number;
  answer: number;
  /** 0 until the guess is locked in, then 0..1 as the answer arrives. */
  reveal: number;
}

export function paint37(c: Ctx, f: Frame, s: GuessState) {
  const { t } = f;
  // the one bucket becomes the first of a thousand places
  const go = seg(t, 0.2, 1.6, ease.io);
  const places = seg(t, 0.9, 2.0, ease.io);
  const known = seg(s.reveal, 0, 0.55, ease.io);
  const lit = lerp(s.n, s.answer, known);
  stage(c, f, { glow: 0.45 + 0.2 * known, bloom: 0.25 }, () => {
    fieldLight(c, THOUSAND, lit, places);
    buckets(c, THOUSAND, lit, { a: places, places: 1, first: go >= 1 ? 1 : 0 });
    if (go < 1) {
      const [x, y] = THOUSAND.at[0];
      bucket(c, lerp(ONE.x, x, go), lerp(ONE.y, y, go), lerp(ONE.s, THOUSAND.h, go), 1, f.film, lerp(1, 0.2, go));
    }
    // the answer's light, along the line it lands on
    if (s.reveal > 0) {
      const ax = GUESS.x + ((s.answer - 1) / 999) * GUESS.w;
      const burst = Math.sin(Math.PI * clamp(s.reveal)) ** 2;
      glow(c, ax, GUESS.track, 130 + 120 * burst, V.halo, 0.3 * known + 0.2 * burst);
    }
  });
}

// ---------------------------------------------------------------- 3.8

export const T38 = plan('3.8', { lead: 0.7, gap: [0.8], tail: 3.0 });
const FIELD = field(170, 168, 45, 15, [28, 27], 'rows', 670);
const FILLS = T38.cues[0] + 0.1;
const FILLED = FILLS + 4.2;

export function paint38(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 0.9, ease.io);
  const lit = 1 + 669 * seg(t, FILLS, FILLED, ease.io);
  const landed = seg(t, FILLED - 0.2, FILLED + 0.6, ease.io);
  // "That's what throws magma out of a volcano."
  const swell = during(t, T38.cues[1], T38.seconds, 1.6, 0.1);
  stage(c, f, { glow: 0.45 + 0.25 * landed, bloom: 0.25 }, () => {
    fieldLight(c, FIELD, lit, here * (0.8 + 0.5 * swell));
    buckets(c, FIELD, lit, { a: here });
    // the count, and then the script's figure
    const px = size(f, 74, 30);
    const y = 122;
    haze(c, 800, y - 26, 360, 90, COLD.deep, 0.3 * here);
    serif(c, V, String(Math.round(lit)), 868, y, px, here * (0.6 + 0.4 * landed), 'right', V.ink, 440);
    serif(c, V, '≈', 722, y, px, landed, 'right', V.ink, 440);
  });
}

// ---------------------------------------------------------------- 3.9

export const T39 = plan('3.9', { lead: 1.2, gap: [0.9], tail: 3.0 });
/** Hawaii: a low, wide mountain. */
const SHIELD = { x: 760, y: 520, w: 640, h: 168 };
const shield = (u: number) => SHIELD.h * Math.cos((clamp(Math.abs(u)) * Math.PI) / 2) ** 1.25;
/** The river of light: from the top, down its right side, and out along the ground. */
const RIVER: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let i = 0; i <= 90; i++) {
    const u = 0.012 + (i / 90) * 0.988;
    pts.push([SHIELD.x + u * SHIELD.w, SHIELD.y - shield(u) - 3]);
  }
  for (let i = 1; i <= 14; i++) pts.push([SHIELD.x + SHIELD.w + i * 12, SHIELD.y - 3]);
  return pts;
})();

export function paint39(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.5, ease.io);
  // "it mostly just pours out"
  const pours = seg(t, T39.cues[0] + 1.6, T39.cues[0] + 7.4, ease.sine);
  stage(c, f, { glow: 0.3 + 0.3 * pours, bloom: 0.25 }, () => {
    ground(c, SHIELD.x + 60, SHIELD.y, 900, here);
    c.save();
    c.globalAlpha *= here;
    const g = c.createLinearGradient(0, SHIELD.y - SHIELD.h, 0, SHIELD.y);
    g.addColorStop(0, V.mid);
    g.addColorStop(1, V.body);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(SHIELD.x - SHIELD.w, SHIELD.y);
    for (let i = 0; i <= 120; i++) {
      const u = -1 + i / 60;
      c.lineTo(SHIELD.x + u * SHIELD.w, SHIELD.y - shield(u));
    }
    c.closePath();
    c.fill();
    c.strokeStyle = rgba(V.line, 0.8);
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const u = -1 + i / 60;
      if (i) c.lineTo(SHIELD.x + u * SHIELD.w, SHIELD.y - shield(u));
      else c.moveTo(SHIELD.x + u * SHIELD.w, SHIELD.y - shield(u));
    }
    c.stroke();
    c.restore();
    // where it comes out: a calm glow at the top
    const breath = 0.9 + 0.1 * Math.sin(f.film * 1.2);
    glow(c, SHIELD.x + 6, SHIELD.y - SHIELD.h - 2, 90, V.halo, 0.7 * here * seg(t, T39.cues[0], T39.cues[0] + 1.6) * breath);
    glow(c, SHIELD.x + 6, SHIELD.y - SHIELD.h - 2, 26, V.hot, 0.8 * here * seg(t, T39.cues[0] + 0.4, T39.cues[0] + 1.8) * breath);
    // the river of light, running down its side
    if (pours > 0) {
      lightLine(c, V, RIVER, pours, 0.95, 'beam');
      // (it flows: slow lights going down it)
      for (let k = 0; k < 5; k++) {
        const u = (((f.film * 0.07 + k / 5) % 1) + 1) % 1;
        if (u > pours) continue;
        const [x, y] = RIVER[Math.floor(u * (RIVER.length - 1))];
        glow(c, x, y, 34, V.hot, 0.5 * Math.sin(Math.PI * u) * seg(pours - u, 0, 0.06));
      }
    }
    label(c, f, labelOf('3.9'), SHIELD.x, SHIELD.y - SHIELD.h - 96, seg(t, T39.cues[0] + 0.2, T39.cues[0] + 1.4, ease.io));
  });
}
