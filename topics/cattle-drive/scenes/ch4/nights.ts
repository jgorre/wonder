/**
 * 4.5 to 4.8: the night.
 *
 *  4.5  The herd asleep on its bed ground. Two riders walk their horses round it, one each way.
 *  4.6  Thunder. The lightning shows the herd, startled to its feet; in the dark after it,
 *       everything runs at once. A second flash shows the run.
 *  4.7  The column in the dark. Two riders come up its side to the leaders, and turn them.
 *  4.8  The column winds round its leaders into a coil that turns more and more slowly, and
 *       stops. Stillness.
 *
 * The camera stays calm: it holds, or travels steadily with the herd. What is violent is the herd.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { finish } from '../../herd/render';
import type { Placed } from '../../herd/herd';
import { BED, LONG, RUN, bedded, inMill, milling, paintNight, type Mill } from './night';
import { broughtIn, waiting } from '../ch1/timing';
import { T45, T46, T47, T48 } from './when';

const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
const log = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));
/** The larger (or, with a negative `soft`, the smaller) of a and b, rounded where they meet. */
const most = (a: number, b: number, soft: number) => soft * Math.log(Math.exp(a / soft) + Math.exp(b / soft));

// ------------------------------------------------------------------ 4.5 and 4.6: the bed ground

/** The night guard: round the herd at a walk, one each way, a little way off it. */
const GUARD = 0.07;
function guard(i: number, p: Placed, time: number) {
  p.b.show = i < 2 ? 1 : 0;
  const dir = i === 0 ? 1 : -1;
  const a = (i === 0 ? 0.9 : 3.6) + dir * GUARD * time;
  const rx = BED.rx + 190;
  const rz = BED.rz + 170;
  p.x = Math.cos(a) * rx;
  p.z = Math.sin(a) * rz;
  p.a = Math.atan2(dir * Math.cos(a) * rz, -dir * Math.sin(a) * rx);
  p.phase = time * 0.9;
}

export function paint45(c: Ctx, f: Frame) {
  const t = f.life;
  const u = seg(f.t, 0, T45.seconds, ease.sine);
  const placed = bedded(t, 0, -1, (i, p) => guard(i, p, t));
  const L = paintNight(c, f, { cam: { x: 0, z: -30, S: log(0.3, 0.34, u) }, placed, camp: true, time: t });
  finish(c, f, L);
}

/** The thunder comes as the narrator says it; the herd is on its feet in the light of it; then it runs; and a second flash shows it running. */
const FLASH1 = T46.at(0, 0) - 0.1;
const RUNS = FLASH1 + 1.0;
const FLASH2 = RUNS + 1.9;
const pulse = (x: number) => (x < 0 ? 0 : x < 0.05 ? x / 0.05 : Math.exp(-(x - 0.05) / 0.27));
/** Lightning a long way off: the whole sky brightens a little, and lets go slowly. One at a time, seconds apart. */
const far = (x: number, a: number) => (x < 0 ? 0 : a * (x < 0.12 ? x / 0.12 : Math.exp(-(x - 0.12) / 0.5)));
/** How much of the moon the storm leaves. */
const STORM = 0.5;
/** How far the camera has gone with the herd: it starts after it, gently, and then keeps its pace. */
const follows = (x: number) => (x <= 0 ? 0 : RUN * 0.96 * (x - 1.9 * (1 - Math.exp(-x / 1.9))));
/** Where 4.5 leaves the guard: 4.6 takes them up from there. */
const GUARD_ON = T45.seconds;

const DUST: [number, number, number, number][] = [];
const dustRand = (k: number) => prng(k * 7919 + 3)();

