/**
 * Chapter 2: Solid rock. Down from the mountain into the Earth: no sea of fire (2.1), but green
 * crystals held shut by the weight above them (2.2), and what lets them melt all the same (2.3).
 * Then the coast in one slice: the sea floor going under the land with its water (2.4), and the
 * melt it makes climbing to collect under the mountain (2.5).
 */
import { ease, lerp, rgba, seg, type Ctx } from '../../../src/engine/draw';
import type { Frame } from '../../../src/engine/canvas';
import type { Scene } from '../../../src/engine/types';
import { MAGMA, mountainStill, project } from '../art/mountain';
import { rock } from '../art/rock';
import { COAST, slice } from '../art/slice';
import { C, DAY, MORNING, drift, finish, scrim, sky } from '../look';
import { SIDE } from './ch1';
import { clock, say } from './timing';

// ------------------------------------------------------------------ 2.1: down, and no sea of fire

const T21 = clock('2.1', 1.2, [0.5, 0.7], 3.0);
/** How far down the dive goes, in stage units, and where the imagined sea lies. */
const DIVE = 1750;
const MOHO = 1500;
const SEA = DIVE + 400;
/** The pipe in the cut mountain, where it meets the rock below the picture: the path down starts there, going the same way. */
const JOIN = 540;
const PIPE = (() => {
  const on = (k: number) => project(SIDE, [lerp(MAGMA.body[0], MAGMA.pipe[0], k), lerp(MAGMA.body[1], MAGMA.pipe[1], k), 0]);
  let k = 0;
  while (k < 1 && on(k).y < JOIN) k += 0.002;
  const a = on(k), b = on(k + 0.02);
  return { x: a.x, lean: (b.x - a.x) / (b.y - a.y) };
})();

function cutMountain(c: Ctx, glow: number) {
  mountainStill(c, 'cut', { cam: SIDE, light: MORNING, snowline: 0.62, bulge: 1, cut: 0, dirt: 0.25, magma: { full: 1, flow: 0, glow } }, 1.5);
}

function paint21(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T21.at;
  const down = seg(t, 0.7, at(1, 1.0), ease.io) * DIVE;
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
  if (down < 960) {
    c.save();
    c.translate(0, -down);
    sky(c, DAY);
    cutMountain(c, 1);
    c.restore();
  }
  const believed = seg(t, at(1, 0.05), at(1, 0.75), ease.sine) * (1 - seg(t, at(2, 0.15), at(2, 1) + 0.9, ease.io));
  rock(c, { at: [800, 450 + down], moho: MOHO, top: 500, sea: [SEA, believed], pipe: [PIPE.x, JOIN, MOHO + 215, 1], lean: PIPE.lean, tight: 0.7, t: f.film });
  scrim(c, 520, 0.9);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 2.2: crystals, and the squeeze

const T22 = clock('2.2', 0.8, [0.5, 0.5, 0.6], 2.8);
const NEAR = 5.2;
const DEEP: [number, number] = [800, 450 + DIVE];

/** The weight of the rock above, as arrows pressing in. */
function press(c: Ctx, a: number, inward: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = C.ink;
  c.fillStyle = C.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.shadowColor = rgba(C.night, 0.8);
  c.shadowBlur = 14;
  const arrow = (x: number, y: number, dx: number, dy: number, len: number) => {
    const push = (1 - inward) * 26;
    const x0 = x - dx * (len + push), y0 = y - dy * (len + push);
    const x1 = x - dx * push, y1 = y - dy * push;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 - dx * 10, y1 - dy * 10);
    c.stroke();
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x1 - dx * 18 - dy * 9, y1 - dy * 18 + dx * 9);
    c.lineTo(x1 - dx * 18 + dy * 9, y1 - dy * 18 - dx * 9);
    c.fill();
  };
  for (const x of [440, 620, 800, 980, 1160]) arrow(x, 150, 0, 1, 92);
  arrow(190, 330, 1, 0, 80);
  arrow(1410, 330, -1, 0, 80);
  c.restore();
}

/** The crystals, close: 2.2's picture and 2.3's. */
function crystals(c: Ctx, f: Frame, o: { zoom: number; warm: number; tight: number; wet?: number }) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
  rock(c, { at: DEEP, zoom: o.zoom, warm: o.warm, tight: o.tight, wet: o.wet ?? 0, t: f.film });
}

