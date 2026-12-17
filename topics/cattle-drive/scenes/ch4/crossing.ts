/**
 * The crossing: a herd at a deep river, and what happens in the water (4.2 to 4.4).
 *
 * The whole herd goes into the water as one unbroken line behind its leaders: nothing is held
 * back on the bank. Where every swimmer is follows from one picture, a ribbon wound on a spool:
 *
 *  - Each animal has a place on the ribbon: how far behind the leaders (`d`) and how far to one
 *    side (`o`). The ribbon is fed along a line from the bank to a point in midstream.
 *  - There, on the words "they swim in a circle" and not before, the leaders turn downstream,
 *    and go on turning. The ribbon winds round
 *    them, each turn lying outside the last, and the whole coil turns together: so the more of
 *    the line has wound on, the slower its middle turns. That is the mill: a jam at its centre.
 *  - A rider breaks it at its upstream shoulder, the one place an animal on the outside of the
 *    coil is pointing at the far bank: from then on every animal that comes round to that place
 *    swims straight on. The coil comes apart from the outside in and lands.
 *  - The rest of the line never winds on. It comes to the shoulder as the ring is broken, a
 *    little upstream of it, and follows the rider straight across: so from the west bank to the
 *    east one there is a single line of cattle, with the ring coming apart beside it.
 *
 * Nothing is steered from frame to frame: any moment is drawn from the clock alone.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { HORSE_GAIT, STEER_GAIT, strideOf } from '../../herd/anatomy';
import { lens, type Lens } from '../../herd/camera';
import { horse, rider, steer, type Beast, type Placed } from '../../herd/herd';
import { paintHerd } from '../../herd/render';
import { TRAIL_SUN } from '../ch1/s17';
import { T43 } from './when';
import { FLOW, depth, east, paintRiver, type Ring, type Swimmer } from './river';

const smooth = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** The smaller of a and b, rounded where they meet (within about `soft`). */
const least = (a: number, b: number, soft: number) => -soft * Math.log(Math.exp(-a / soft) + Math.exp(-b / soft));
const solve = (fn: (x: number) => number, want: number, lo: number, hi: number) => {
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (fn(mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

// ------------------------------------------------------------------ the line, and the coil

/** The way the line swims: across, set down a little by the current. And the way it walks up the far bank. */
const H = -0.1;
const H_LAND = 0.1;
const HX = Math.cos(H);
const HZ = Math.sin(H);
/** A swimmer's pace, and the pace of the cattle being pushed down the bank to the water. Film paces: the ring has to be seen to turn. */
const SWIM = 170;
const PUSH = 60;
/** How far along the line an animal is, `T` seconds after it took to the water (before that, it is still on the bank). */
const SETTLE = 0.8;
const gone = (T: number) => (T <= 0 ? PUSH * T : PUSH * T + (SWIM - PUSH) * (T - SETTLE * (1 - Math.exp(-T / SETTLE))));
/** Where the leaders turn: this far out from the bank. */
const OUT = 820;
const JX = OUT * HX;
const JZ = OUT * HZ;
/** The leaders' own circle, and how much wider each turn of the coil lies than the last (the line's width). */
const R0 = 60;
const PITCH = 142;
const HALF = 74;
/** How far round the coil a place `u` along it is from its inner end, and how far out. */
const roundTo = (u: number) => (Math.sqrt(R0 * R0 + (PITCH / Math.PI) * u) - R0) / (PITCH / TAU);
const radiusAt = (u: number) => Math.sqrt(R0 * R0 + (PITCH / Math.PI) * u);

/**
 * 4.3's clock. The shot opens on the herd as 4.2 left it, standing at the head of the way down to
 * the water. It is driven in, gathering pace, and swims straight across for as long as that is
 * all the narrator has said. The leaders come to the place they turn exactly on "they swim in a
 * circle" (0.65 of the way through that sentence, by the recording), and not a moment before;
 * the rider breaks the ring on "Riders have to break the circle".
 */
export const TURN_AT = T43.at(1, 0.65);
export const BREAK = T43.at(3, 0.05);
const T_TURN = solve(gone, OUT, 0, 20);
const T_STAND = -1;
/** How long the line takes to gather its pace: whatever time the words leave over. */
const RAMP = 2 * Math.max(0, TURN_AT - (T_TURN - T_STAND));
/** Seconds since the leaders took to the water, at `t` of the shot. */
const swumBy = (t: number) => (t < 0 ? T_STAND : t < RAMP ? T_STAND + (t * t) / (2 * RAMP) : T_TURN + t - TURN_AT);
/** How much of the line has wound on by then, and once the ring is broken (no more does). */
const woundBy = (t: number) => Math.min(WOUND, SWIM * (t - TURN_AT));
const WOUND = SWIM * (BREAK - TURN_AT);
const ROUND = roundTo(WOUND);
const RIM = radiusAt(WOUND);
/** How fast the ring turns once nothing more winds on to it (radians a second: from, to, and how long the change takes), and how far it turns before the first animal is turned out. */
const SPIN = [SWIM / RIM, 0.72, 2.5];
const FIRST = 1.25;
const turned = (x: number) => (x <= 0 ? 0 : SPIN[1] * x - (SPIN[1] - SPIN[0]) * SPIN[2] * (1 - Math.exp(-x / SPIN[2])));
const spinAt = (x: number) => SPIN[1] - (SPIN[1] - SPIN[0]) * Math.exp(-Math.max(0, x) / SPIN[2]);
/** How long the whole line is, leaders to stragglers (the herd, all of it), and how far upstream of the ring the rest of it passes once the ring is broken. */
const HERD = 6200;
const CLEAR = PITCH;
/** The middle of the ring once it is whole. */
const CX = JX + HZ * RIM;
const CZ = JZ - HX * RIM;

/** The way out: from the place the ring is broken to the far bank and up it. Points 10 apart. */
const WAY: { x: number; z: number; a: number }[] = [];
let LANDS = 0;
{
  let x = JX;
  let z = JZ;
  for (let i = 0; i <= 420; i++) {
    const a = H + (H_LAND - H) * smooth((i * 10 - 150) / 700);
    WAY.push({ x, z, a });
    if (!LANDS && x > east(z) - 30) LANDS = i * 10;
    x += Math.cos(a) * 10;
    z += Math.sin(a) * 10;
  }
}
const wayAt = (q: number, side: number, out: { x: number; z: number }) => {
  const u = clamp(q / 10, 0, WAY.length - 1.001);
  const i = Math.floor(u);
  const a = WAY[i];
  const b = WAY[i + 1];
  const f = u - i;
  const h = lerp(a.a, b.a, f);
  out.x = lerp(a.x, b.x, f) - Math.sin(h) * side;
  out.z = lerp(a.z, b.z, f) + Math.cos(h) * side;
};
/** Coming out of the water an animal slows to a walk: how far it has come `s` past the bank at a swimmer's pace, at the pace it has. */
const WALK = 46;
const ashore = (s: number) => (s <= 0 ? s : (WALK / SWIM) * s + (1 - WALK / SWIM) * 90 * (1 - Math.exp(-s / 90)));

// ------------------------------------------------------------------ everyone at the river

interface Swims {
  b: Beast;
  d: number;
  o: number;
  /** In the coil: how far round from its inner end, how far out. */
  round: number;
  r: number;
  /** When it is turned out of the ring (seconds after it is broken), how fast it was going, and where it comes to stand on the far bank. */
  out: number;
  pace: number;
  rest: number;
  lane: number;
  /** When it goes under, if it does. */
  under?: number;
  /** It comes to the ring after it is broken, and never winds on: how far upstream of the ring's shoulder it passes. */
  past?: number;
}

interface Crossing {
  line: Swims[];
  beasts: Beast[];
  /** The riders: the one who breaks the ring, the one who has gone ahead, the one who stays with the herd. And the horse that comes out alone. */
  riders: Beast[];
  alone: Beast;
  /** Those the ring takes under. */
  lost: Swims[];
}
let made: Crossing | null = null;

export function theCrossing(): Crossing {
  if (made) return made;
  const rand = prng(404);
  const line: Swims[] = [];
  // the line: a few abreast in the water, where it is three times as long as it was on the bank
  // (those that wind on to the ring follow closer, nose to tail: it has only the length of two sentences to become one, and has to be seen as one)
  const fits = (d: number, o: number) => {
    const k = d < WOUND ? 0.72 : 1;
    return line.every((q) => !((Math.abs(q.o - o) < 30 * k + 1 && Math.abs(q.d - d) < 104 * k) || (Math.abs(q.o - o) < 11 && Math.abs(q.d - d) < 236 * k)));
  };
  const add = (d: number, o: number, lead: boolean) => {
    const round = roundTo(d);
    line.push({ b: steer(rand, 0, 0, lead ? { lead: false } : {}), d, o, round, r: radiusAt(d) + o, out: 0, pace: 0, rest: 0, lane: 0 });
  };
  add(0, 6, true);
  for (let tries = 0; line.length < 5 && tries < 400; tries++) {
    const d = 60 + rand() * 230;
    const o = (rand() * 2 - 1) * HALF * 0.8;
    if (fits(d, o)) add(d, o, true);
  }
  for (let tries = 0; tries < 9000; tries++) {
    const d = 250 + rand() * (WOUND - 250);
    const o = (rand() * 2 - 1) * HALF;
    if (fits(d, o)) add(d, o, false);
  }
  // the rest of the herd, behind them: it is still coming down to the water when the ring is broken
  const ring = line.length;
  for (let tries = 0; tries < 30000; tries++) {
    const d = WOUND + 40 + rand() * (HERD - WOUND - 40);
    const o = (rand() * 2 - 1) * HALF;
    if (!fits(d, o)) continue;
    add(d, o, false);
    line[line.length - 1].past = CLEAR * smooth((d - WOUND) / 450);
  }
  // those the ring takes: caught in its middle, not the leaders
  const lost = line
    .slice(0, ring)
    .filter((s) => s.d > 300 && s.d < woundBy(T43.at(2, 0.3)) - 40)
    .sort((a, b) => a.r - b.r)
    .slice(0, 3);
  lost.forEach((s, i) => (s.under = T43.at(2, 0.3) + i * 0.95));
  // when each is turned out of the ring (or goes by it), and where it comes to stand
  for (const s of line) {
    if (s.past !== undefined) {
      s.out = (s.d - WOUND) / SWIM;
      s.pace = SWIM;
      continue;
    }
    let turn = s.round - ROUND;
    while (turn < FIRST) turn += TAU;
    s.out = solve(turned, turn, 0, 60);
    s.pace = spinAt(s.out) * s.r;
  }
  const landing = line.filter((s) => s.under === undefined).sort((a, b) => a.out - b.out);
  const ACROSS = 9;
  const rows = Math.ceil(landing.length / ACROSS);
  landing.forEach((s, k) => {
    const row = Math.floor(k / ACROSS);
    s.rest = LANDS + 250 + (rows - 1 - row) * 74 + (rand() - 0.5) * 18;
    s.lane = ((k % ACROSS) - 4 + (row % 2 ? 0.25 : -0.25)) * 76 + (rand() - 0.5) * 16 + 40;
  });
  const riders = [rider(rand, 0, 0, { coat: 1 }), rider(rand, 0, 0, { coat: 3 }), rider(rand, 0, 0, { coat: 0 })];
  const alone = horse(rand, 0, 0, { coat: 4, scale: 1 });
  made = { line, beasts: [...line.map((s) => s.b), ...riders, alone], riders, alone, lost };
  return made;
}

// ------------------------------------------------------------------ a rider's way through a shot

/** Places to be at moments: it rides from each to the next and settles there. */
type Keys = [t: number, x: number, z: number][];
function rideTo(keys: Keys, t: number, out: { x: number; z: number }) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = ease.sine(clamp((t - a[0]) / (b[0] - a[0])));
  out.x = lerp(a[1], b[1], u);
  out.z = lerp(a[2], b[2], u);
}
const R1 = { x: 0, z: 0 };
const R2 = { x: 0, z: 0 };
/** Put a rider on its way at t: it faces the way it is going (and keeps facing it once it has stopped). */
function ride(p: Placed, keys: Keys, t: number, face: number) {
  rideTo(keys, t, R1);
  rideTo(keys, t - 0.25, R2);
  const dx = R1.x - R2.x;
  const dz = R1.z - R2.z;
  const speed = Math.hypot(dx, dz) * 4;
  // (which way it was last going, found from the keys alone, so that any moment can be drawn from nothing)
  let a = face;
  for (let k = 0; k < keys.length - 1; k++) if (keys[k][0] < t && Math.hypot(keys[k + 1][1] - keys[k][1], keys[k + 1][2] - keys[k][2]) > 1) a = Math.atan2(keys[k + 1][2] - keys[k][2], keys[k + 1][1] - keys[k][1]);
  rideTo(keys, t + 0.6, R2);
  const ahead = Math.hypot(R2.x - R1.x, R2.z - R1.z);
  if (ahead > 4) {
    const to = Math.atan2(R2.z - R1.z, R2.x - R1.x);
    let da = to - a;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    a += da * smooth(ahead / 30);
  }
  p.x = R1.x;
  p.z = R1.z;
  p.a = a;
  p.swim = depth(p.x, p.z);
  p.still = 1 - smooth(speed / 14);
  // (its legs keep step with the ground it covers: summed along its way)
  let walked = 0;
  for (let k = 0; k < keys.length - 1; k++) {
    const len = Math.hypot(keys[k + 1][1] - keys[k][1], keys[k + 1][2] - keys[k][2]);
    walked += len * ease.sine(clamp((t - keys[k][0]) / (keys[k + 1][0] - keys[k][0])));
  }
  p.phase = p.b.phase0 + walked / strideOf(HORSE_GAIT);
  return speed;
}

// ------------------------------------------------------------------ one moment of it

const placed: Placed[] = [];
const swimmers: Swimmer[] = [];
const rings: Ring[] = [];
const Q = { x: 0, z: 0 };
const Q2 = { x: 0, z: 0 };
const STRIDE = strideOf(STEER_GAIT);

/** What a shot asks of the crossing. */
export interface Moment {
  /** 4.3's clock, seconds: the swim, the ring and the landing. Before 0 the line is still on the bank. */
  t: number;
  /** 4.2: the herd is still coming up to the bank, and has been for this long. */
  arriving?: number;
  /** Where the riders are: each is given the animal to place, and returns how fast it is going. */
  riders: (who: number, p: Placed) => number;
  /** The horse that comes out alone (4.4). */
  alone?: (p: Placed) => number;
}

function place(m: Moment) {
  const X = theCrossing();
  const t = m.t;
  const T = swumBy(t);
  const x = t - BREAK;
  const wound = woundBy(t);
  const rim = radiusAt(Math.max(0, wound));
  const round = wound > 0 ? roundTo(wound) + turned(x) : 0;
  const spin = wound <= 0 ? 0 : x > 0 ? spinAt(x) : SWIM / rim;
  // the middle of the ring: it is set further down the river as the ring grows
  const cx = JX + HZ * rim;
  const cz = JZ - HX * rim;
  let n = 0;
  let ns = 0;
  let nr = 0;
  const arrive = (back: number) => {
    if (m.arriving === undefined) return [0, 1];
    const late = 0.5 + 4.8 * clamp(back / 2000) ** 0.8;
    const v = 36 * (m.arriving - late);
    return [-26 * Math.log(1 + Math.exp(-v / 26)), 1 / (1 + Math.exp(-v / 26))];
  };
  for (const s of X.line) {
    const p = (placed[n++] ??= { b: s.b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = s.b;
    p.still = 0;
    // (pushed under: it is gone, and the water closes over the place)
    s.b.show = s.under === undefined ? 1 : 1 - seg(t, s.under, s.under + 0.7, ease.in);
    let speed = SWIM;
    const along = gone(T - s.d / SWIM);
    const past = s.past ?? 0;
    if (s.past !== undefined ? along < OUT : s.d >= wound) {
      // on its way to the ring (or to the water): the herd is a broad column on the bank, and narrows to a line as it wades in
      const [short, there] = arrive(-along);
      const at = along + short;
      const broad = 2.6 * (1 + 0.3 * smooth((s.d - 200) / 900));
      const side = (q: number) => s.o * lerp(broad, 1, smooth((q + 280) / 440)) + past * smooth(q / OUT);
      const sd = side(at);
      p.x = at * HX - sd * HZ;
      p.z = at * HZ + sd * HX;
      p.a = H + Math.atan((side(at + 5) - side(at - 5)) * 0.1);
      p.phase = s.b.phase0 + at / (STRIDE * s.b.scale);
      p.still = t < 0 ? there : 1 - smooth(t / Math.min(1.2, RAMP || 1));
      speed = at > 0 ? SWIM : PUSH;
    } else if (s.past !== undefined) {
      // past the broken ring, upstream of it: straight on for the far bank behind the rider, up it, and to a place to stand
      const q0 = along - OUT;
      const q1 = LANDS + ashore(q0 - LANDS);
      const q = least(q1, s.rest, 30);
      const there = 1 / (1 + Math.exp((s.rest - q1) / 30));
      const side = (qq: number) => lerp(s.o + past, s.lane, smooth((qq - (LANDS - 160)) / 460));
      wayAt(q, side(q), Q);
      wayAt(q + 6, side(q + 6), Q2);
      p.x = Q.x;
      p.z = Q.z;
      p.a = Math.atan2(Q2.z - Q.z, Q2.x - Q.x);
      p.phase = s.b.phase0 + (OUT + Math.max(0, q - LANDS)) / (STRIDE * s.b.scale);
      p.still = there;
      speed = q0 < LANDS ? SWIM : WALK * (1 - there);
    } else if (x <= s.out) {
      // in the ring: it turns with all the rest of it
      const a = H + Math.PI / 2 - (round - s.round);
      p.x = cx + s.r * Math.cos(a);
      p.z = cz + s.r * Math.sin(a);
      p.a = a - Math.PI / 2;
      speed = spin * s.r;
      if (s.under !== undefined) {
        if (t > s.under + 0.25) {
          const r = (rings[nr++] ??= { x: 0, z: 0, age: 0 });
          const a0 = H + Math.PI / 2 - (roundTo(woundBy(s.under + 0.5)) + turned(s.under + 0.5 - BREAK) - s.round);
          r.x = cx + s.r * Math.cos(a0);
          r.z = cz + s.r * Math.sin(a0);
          r.age = t - s.under - 0.25;
        }
      }
    } else {
      // turned out of it: straight on for the far bank, up it, and to a place to stand
      const y = x - s.out;
      const q0 = SWIM * y - (SWIM - s.pace) * 1.2 * (1 - Math.exp(-y / 1.2));
      const q1 = LANDS + ashore(q0 - LANDS);
      const q = least(q1, s.rest, 30);
      const there = 1 / (1 + Math.exp((s.rest - q1) / 30));
      const side = (qq: number) => lerp(-(RIM - s.r) * lerp(1, 0.82, smooth(qq / 600)), s.lane, smooth((qq - (LANDS - 160)) / 460));
      wayAt(q, side(q), Q);
      wayAt(q + 6, side(q + 6), Q2);
      p.x = Q.x;
      p.z = Q.z;
      p.a = Math.atan2(Q2.z - Q.z, Q2.x - Q.x);
      p.phase = s.b.phase0 + Math.max(0, q - LANDS) / (STRIDE * s.b.scale);
      p.still = there;
      speed = q0 < LANDS ? SWIM : WALK * (1 - there);
    }
    p.swim = depth(p.x, p.z);
    if (p.swim > 0.02 && s.b.show > 0.5) {
      const w = (swimmers[ns++] ??= { x: 0, z: 0, a: 0, speed: 0, swim: 0 });
      w.x = p.x;
      w.z = p.z;
      w.a = p.a;
      w.speed = speed;
      w.swim = p.swim;
    }
  }
  X.riders.forEach((b, i) => {
    const p = (placed[n++] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = b;
    const speed = m.riders(i, p);
    if (p.swim! > 0.02 && b.show > 0.5) {
      const w = (swimmers[ns++] ??= { x: 0, z: 0, a: 0, speed: 0, swim: 0 });
      w.x = p.x;
      w.z = p.z;
      w.a = p.a;
      w.speed = Math.max(40, speed);
      w.swim = p.swim!;
    }
  });
  {
    const b = X.alone;
    const p = (placed[n++] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    p.b = b;
    p.saddled = true;
    b.show = m.alone ? 1 : 0;
    if (m.alone) {
      const speed = m.alone(p);
      if (p.swim! > 0.02) {
        const w = (swimmers[ns++] ??= { x: 0, z: 0, a: 0, speed: 0, swim: 0 });
        w.x = p.x;
        w.z = p.z;
        w.a = p.a;
        w.speed = Math.max(40, speed);
        w.swim = p.swim!;
      }
    }
  }
  placed.length = n;
  swimmers.length = ns;
  rings.length = nr;
}

/** Paint the crossing at a moment, from above: the camera looks at (x, z). Returns the lens. */
export function paintCrossing(c: Ctx, f: Frame, m: Moment, cam: { x: number; z: number; S: number }, time: number, drift = false): Lens {
  place(m);
  const L = lens({ tx: cam.x, tz: cam.z, elev: Math.PI / 2, S: cam.S, k: 1 / 9000, px: 800, py: 380 });
  paintHerd(c, f, L, placed, {
    sun: TRAIL_SUN,
    time,
    f0: 1040,
    focus: [800, 380],
    meadow: { a: 0.85 },
    under: (g, lens) => paintRiver(g, lens, { time, swimmers, rings, drift }),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  return L;
}

export { FLOW, JX, JZ, CX, CZ, RIM, LANDS, ride, type Keys };