export function paint46(c: Ctx, f: Frame) {
  const t = f.life;
  const since = t - RUNS;
  const gone = follows(since);
  const placed = bedded(t, smooth((t - FLASH1 - 0.06) / 0.45), since, (i, p) => {
    guard(i, p, GUARD_ON + Math.min(t, RUNS));
    // (the guard go after it)
    const x = since - 0.5 - 0.3 * i;
    if (x > 0) {
      const turn = smooth(x / 1.2);
      p.x += RUN * 1.04 * (x - 1.1 * (1 - Math.exp(-x / 1.1)));
      p.z = lerp(p.z, i === 0 ? 880 : -870, smooth(x / 4));
      let da = -p.a;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      p.a += da * turn;
    }
  });
  // the dust it raises hangs where it was raised
  let n = 0;
  if (since > 0)
    for (let k = 0; k < 60; k++) {
      const x = -700 + k * 300;
      const reached = smooth((gone + 600 - x) / 700) * smooth(since / 1.2);
      if (reached <= 0.003 || Math.abs(x - gone) > 3200) continue;
      const d = (DUST[n++] ??= [0, 0, 0, 0]);
      d[0] = x;
      d[1] = (dustRand(k) - 0.5) * 700;
      d[2] = 380 + 260 * dustRand(k + 100);
      d[3] = 0.1 * reached;
    }
  DUST.length = n;
  const flash = Math.max(pulse(t - FLASH1), 0.9 * pulse(t - FLASH2), far(t - FLASH2 - 3.4, 0.16));
  const L = paintNight(c, f, {
    cam: { x: gone, z: -30, S: lerp(0.34, 0.31, smooth(since / 6)) },
    placed,
    flash,
    // cloud comes over the moon as the shot opens: it is darkest just before the thunder
    moon: 1 - (1 - STORM) * smooth(t / (FLASH1 - 0.15)),
    dust: DUST,
    camp: true,
    time: t,
  });
  finish(c, f, L);
}

// ------------------------------------------------------------------ 4.7 and 4.8: the column, and the mill

/** The leaders are turned as "If a horse stumbles…" begins; the coil has stopped just after "…until it spins itself to a stop." */
const TURNED = T47.at(2, 0) - 0.2;
const STOPS = T47.seconds + T48.at(1, 1) + 0.7;
/** It runs flat out until `SLOWS`, and from there it eases to a stand: set so that all of it has wound on as it stops. */
const SLOWS = clamp((2 * LONG) / RUN + 2 * TURNED - STOPS, TURNED + 1, STOPS - 2.5);
const EASES = STOPS - SLOWS;
function millAt(clock: number): { wound: number; pace: number } {
  if (clock <= SLOWS) return { wound: RUN * (clock - TURNED), pace: 1 };
  const u = clamp((clock - SLOWS) / EASES);
  const all = RUN * (SLOWS - TURNED) + RUN * EASES * 0.5;
  // (whatever the words' timing leaves over or short is taken up evenly through the slowing)
  const scale = (LONG - RUN * (SLOWS - TURNED)) / (RUN * EASES * 0.5);
  return { wound: RUN * (SLOWS - TURNED) + RUN * EASES * scale * (u - u ** 3 + u ** 4 / 2) + 0 * all, pace: scale * (1 - smooth(u)) };
}

/** The two riders, as places in the column: they come up its right side, and that is the outside of the turn. */
const OUTSIDE = -275;
function riders(clock: number, wound: number, pace: number) {
  return (i: number, p: Placed, m: Mill): number => {
    p.b.show = i < 2 ? 1 : 0;
    if (i > 1) return 0;
    const up = i === 0 ? lerp(2700, 70, seg(clock, 0.2, TURNED - 1.0, ease.sine)) : lerp(3500, 620, seg(clock, 0.6, TURNED - 0.2, ease.sine));
    // once the coil is turning, one rides round the outside of it and one holds the place the column turns in
    const then = i === 0 ? 70 + 0.45 * Math.max(0, wound - 800) : wound + 250;
    const d = most(up, then, 160);
    inMill(m, d, OUTSIDE, p);
    p.phase = clock * 2.4;
    const going = i === 0 ? pace * lerp(1, 0.55, smooth((wound - 800) / 600)) : pace * (1 - smooth((then - up + 300) / 500));
    return clamp(going);
  };
}

