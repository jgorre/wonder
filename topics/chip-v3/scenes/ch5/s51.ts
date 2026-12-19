/**
 * 5.1 and 5.2: the ring.
 * 5.1  The machine, alone in an empty hall. Nothing happens. It does one thing. Then the
 *      others fade in round it, one by one, and it takes its place among them.
 * 5.2  One wafer goes round. Each station lights and is named as it arrives, and in the
 *      middle we watch what that station did to the layer.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, hairline, handover, plan, size, stage, waiting } from '../kit';
import { wafer } from '../symbols';
import { FILM, layerDemo, PRINT, ring, RING, SMALL, stationAt, trackAt, WORK_CYCLE } from './parts';

export const T51 = plan('5.1', { lead: 0.4, tail: 2.0 });
export const T52 = plan('5.2', { lead: 0.4, tail: 2.0 });

const ALONE = { x: CX, y: 300, s: 0.86 };
/** The others arrive in this order: round the ring from the light machine. */
const ARRIVE = [2, 3, 4, 0];

/** The empty hall: a floor, going away, and a pool of light on it. */
function hall(c: Ctx, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  haze(c, CX, 470, 620, 70, CHIP.blue, 0.22);
  c.strokeStyle = rgba(CHIP.line, 0.22);
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -8; i <= 8; i++) {
    c.moveTo(CX + i * 46, 418);
    c.lineTo(CX + i * 150, 640);
  }
  for (const y of [418, 446, 490, 556]) {
    c.moveTo(CX - 8 * lerp(46, 150, (y - 418) / 222), y);
    c.lineTo(CX + 8 * lerp(46, 150, (y - 418) / 222), y);
  }
  c.stroke();
  c.restore();
}

/**
 * While 5.1 waits, each machine does its one thing, in turn: the light machine first, then
 * the others round the ring in the order they arrived, and round again. A machine lights,
 * its window works once through, and it goes dark exactly as it was.
 */
const wait51 = waiting();
const ORDER = [PRINT, ...ARRIVE];
const TURN = 2.1;
const NEXT = 1.3;
const ROUND = ORDER.length * NEXT;
type Turns = { lit: number[]; work: (number | undefined)[] };
function turns(w: number): Turns {
  const lit = [0, 0, 0, 0, 0];
  const work: (number | undefined)[] = [0, 0, 0, 0, 0];
  ORDER.forEach((i, n) => {
    const since = w - 0.3 - n * NEXT;
    if (since <= 0) return;
    const k = since % ROUND;
    lit[i] = 0.6 * during(k, 0, TURN, 0.6, 0.8);
    work[i] = WORK_CYCLE[i] * seg(k, 0, TURN, ease.io);
  });
  return { lit, work };
}
/** 5.2 cuts in on 5.1's last frame: whichever machine was lit then, 5.2 lets it go dark. */
const ring51 = handover<Turns>();

export function paint51(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait51(f);
  const own = turns(w);
  ring51.leave(f, own);
  const [, S2, S3] = T51.cues;
  // the one thing it does
  const draws = during(t, S2 + 0.9, S3 - 0.1, 0.5, 0.6);
  // then it takes its place
  const place = seg(t, S3 + 0.1, S3 + 1.5, ease.io);
  const [px, py] = stationAt(PRINT);
  const a = [0, 1, 0, 0, 0];
  ARRIVE.forEach((i, n) => (a[i] = seg(t, S3 + 0.7 + n * 0.5, S3 + 1.3 + n * 0.5, ease.out)));
  const track = seg(t, S3 + 2.6, S3 + 3.4);

  stage(c, f, { glow: 0.55 }, () => {
    hall(c, 1 - place);
    ring(c, {
      a,
      lit: own.lit.map((l, i) => (i === PRINT ? Math.max(l, 0.75 * draws) : l)),
      named: [0, 0, 0, 0, 0],
      fs: size(f, 28, 15),
      film: f.film,
      work: own.work,
      track,
      print: { x: lerp(ALONE.x, px, place), y: lerp(ALONE.y, py, place), s: lerp(ALONE.s, SMALL, place) },
    });
  });
}

/** When the wafer reaches each station, and when it sets off again. */
const [, S2, S3, S4, S5] = T52.cues;
const ARRIVES = [S2 + 0.2, S3 + 0.2, S4 + 0.2, S5 + 0.25, S5 + 1.25];
const RIDE = 0.75;
const ENTERS = ARRIVES[0] - 1.0;
/** What each station does to the layer, in the middle: the time it takes. */
const WORKS = [1.5, 1.6, 2.4, 0.8, 0.8];