function paint22(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T22.at;
  const zoom = Math.exp(Math.log(NEAR) * seg(t, 0.2, at(0, 0.95), ease.io)) * (1 + 0.02 * seg(t, at(0, 0.95), T22.seconds, ease.sine));
  // hot enough to melt, if it were up here: the seams open and glow...
  const hot = seg(t, at(1, 0.1), at(1, 0.85), ease.sine);
  // ...but the weight above holds them shut
  const held = seg(t, at(2, 0.3), at(2, 0.8), ease.io);
  crystals(c, f, { zoom, warm: hot * lerp(1, 0.4, held) * (0.92 + 0.08 * drift(f.film * 1.6)), tight: lerp(lerp(0.75, 0.1, hot), 1, held) });
  press(c, seg(t, at(2, 0.22), at(2, 0.55), ease.out) * 0.9, seg(t, at(2, 0.22), at(2, 0.8), ease.out));
  // (the word the film will keep using)
  const named = seg(t, at(3, 0.5), at(3, 0.9), ease.out);
  if (named > 0.003) {
    c.save();
    c.globalAlpha = named;
    c.font = `italic 500 44px Georgia, 'Times New Roman', serif`;
    c.textAlign = 'center';
    c.shadowColor = rgba(C.night, 0.9);
    c.shadowBlur = 18;
    c.fillStyle = C.ink;
    c.fillText('pressure', 800, 214 + (1 - named) * 8);
    c.restore();
  }
  scrim(c, 520, 0.9);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 2.3: it gets wet

const T23 = clock('2.3', 0.8, [0.5, 0.6], 3.6);

function paint23(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T23.at;
  const zoom = NEAR * 1.02 * (1 + 0.06 * seg(t, 0, T23.seconds, ease.sine));
  const wet = seg(t, at(2, 0.1), at(2, 1) + 2.6, ease.out);
  crystals(c, f, { zoom, warm: 0.4 * (0.92 + 0.08 * drift(f.film * 1.6)), tight: 1, wet });
  press(c, 0.9 * (1 - seg(t, 0, 1.2, ease.sine)), 1);
  scrim(c, 520, 0.9);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 2.4: the coast, in one slice

const T24 = clock('2.4', 1.0, [0.5, 0.5], 3.6);
/** How fast the sea floor is shown going under, km of the picture a second. (The real thing: about as fast as a fingernail grows.) */
const CREEP = 4.2;

function coast(c: Ctx, f: Frame, o: { at: [number, number]; k: number; water?: number; melt?: number; rise?: number; pool?: number; feed?: number }) {
  const y = 450 + (-0.8 - o.at[1]) * o.k;
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
  sky(c, DAY, y + 10);
  slice(c, { ...o, slide: f.film * CREEP, t: f.film });
}

function paint24(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T24.at;
  const k = COAST.k * lerp(0.96, 1, seg(t, 0, T24.seconds, ease.sine));
  coast(c, f, {
    at: COAST.at, k,
    water: seg(t, at(1, 0.05), at(1, 1) + 1.6, ease.sine),
    melt: seg(t, at(2, 0.5), at(2, 1) + 1.4, ease.sine),
  });
  scrim(c, 560, 0.9);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 2.5: it rises, and collects

const T25 = clock('2.5', 0.8, [0.5, 0.6, 0.5], 3.2);
const CLOSE = { at: [88, 37] as [number, number], k: 6.4 };

function paint25(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T25.at;
  const push = seg(t, 0.4, at(1, 0.7), ease.io);
  const feed = seg(t, at(2, 0.1), at(3, 0.6), ease.io);
  coast(c, f, {
    at: [lerp(COAST.at[0], CLOSE.at[0], push), lerp(COAST.at[1], CLOSE.at[1], push)],
    k: Math.exp(lerp(Math.log(COAST.k), Math.log(CLOSE.k), push)),
    water: 1, melt: 1,
    rise: seg(t, at(0, 0.25), at(1, 0.35), ease.sine),
    pool: seg(t, at(1, 0.1), at(2, 0.2), ease.sine),
    feed,
  });
  scrim(c, 560, 0.9);
  finish(c, f.film);
}

export const ch2: Record<string, Scene> = {
  '2.1': (ctx) => {
    ctx.look('house');
    ctx.paint(paint21, { seconds: T21.seconds, ambient: true });
    say(ctx, T21);
  },
  '2.2': (ctx) => {
    ctx.look('house');
    ctx.paint(paint22, { seconds: T22.seconds, ambient: true });
    say(ctx, T22);
  },
  '2.3': (ctx) => {
    ctx.look('house');
    ctx.paint(paint23, { seconds: T23.seconds, ambient: true });
    say(ctx, T23);
  },
  '2.4': (ctx) => {
    ctx.look('house');
    ctx.paint(paint24, { seconds: T24.seconds, ambient: true });
    say(ctx, T24);
  },
  '2.5': (ctx) => {
    ctx.look('house');
    ctx.paint(paint25, { seconds: T25.seconds, ambient: true });
    say(ctx, T25);
  },
};