function dustOf(wound: number, rim: number, settle: number): [number, number, number, number][] {
  let n = 0;
  const tail = -(LONG - wound);
  for (let k = 0; k < 46; k++) {
    const x = -k * 290 + 100;
    if (x > Math.min(0, wound) + 200) continue;
    const a = 0.1 * smooth((x - tail + 2400) / 2200) * settle;
    if (a <= 0.003) continue;
    const d = (DUST[n++] ??= [0, 0, 0, 0]);
    d[0] = x;
    d[1] = (dustRand(k + 300) - 0.5) * 520;
    d[2] = 340 + 240 * dustRand(k + 400);
    d[3] = a;
  }
  if (wound > 0)
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + 0.4;
      const d = (DUST[n++] ??= [0, 0, 0, 0]);
      d[0] = Math.cos(a) * rim * 0.72;
      d[1] = rim + Math.sin(a) * rim * 0.72;
      d[2] = 300 + rim * 0.45;
      d[3] = 0.085 * smooth(wound / 1500) * settle;
    }
  DUST.length = n;
  return DUST;
}

/** The camera in 4.7: with the leaders, a little behind them, and coming to rest where they are turned. */
function cam47(clock: number, wound: number) {
  const u = smooth((clock - TURNED + 1.2) / 5.5);
  return { x: -most(-(wound - 560), 230, 240), z: lerp(-50, 300, u), S: lerp(0.4, 0.34, u) };
}

/**
 * While either shot waits, the herd is never stone: 4.7's goes on running and winding (its
 * clock runs on), and once the coil has come to a stand every animal in it goes on shifting
 * where it stands, each in its own time, for as long as the wait lasts.
 */
const wait47 = waiting();
const wait48 = waiting();
const stands = (f: Frame, wait: number, clock: number) => (f.live ? broughtIn(wait, 2.5) * smooth((clock - STOPS) / 3) : 0);

export function paint47(c: Ctx, f: Frame) {
  const clock = f.life;
  const { wound, pace } = millAt(clock);
  const { placed, mill } = milling(wound, pace, wound + RUN * TURNED, clock, riders(clock, wound, pace), stands(f, wait47(f), clock));
  const L = paintNight(c, f, {
    cam: cam47(clock, wound),
    placed,
    gold: 1,
    moon: STORM,
    flash: Math.max(far(clock - 2.6, 0.18), far(clock - 8.3, 0.13)),
    dust: dustOf(wound, mill.rim, 1),
    time: clock,
  });
  finish(c, f, L);
}

export function paint48(c: Ctx, f: Frame) {
  const clock = T47.seconds + f.life;
  const { wound, pace } = millAt(clock);
  const { placed, mill } = milling(wound, pace, wound + RUN * TURNED, clock, riders(clock, wound, pace), stands(f, wait48(f), clock));
  // from where 4.7 left it, up and over the middle of the coil; and, once it has stopped, a little nearer
  const from = cam47(T47.seconds, millAt(T47.seconds).wound);
  const u = seg(f.t, 0, 7.5, ease.sine);
  const near = seg(f.life, STOPS - T47.seconds, STOPS - T47.seconds + 6, ease.sine);
  const settle = 1 - smooth((clock - STOPS + 1.5) / 5);
  const L = paintNight(c, f, {
    cam: { x: lerp(from.x, 0, u), z: lerp(from.z, mill.rim * 0.9, u), S: lerp(log(from.S, 0.3, u), 0.38, near) },
    placed,
    gold: 1,
    // the storm goes over: as the herd comes to a stand the moon comes out again
    moon: STORM + (1 - STORM) * seg(clock, STOPS - 2.5, STOPS + 6.5, ease.sine),
    flash: far(f.life - 2.2, 0.1),
    dust: dustOf(wound, mill.rim, settle),
    time: clock,
  });
  finish(c, f, L);
}

/** Moments worth rehearsing: the lightning's pictures are the day's painter's, and are met nowhere else. */
export const REHEARSE46 = [0.5, FLASH1 + 0.02, FLASH1 + 0.3, FLASH2 + 0.02, FLASH2 + 0.3];