/**
 * While 5.2 waits, the wafer goes round again, and again: the next layer, made the same way.
 * It rides on from the check to the first machine, each station lights as it docks, and in
 * the middle the layer that was finished gives way to the one being made now.
 */
const wait52 = waiting();
const RIDES = 1.0;
const LEAVES = [0];
for (let k = 0; k < 5; k++) LEAVES.push(LEAVES[k] + RIDES + WORKS[k] + 0.4);
const LANDS = LEAVES.slice(0, 5).map((at) => at + RIDES);
const LAP = LEAVES[5];
function again(w: number) {
  // (it rests at the check a moment more before it sets off)
  const v = w - 0.5;
  const lap = Math.max(0, Math.floor(v / LAP));
  const u = v - lap * LAP;
  let at = 4 + 5 * lap;
  let s = 0;
  const lit = [0, 0, 0, 0, 0];
  for (let k = 0; k < 5; k++) {
    at += seg(u, LEAVES[k], LANDS[k], ease.io);
    // (the check stays lit across the turn of the lap, until the wafer has left it)
    lit[k] = Math.max(during(u, LANDS[k] - 0.15, LEAVES[k + 1] + 0.2, 0.3, 0.5), during(u + LAP, LANDS[k] - 0.15, LEAVES[k + 1] + 0.2, 0.3, 0.5));
    s = Math.max(s, k * (u > LANDS[k] ? 1 : 0) + seg(u, LANDS[k] + 0.1, LANDS[k] + 0.1 + WORKS[k]));
  }
  // the layer before this one, going as the wafer rides to the first machine
  return { at, lit, s, was: 1 - seg(u, LEAVES[0], LANDS[0], ease.io) };
}

export function paint52(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait52(f);
  const more = w > 0 ? again(w) : null;
  // where the wafer is, in stations
  let at = -0.6;
  for (let i = 0; i < 5; i++) {
    const p = seg(t, i === 0 ? ENTERS : ARRIVES[i] - RIDE, ARRIVES[i], ease.io);
    if (p > 0) at = lerp(i === 0 ? -0.6 : i - 1, i, p);
  }
  if (more) at = more.at;
  const lit = more ? more.lit : [0, 1, 2, 3, 4].map((i) => during(t, ARRIVES[i] - 0.15, (ARRIVES[i + 1] ?? T52.seconds + 1) - RIDE + 0.2, 0.3, 0.5));
  const named = [0, 1, 2, 3, 4].map((i) => seg(t, ARRIVES[i] - 0.1, ARRIVES[i] + 0.4, ease.out));
  // the layer in the middle: each station's work begins as the wafer docks
  let s = 0;
  for (let i = 0; i < 5; i++) s = Math.max(s, i + seg(t, ARRIVES[i] + 0.1, ARRIVES[i] + 0.1 + WORKS[i]));
  const shown = seg(t, 0.2, 1.2, ease.out);
  const here = seg(t, ENTERS, ENTERS + 0.5);
  const fs = size(f, 14, 10.5);
  // cut in from 5.1's wait: the machine that was lit there goes dark, its window coming to rest
  const was = ring51.take(f);
  const out = was ? 1 - seg(t, 0, 0.5, ease.io) : 0;
  const work = was && out > 0 ? was.work.map((k, i) => (k === undefined ? k : lerp(k, k < WORK_CYCLE[i] / 2 ? 0 : WORK_CYCLE[i], 1 - out))) : undefined;
  if (was && out > 0) was.lit.forEach((l, i) => (lit[i] = Math.max(lit[i], l * out)));

  stage(c, f, { glow: 0.55 }, () => {
    ring(c, { a: [1, 1, 1, 1, 1], lit, named, fs: size(f, 28, 15), film: f.film, track: 1, work });
    // one layer, close: what the station is doing to it
    layerDemo(c, RING.x, RING.y - 2, 330, more ? more.s : s, shown);
    if (more && more.was > 0) layerDemo(c, RING.x, RING.y - 2, 330, 5, shown * more.was);
    tag(c, 'one layer, from the side', RING.x, RING.y + 56, CHIP.pale, 0.7 * shown, 'center', fs);
    // the wafer
    const [wx, wy] = trackAt(at);
    c.save();
    c.translate(wx, wy);
    glow(c, 0, 0, 70, CHIP.pale, 0.3 * here);
    c.scale(1, 0.42);
    wafer(c, { r: 40, lit: 0.9, gleam: 0.3 + 0.2 * Math.sin(f.film), a: here });
    c.beginPath();
    c.arc(0, 0, 38, 0, TAU);
    c.fillStyle = rgba(FILM, 0.55 * clamp(s) * here);
    c.fill();
    hairline(c, here, 1.6, CHIP.hot);
    c.stroke();
    c.restore();
  });
}
