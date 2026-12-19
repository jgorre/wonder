/**
 * 4.6 and 4.7: the moment the film exists for.
 *
 * 4.6. The stream at its true pace: a streak of molten tin, too fast to see as drops. Then
 * time gives way. The streak slows into beads, the camera goes in, and one drop hangs in the
 * dark as large as a planet, a ball of liquid mirror. A needle of laser light finds it and it
 * opens into a disc. A second pulse, a column of light, and the disc is gone: in its place a
 * small star, bright enough to show the chamber round it, with the next drop already on its
 * way. Its light pours out in fine waves. Then the film lets go of it: the camera comes back
 * out to the whole chamber and time runs up again, and what one drop was given, every drop is
 * given, quickly. They fly in from the nozzle one behind another; the needle opens each, the
 * column ends it, and it is a star, two and a half times a second (the flash limit is three).
 * The film stays there, wide and fast, for as long as the viewer does.
 *
 * 4.7. The same picture, at the very moment 4.6 was left (no cut to see), and the film runs up
 * to its true pace: the drops become a thread, the hits keep their beat and count for less,
 * until there is only a steady star. Under it a count runs at the script's rate, 50,000 for
 * every real second the viewer sits there.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, figures, hairline, plan, size, stage, stroke, WARM } from '../kit';
import { nozzle } from './parts';
import { dash, FLOW, FOCUS, NOZ } from './s45';

export const T46 = plan('4.6', { lead: 0.4, room: [7.4, 3.2, 6.6], tail: 3.4 });
export const T47 = plan('4.7', { lead: 0.5, tail: 4.6 });
const [, S2, S3, S4] = T46.cues;

// ---------------------------------------------------------------- the stream, and time

/** The stream: how far apart the drops are, and how large one is, in the wide view. */
const GAP = FLOW.gap;
const R = FLOW.r;
/** How fast it runs (stage units a second): at its true-feeling pace, and in slow motion. */
const TRUE = FLOW.speed;
const CRAWL = 9;
/** Time slows. */
const SLOW: [number, number] = [3.4, 6.2];
/** The camera goes in to the focus, and stays. */
const IN: [number, number] = [3.6, 6.6];
const CLOSE = 6.5;
/** The two pulses: when each arrives at the drop the words are about. */
const PRE = S2 + 0.9;
const MAIN = S3 + 1.6;
/**
 * Then the film lets go. The camera comes back out to the whole chamber, and time runs up
 * again: not to the true pace (nothing could be seen), but fast. The drops that come now fly
 * `SPREAD` apart at `FAST`, so one is hit every `EVERY` seconds: 2.5 a second, each of them a
 * whole hit, and under the flash limit of 3.
 */
const OUT: [number, number] = [MAIN + 7.6, MAIN + 10.3];
const UP: [number, number] = [OUT[0], OUT[0] + 2.6];
const FAST = 500;
const SPREAD = 200;
const EVERY = SPREAD / FAST;
/** Between two hits the star never goes out: it burns down to this, and the next drop lights it again. */
const EMBER = 0.4;

/** The laser comes in from the upper right. */
const BEAM = (27 * Math.PI) / 180;
const BX = Math.cos(BEAM);
const BY = -Math.sin(BEAM);

const mix = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));
/** How fast the stream runs at shot-time t. */
const rate = (t: number) => (t < UP[0] ? mix(TRUE, CRAWL, seg(t, SLOW[0], SLOW[1], ease.io)) : mix(CRAWL, FAST, seg(t, UP[0], UP[1], ease.io)));
const STEP = 0.01;
const LAST = UP[1] + 0.5;
/** How far the stream has run by shot-time t. */
const RUN: number[] = (() => {
  const out = [0];
  for (let t = 0; t < LAST; t += STEP) out.push(out[out.length - 1] + rate(t + STEP / 2) * STEP);
  return out;
})();
const ran = (t: number) => {
  const n = RUN.length - 1;
  if (t >= n * STEP) return RUN[n] + (t - n * STEP) * FAST;
  const i = clamp(t / STEP, 0, n - 0.001);
  return lerp(RUN[Math.floor(i)], RUN[Math.floor(i) + 1], i % 1);
};
/** The shot-time by which the stream has run `d`. */
const when = (d: number) => {
  const n = RUN.length - 1;
  if (d >= RUN[n]) return n * STEP + (d - RUN[n]) / FAST;
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (RUN[mid] <= d) lo = mid;
    else hi = mid;
  }
  return (lo + (d - RUN[lo]) / (RUN[hi] - RUN[lo])) * STEP;
};
/**
 * How far behind the drop we watch drop `i` flies. Up close they are a `GAP` apart. The ones
 * that come once the film has let go are a `SPREAD` apart (none of them is in sight when it does).
 */
const behind = (i: number, t: number) => (i <= 1 || t < OUT[0] ? i * GAP : GAP + (i - 1) * SPREAD);
/** Drop `i` (0 is the one we watch; higher numbers follow it) is here at shot-time t. */
const dropX = (i: number, t: number) => FOCUS.x + ran(t) - ran(MAIN) - behind(i, t);
/**
 * Drop `k`'s two pulses: when the needle finds it (`pre`), and when the column does (`main`).
 * `pace` is how many times faster than the first drop's all of it goes: the drops that follow
 * get everything the first one got, in the time they have.
 */
interface Hit {
  pre: number;
  main: number;
  pace: number;
}
const FIRST: Hit = { pre: PRE, main: MAIN, pace: 1 };
const lands = (k: number) => (k <= 0 ? MAIN : when(ran(MAIN) + GAP + (k - 1) * SPREAD));
function hit(k: number): Hit {
  if (k <= 0) return FIRST;
  const main = lands(k);
  const lead = clamp(0.36 * (main - lands(k - 1)), 0.144, 0.5);
  return { pre: main - lead, main, pace: 0.7 / lead };
}
/** How hard drop `k`'s star burns at shot-time t. The first is held to be looked at; the rest flare and burn down to an ember. */
function flare(k: number, t: number) {
  const age = t - lands(k);
  if (age < 0) return 0;
  if (k <= 0) return seg(age, 0, 0.16, ease.out) * lerp(1, 0.84, seg(age, 0.4, 3.2, ease.io)) * lerp(1, EMBER / 0.84, seg(t, OUT[0], OUT[0] + 1.2, ease.io));
  return seg(age, 0, 0.05, ease.out) * (EMBER + (1 - EMBER) * Math.exp((-3.4 * age) / (lands(k + 1) - lands(k))));
}

/** How close the camera is at shot-time t (1 is the wide view): in to the focus, and out again. */
const zoomAt = (t: number) => Math.exp(Math.log(CLOSE) * seg(t, IN[0], IN[1], ease.io) * (1 - seg(t, OUT[0], OUT[1], ease.io)));

/**
 * A shot's own clock, running on after its timeline has ended (the stream does not stop while
 * the viewer sits with it). The timeline's time, plus however long the shot has been held at
 * its end. A frozen frame is the timeline's alone.
 */
function onward() {
  let held = -1;
  return (f: Frame) => {
    if (!f.live || f.t < f.duration - 0.001) {
      held = -1;
      return f.t;
    }
    if (held < 0) held = f.life;
    return f.t + Math.max(0, f.life - held);
  };
}
const clock46 = onward();
const clock47 = onward();

// ---------------------------------------------------------------- the tin

/**
 * A drop of molten tin: a ball of liquid mirror, warm on the side the nozzle's glow reaches.
 * `flat` opens it into a disc that faces the laser. `lit` is laser light on it.
 */
function drop(c: Ctx, x: number, y: number, r: number, o: { flat?: number; lit?: number; sun?: number; a?: number; wobble?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const flat = o.flat ?? 0;
  const lit = clamp(o.lit ?? 0);
  const sun = clamp(o.sun ?? 0);
  const w = o.wobble ?? 0;
  // along the beam it thins; across it, it spreads
  const along = r * lerp(1, 0.6, flat) * (1 + w);
  const across = r * lerp(1, 2.3, flat) * (1 - w);
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, r * 3.4, WARM.amber, 0.16 + 0.2 * lit);
  if (lit > 0) glow(c, x + BX * along, y + BY * along, r * 2.6, CHIP.hot, 0.5 * lit);
  c.translate(x, y);
  c.rotate(-BEAM);
  c.scale(along / r, across / r);
  // (the light on a ball comes from the upper left of the picture; on the disc, from the laser)
  const up = lerp(BEAM - 2.2, 0, flat);
  const hx = Math.cos(up) * r * lerp(0.52, 0.2, flat);
  const hy = Math.sin(up) * r * lerp(0.52, 0.2, flat);
  const body = c.createRadialGradient(hx, hy, r * 0.02, 0, 0, r);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.05, '#F2F5FF');
  body.addColorStop(0.15, '#A3B2F6');
  body.addColorStop(0.36, '#474BAC');
  body.addColorStop(0.7, '#1C1A54');
  body.addColorStop(1, '#0A0824');
  c.fillStyle = body;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.save();
  c.clip();
  // the chamber, mirrored in it: a band of the dark's own blue across its middle
  const band = c.createLinearGradient(0, -r, 0, r);
  band.addColorStop(0.34, rgba(CHIP.blue, 0));
  band.addColorStop(0.52, rgba(CHIP.line, 0.3 * (1 - flat)));
  band.addColorStop(0.6, rgba(CHIP.blue, 0));
  c.rotate(BEAM);
  c.fillStyle = band;
  c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  c.rotate(-BEAM);
  // warm, from the nozzle behind it
  const back = BEAM;
  const warm = c.createRadialGradient(Math.cos(back) * r * 0.45, Math.sin(back) * r * 0.45, r * 0.3, Math.cos(back) * r * 0.36, Math.sin(back) * r * 0.36, r * 1.32);
  warm.addColorStop(0.7, rgba(WARM.amber, 0));
  warm.addColorStop(1, rgba(WARM.amber, 0.85));
  c.fillStyle = warm;
  c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  // cool, from the far side; white, from the laser
  const rim = c.createRadialGradient(-r * 0.42, 0, r * 0.3, -r * 0.36, 0, r * 1.32);
  rim.addColorStop(0.72, rgba(CHIP.hot, 0));
  rim.addColorStop(1, rgba(CHIP.hot, 0.3 + 0.7 * Math.max(lit, flat * 0.6)));
  c.fillStyle = rim;
  c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  if (sun > 0) {
    // and the star's own light, on the side that faces it
    const to = BEAM + Math.PI;
    const lit2 = c.createRadialGradient(Math.cos(to) * r * 0.5, Math.sin(to) * r * 0.5, r * 0.3, Math.cos(to) * r * 0.4, Math.sin(to) * r * 0.4, r * 1.36);
    lit2.addColorStop(0.62, rgba('#FFFFFF', 0));
    lit2.addColorStop(1, rgba('#FFFFFF', sun));
    c.fillStyle = lit2;
    c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  }
  c.restore();
  if (flat > 0.02) {
    // a disc has an edge: the tin piles up in a rim
    c.strokeStyle = rgba(CHIP.hot, 0.55 * flat);
    c.lineWidth = r * 0.07;
    c.beginPath();
    c.arc(0, 0, r * 0.965, 0, TAU);
    c.stroke();
    // and it is still ringing from the blow
    c.strokeStyle = rgba(CHIP.pale, 0.22 * flat);
    c.lineWidth = r * 0.04;
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0, TAU);
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- the light

/** One pulse of the laser on its way in to (x, y): `p` 0 far off, 1 arrived; then `held` 0 to 1 while it pours in and fades. */
function pulse(c: Ctx, x: number, y: number, p: number, held: number, strong: number, thin = 1, fade = 1, lance = false) {
  if (p <= 0 || held >= 1 || fade <= 0) return;
  const reach = 1500;
  const len = lerp(110, 520, strong);
  const head = reach * (1 - p);
  const from = p < 1 && !lance ? head + len : reach;
  const a = (p < 1 ? 1 : 1 - held) * fade;
  c.save();
  c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (const [w, col, al] of [[lerp(9, 54, strong) * thin, CHIP.violet, 0.22], [lerp(3.4, 22, strong) * thin, CHIP.pale, 0.6], [lerp(1.3, 8, strong) * thin, CHIP.hot, 1]] as [number, string, number][]) {
    // (on its way in it is a bolt with a tail; once it lands, a beam. A quick one lances in as a beam, so no place along it lights twice)
    const g = c.createLinearGradient(x + BX * head, y + BY * head, x + BX * from, y + BY * from);
    g.addColorStop(0, rgba(col, al * a));
    g.addColorStop(1, rgba(col, p < 1 && !lance ? 0 : al * a));
    c.strokeStyle = g;
    c.lineWidth = w;
    stroke(c, x + BX * head, y + BY * head, x + BX * from, y + BY * from);
  }
  c.restore();
}

const BITS = (() => {
  const rand = prng(46);
  return Array.from({ length: 84 }, () => ({ ang: rand() * TAU, v: 90 + rand() ** 1.6 * 560, r: 0.8 + rand() * 1.6, a: 0.35 + rand() * 0.65, warm: rand() < 0.3, tw: rand() * TAU }));
})();
const RAYS = (() => {
  const rand = prng(47);
  return Array.from({ length: 26 }, (_, k) => ({ ang: (k / 26) * Math.PI + (rand() - 0.5) * 0.1, len: 0.35 + rand() ** 2 * 0.65, w: 1.2 + rand() * 1.8, rate: 0.5 + rand() * 1.3, ph: rand() * TAU }));
})();

/** The plasma: a small star. `p` is how hard it burns, `s` how large it stands in the frame. */
function star(c: Ctx, x: number, y: number, p: number, s: number, film: number) {
  if (p <= 0.003) return;
  const q = clamp(p);
  const b = 1 + 0.03 * Math.sin(film * 4.7) + 0.018 * Math.sin(film * 11.3);
  glow(c, x, y, 820 * s * q * b, CHIP.violet, 0.46 * q);
  glow(c, x, y, 470 * s * q * b, CHIP.blue, 0.3 * q);
  glow(c, x, y, 300 * s * q * b, CHIP.pale, 0.7 * q);
  // its rays: thin, uneven, never still
  for (const ray of RAYS) {
    const live = 0.55 + 0.45 * Math.sin(film * ray.rate + ray.ph);
    streak(c, x, y, 640 * s * q * ray.len * live, ray.w * Math.max(0.7, s), CHIP.pale, 0.6 * q * live, ray.ang);
  }
  // the lens answers it: one long line across the frame, a shorter one down
  streak(c, x, y, 1500 * s * q, 2.4, CHIP.pale, 0.55 * q);
  streak(c, x, y, 860 * s * q, 7 * s, CHIP.hot, 0.8 * q);
  streak(c, x, y, 5 * s, 400 * s * q, CHIP.hot, 0.42 * q);
  glow(c, x, y, 220 * s * q, CHIP.hot, q);
  glow(c, x, y, 120 * s * q + 6, '#FFFFFF', q);
  c.fillStyle = rgba('#FFFFFF', q);
  c.beginPath();
  c.arc(x, y, 44 * s * q * b, 0, TAU);
  c.fill();
}

/**
 * What a star throws off as it lights: a shell of light, and the last of the tin. `age` is how
 * long since it lit; `turn` sets the tin flying a different way for each drop. It is all gone
 * well before the star after next.
 */
function thrown(c: Ctx, x: number, y: number, s: number, film: number, age: number, turn = 0, fade = 1) {
  const left = (1 - seg(age, 7, 11.5, ease.io)) * fade;
  if (age < 0 || left <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // the shell of light it throws off
  for (let j = 0; j < 2; j++) {
    const since = age - j * 0.42;
    if (since <= 0) continue;
    const r = s * (70 + 640 * (1 - Math.exp(-since * 0.5)));
    const a = 0.6 * Math.exp(-since * 0.42) * seg(since, 0, 0.12) * left;
    c.strokeStyle = rgba(CHIP.violet, 0.16 * a);
    c.lineWidth = 14 * s;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.strokeStyle = rgba(CHIP.hot, a);
    c.lineWidth = 1.8;
    c.stroke();
  }
  // what is left of the tin, thrown clear
  for (const bit of BITS) {
    const drag = 0.5;
    const d = s * (34 + (bit.v / drag) * (1 - Math.exp(-drag * age)));
    const speed = bit.v * Math.exp(-drag * age);
    const a = bit.a * Math.exp(-age * 0.3) * seg(age, 0, 0.1) * (0.7 + 0.3 * Math.sin(film * 3 + bit.tw)) * left;
    if (a <= 0.01) continue;
    const cx = Math.cos(bit.ang + turn);
    const cy = Math.sin(bit.ang + turn);
    const col = bit.warm ? WARM.gold : CHIP.hot;
    c.strokeStyle = rgba(col, 0.7 * a);
    c.lineWidth = bit.r * 1.1;
    c.lineCap = 'round';
    stroke(c, x + cx * d, y + cy * d, x + cx * (d - speed * 0.07 * s), y + cy * (d - speed * 0.07 * s));
    c.fillStyle = rgba(col, a);
    c.beginPath();
    c.arc(x + cx * d, y + cy * d, bit.r, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** The light we came for, leaving the star: fine waves, close together, going out in every direction. */
function waves(c: Ctx, x: number, y: number, a: number, film: number, s = 1) {
  if (a <= 0.003) return;
  const gap = 19 * s;
  const reach = 640 * s;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 1.3;
  for (let r = 74 * s + ((film * 46) % gap); r < reach; r += gap) {
    const u = r / reach;
    c.strokeStyle = rgba(CHIP.line, 0.62 * a * (1 - u) ** 1.6 * seg(u, 0.1, 0.2));
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** The chamber's own lines round the focus: all but dark, until the star shows them. */
function chamberRings(c: Ctx, z: number, lit: number, a = 1) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [r, w] of [[46, 1.6], [58, 1.1], [150, 1.2], [171, 0.9], [470, 1.1]] as [number, number][]) {
    const rr = r * z;
    if (rr > 1900) continue;
    c.strokeStyle = rgba(CHIP.line, a * (0.1 + 0.52 * lit) * clamp(1.25 - rr / 1500) * clamp(rr / 280, 0.3, 1));
    c.lineWidth = w;
    c.beginPath();
    c.arc(FOCUS.x, FOCUS.y, rr, 0, TAU);
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- the chamber

/** 4.7's part in the picture: the stream running up to its true pace, and the light going steady. */
interface Rush {
  /** 0 to 1: the hits count for less and less, until the star and the beam are steady. */
  steady: number;
  /** 0 to 1: the drops become one thread. */
  thread: number;
  /** How far the stream has run since the first drop was hit, and how fast it is running. */
  run: number;
  v: number;
}

/**
 * The chamber at 4.6's time t: the stream, the laser, the star. Both shots paint it. `words` is
 * what the shot writes on the picture.
 */
function chamber(c: Ctx, f: Frame, t: number, rush: Rush | null, words: () => void) {
  const z = zoomAt(t);
  const near = Math.log(z) / Math.log(CLOSE);
  /** How large the light stands in the frame. */
  const view = lerp(0.5, 1, near);
  const sx = (x: number) => FOCUS.x + (x - FOCUS.x) * z;
  const y = FOCUS.y;
  const steady = rush?.steady ?? 0;
  const hits = 1 - steady;
  const v = (rush?.v ?? rate(t)) * z;
  const run = ran(t) - ran(MAIN);
  const late = t >= OUT[0];

  // the drop that is the star now (none, before the first), and the one the laser is waiting for
  let cur = t < MAIN ? -1 : run < GAP ? 0 : 1 + Math.floor((run - GAP) / SPREAD);
  while (cur > 0 && t < lands(cur)) cur--;
  while (cur >= 0 && t >= lands(cur + 1)) cur++;

  // the first pulse opens a drop; the second is the end of it
  const open = (since: number) => (since < 0 ? 0 : seg(since, 0, 0.85, ease.out) * (1 + 0.16 * Math.exp(-since * 2.6) * Math.sin(since * 13)));
  // its star burns on; once the film has let go, each burns down to an ember and the next drop lights it again
  const age = cur < 0 ? -1 : t - lands(cur);
  const fire = cur < 0 ? 0 : Math.max(flare(cur, t), cur > 0 ? flare(cur - 1, t) : 0);
  const power = lerp(fire, 0.86 + 0.02 * Math.sin(f.film * 2.3), steady);
  // (the first star whitens the whole frame; the ones that follow, only the air round them)
  const white = age < 0 ? 0 : cur === 0 ? seg(age, 0, 0.13, ease.out) * (1 - seg(age, 0.13, 1.7, ease.out)) : 0.4 * seg(age, 0, 0.05, ease.out) * (1 - seg(age, 0.05, 0.3, ease.out)) * hits;
  // (the first star's light waits for the words that name it; after that it never stops)
  const pour = cur > 0 ? 1 : seg(t, S4 + 0.15, S4 + 1.1, ease.io);
  // (the air takes its light from the star; once the hits come quickly it takes most of it from their average, so the room does not pump)
  const amb = lerp(power, 0.62, 0.6 * seg(t, OUT[0], OUT[1]));

  stage(c, f, { intensity: lerp(lerp(0.3, 0.9, clamp(amb * 1.3)), 0.75, steady), glow: 0.3 + 0.7 * clamp(lerp(amb, power, steady)), bloom: lerp(0.4 + 0.22 * clamp(amb), 0.55, steady) }, () => {
    chamberRings(c, z, clamp(power));
    if (white > 0) haze(c, FOCUS.x, y, cur > 0 ? 1280 * view : 1500, cur > 0 ? 940 * view : 1100, CHIP.pale, 0.5 * white);

    // where the tin comes from
    const nx = sx(NOZ.x);
    if (nx > -400 * z) {
      c.save();
      c.translate(nx, y);
      c.scale(z, z);
      nozzle(c);
      c.restore();
    }

    // the laser, for the drop just hit and the drop to come: a line each pulse will come down, then the pulse itself
    for (const k of [cur, cur + 1]) {
      if (k < 0 || hits <= 0) continue;
      const { pre, main, pace } = hit(k);
      const lead = main - pre;
      const struck = sx(dropX(k, pre));
      const aim = during(t, k ? Math.max(OUT[0], pre - 1.5 / pace) : pre - 1.5, main + 0.3 / pace, 0.8 / pace, 0.5 / pace) * hits;
      if (aim > 0) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        const line = (x: number, a: number) => {
          const g = c.createLinearGradient(x, y, x + BX * 900, y + BY * 900);
          g.addColorStop(0, rgba(CHIP.line, 0));
          g.addColorStop(0.12, rgba(CHIP.line, 0.26 * a));
          g.addColorStop(1, rgba(CHIP.line, 0.05 * a));
          c.strokeStyle = g;
          c.lineWidth = 1;
          stroke(c, x, y, x + BX * 1500, y + BY * 1500);
        };
        line(struck, aim * (1 - seg(t, pre + 0.2 / pace, pre + 1 / pace)));
        line(FOCUS.x, aim * seg(t, pre + Math.min(0.9, lead * 0.26), pre + Math.min(2, lead * 0.64)));
        c.restore();
      }
      const thin = k ? 0.75 * view : 1;
      // (a quick one's first pulse stays on until the second lands: one rise and one fall of light for each drop, not two)
      const spent = k ? 0.25 * seg(t, pre, pre + 0.35 / pace) + 0.75 * seg(t, main, main + 0.3 / pace) : seg(t, pre, pre + 0.35 / pace);
      pulse(c, struck + BX * R * z, y + BY * R * z, seg(t, pre - 0.5 / pace, pre), spent, 0, thin, hits, k > 0);
      pulse(c, FOCUS.x, y, seg(t, main - 0.55 / pace, main), seg(t, main + 0.25 / pace, main + 1.1 / pace), 1, thin, hits, k > 0);
    }
    if (steady > 0) {
      // (at the true pace: a beam that never goes out)
      c.save();
      c.globalCompositeOperation = 'lighter';
      streak(c, FOCUS.x + BX * 330, y + BY * 330, 330, 3.6, CHIP.pale, 0.55 * steady, -BEAM);
      streak(c, FOCUS.x + BX * 640, y + BY * 640, 640, 1.4, CHIP.line, 0.5 * steady, -BEAM);
      c.restore();
    }

    // the stream: drops; at speed, dashes; at the true pace, one thread of molten light
    const len = v / 34;
    const blur = seg(len, R * z * 1.6, R * z * 5);
    // (seen from far off and going fast, a drop draws a tail behind it, and its pancake is drawn large enough to see)
    const far = late ? 1 - near : 0;
    const tail = far * seg(v, 120, 420);
    const thread = rush?.thread ?? 0;
    const from = rush ? Math.max(1, Math.ceil((rush.run - GAP) / SPREAD) + 1) : late ? cur + 1 : Math.floor((run - (1700 - FOCUS.x) / z) / GAP) - 1;
    const to = late ? from + Math.ceil((FOCUS.x - NOZ.x) / SPREAD) + 1 : Math.ceil((run + (FOCUS.x - NOZ.x)) / GAP);
    // (in 4.7 the stream outruns the hits, so there a drop opens by where it is, not by when its pulse comes)
    const byPlace = seg(steady, 0, 0.25);
    for (let i = from; i <= to && thread < 1; i++) {
      const wx = rush ? FOCUS.x + rush.run - behind(i, t) : dropX(i, t);
      if (wx < NOZ.x - 2) continue;
      if (rush ? wx >= FOCUS.x : i >= 0 && t >= lands(i)) continue;
      const x = sx(wx);
      if (x < -200 || x > 1800) continue;
      // (the drops that went by before the laser woke are lost in the glare, and do not come back)
      const a = clamp((wx - NOZ.x) / 24) * (i < 0 ? 1 - seg(t, MAIN + 0.1, MAIN + 1.1) : 1) * (1 - thread);
      const h = i >= 0 ? hit(i) : null;
      const placed = seg(wx, FOCUS.x - FAST * 0.144, FOCUS.x - 24, ease.out);
      const flat = h ? lerp(open((t - h.pre) * h.pace), placed, byPlace) : 0;
      const streaks = Math.max(blur, tail * (1 - clamp(flat)));
      if (streaks > 0) dash(c, x, y, R * z, len * lerp(1, 2.4, tail), a * streaks);
      if (blur < 1) {
        const lit = h ? lerp(during(t, h.pre - 0.03, h.pre + 0.9 / h.pace, 0.05, 0.7 / h.pace) + seg(t, h.main - 0.3 / h.pace, h.main), placed, byPlace) : 0;
        drop(c, x, y, R * z * (1 + 0.7 * far * clamp(flat)), { flat, lit, sun: x < FOCUS.x ? 0.85 * clamp(power) * clamp(1.3 - (FOCUS.x - x) / 900) : 0, a: a * (1 - blur), wobble: 0.022 * Math.sin(f.film * 3.1 + i * 2.4) * near });
      }
    }
    if (thread > 0) {
      const x0 = sx(NOZ.x);
      const line = c.createLinearGradient(x0, 0, FOCUS.x, 0);
      line.addColorStop(0, rgba(WARM.gold, 0.9 * thread));
      line.addColorStop(0.7, rgba(CHIP.hot, 0.85 * thread));
      line.addColorStop(1, rgba(CHIP.hot, 0));
      c.strokeStyle = line;
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      stroke(c, x0, y, FOCUS.x - 20 * z, y);
      streak(c, (x0 + FOCUS.x) / 2, y, 300 * z, 5, WARM.gold, 0.4 * thread);
      // (it shivers: the only sign that it is not one thing but fifty thousand a second)
      const shimmer = prng(Math.floor(f.film * 30));
      for (let k = 0; k < 9; k++) glow(c, lerp(x0 + 30 * z, FOCUS.x - 60 * z, shimmer()), y, 7, CHIP.hot, 0.5 * thread * shimmer());
    }

    // where the first pulse lands: a spark, and a breath of tin thrown back along the beam
    for (const k of [cur, cur + 1]) {
      if (k < 0 || hits <= 0) continue;
      const h = hit(k);
      const since = (t - h.pre) * h.pace;
      if (since <= -0.03 || since >= 2.2) continue;
      const flat = clamp(open(since));
      const s = k ? lerp(0.6, 1, near) * view : 1;
      // (a quick drop flies on from where it was struck, and the spark stays behind: struck in one place, blasted in the next)
      const px = sx(dropX(k, k ? h.pre : Math.min(t, h.main))) + BX * R * z * lerp(1, 0.6, flat);
      const py = y + BY * R * z * lerp(1, 0.6, flat);
      // (and it holds until the column comes: one rise and one fall of light for each drop, not two)
      const flash = (k ? seg(since, -0.03, 0.02, ease.io) * (1 - seg(t, h.main + 0.02, h.main + 0.02 + 0.5 / h.pace, ease.io)) : during(t, h.pre - 0.03, h.pre + 0.7, 0.05, 0.6)) * hits;
      glow(c, px, py, 150 * s, CHIP.pale, 0.5 * flash);
      glow(c, px, py, 60 * s, '#FFFFFF', 0.95 * flash);
      streak(c, px, py, 210 * s, 2.4, CHIP.hot, 0.7 * flash, -BEAM + Math.PI / 2);
      const rand = prng(8 + k);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 22; j++) {
        const ang = -BEAM + (rand() - 0.5) * 1.5;
        const d = (40 + rand() * 150) * s * (1 - Math.exp(-since * 1.6));
        const a = (0.4 + 0.6 * rand()) * Math.exp(-since * 1.7) * seg(since, 0, 0.06) * hits;
        c.fillStyle = rgba(rand() < 0.4 ? WARM.gold : CHIP.hot, a);
        c.beginPath();
        c.arc(px + Math.cos(ang) * d, py + Math.sin(ang) * d, 0.9 + rand() * 1.3, 0, TAU);
        c.fill();
      }
      c.restore();
    }

    waves(c, FOCUS.x, y, lerp(pour * clamp(power * 1.6), 0.8, steady), f.film, lerp(view, 0.62, steady));
    star(c, FOCUS.x, y, power, view + 0.06 * steady, f.film);
    // (what the stars before threw off is still on its way out when this one lights)
    for (let k = Math.max(0, cur - 4); k <= cur; k++) {
      const quick = k ? clamp(2.2 / (lands(k + 1) - lands(k)), 1, 6) : 1;
      thrown(c, FOCUS.x, y, view, f.film, (t - lands(k)) * quick, k * 2.4, k ? hits : 1);
    }

    words();
  });
}

// ---------------------------------------------------------------- 4.6

/**
 * Where 4.6 was when it was last on screen. If 4.7 is reached by watching 4.6, it goes on from
 * that very moment, so the cut between them moves nothing.
 */
let left = { film: -1, t: 0 };

export function paint46(c: Ctx, f: Frame) {
  const t = clock46(f);
  if (f.live) left = { film: f.film, t };
  const y = FOCUS.y;
  const fs = size(f, 14, 10.5);
  chamber(c, f, t, null, () => {
    // how fast the drops fly
    const speed = during(t, 1.5, 7.0, 0.6, 0.7);
    if (speed > 0) {
      const ly = y - 74;
      figures(c, '250 km/h', 560, ly, size(f, 34, 14), CHIP.ink, speed, 'center', 500);
      hairline(c, 0.7 * speed, 1.4, CHIP.pale);
      stroke(c, 462, ly + 24, 658, ly + 24);
      stroke(c, 658, ly + 24, 647, ly + 17.5);
      stroke(c, 658, ly + 24, 647, ly + 30.5);
    }
    const euv = seg(t, S4 + 0.15, S4 + 1.1, ease.io) * (1 - seg(t, S4 + 1.9, S4 + 3.5, ease.io));
    tag(c, 'slow motion', CX, 64, CHIP.pale, 0.75 * seg(t, SLOW[0] + 1.2, SLOW[1], ease.io), 'center', fs);
    tag(c, 'extreme ultraviolet light', FOCUS.x, y + 262, CHIP.hot, 0.9 * euv, 'center', fs);
  });
}

// ---------------------------------------------------------------- 4.7

/** The film runs up to its true pace over this stretch; the count starts when the number is said. */
const RUSH: [number, number] = [0.5, 3.3];
const COUNT_FROM = 1.5;
const PER_SECOND = 50000;
/**
 * Where in 4.6's time 4.7 begins. Reached by watching 4.6 (once the camera has begun to come
 * out), it begins where 4.6 was left: if that is early, the camera finishes coming out under
 * 4.7's first words, and is wide before its number comes up. Reached any other way (frozen,
 * stepped back to, the camera still close), it begins at `JOIN`: the wide view, a moment after
 * a drop is hit.
 */
const JOIN = lands(2 + Math.ceil((ran(T46.seconds) - ran(MAIN) - GAP) / SPREAD)) + 0.26 * EVERY;
const JOIN_FROM = OUT[0];
let entered = { origin: NaN, base: JOIN };
function begins(f: Frame) {
  if (!f.live) return JOIN;
  // (a shot's film clock and its own run together, so the gap between them tells one showing of it from the next)
  const origin = f.film - f.life;
  if (!(Math.abs(origin - entered.origin) < 0.01)) {
    const carried = f.life < 0.5 && Math.abs(origin - left.film) < 0.25 && left.t >= JOIN_FROM;
    entered = { origin, base: carried ? left.t : JOIN };
  }
  return entered.base;
}
/** How fast the stream runs at 4.7's time t, having begun at 4.6's time `base`: as 4.6 left it, then up to the true pace. */
const pace47 = (base: number, t: number) => mix(rate(base + t), TRUE, seg(t, RUSH[0], RUSH[1], ease.io));
/** How far it has run by then, since the first drop was hit. */
let ranFrom = { base: NaN, run: [] as number[] };
function ran47(base: number, t: number) {
  if (ranFrom.base !== base) {
    const run = [ran(base) - ran(MAIN)];
    for (let s = 0; s < RUSH[1]; s += STEP) run.push(run[run.length - 1] + pace47(base, s + STEP / 2) * STEP);
    ranFrom = { base, run };
  }
  const { run } = ranFrom;
  const n = run.length - 1;
  if (t >= n * STEP) return run[n] + (t - n * STEP) * TRUE;
  const i = clamp(t / STEP, 0, n - 0.001);
  return lerp(run[Math.floor(i)], run[Math.floor(i) + 1], i % 1);
}

export function paint47(c: Ctx, f: Frame) {
  const t = clock47(f);
  const base = begins(f);
  const y = FOCUS.y;
  // the hits keep their beat (never faster), and count for less and less, until the light is steady
  const steady = seg(t, RUSH[0] + 0.2, RUSH[1], ease.io);
  // (the drops are one thread before they pass any one place more than three times a second: no flicker on the way up)
  const v = pace47(base, t);
  const thread = Math.max(seg(t, RUSH[1] - 1.1, RUSH[1] + 0.3, ease.io), seg(v, 1.04 * FAST, 1.5 * FAST, ease.io));
  const fs = size(f, 14, 10.5);

  chamber(c, f, base + t, { steady, thread, run: ran47(base, t), v }, () => {
    // the number, and what it comes to while you sit here
    const shown = seg(t, 1.2, 2.0, ease.out);
    figures(c, '50,000', CX, 118, size(f, 88, 28), CHIP.ink, shown, 'center', 500);
    tag(c, 'times every second', CX, 154, CHIP.pale, 0.85 * shown, 'center', fs);
    // (4.6's label, where 4.6 left it: gone before the number comes up in its place)
    tag(c, 'slow motion', CX, 64, CHIP.pale, 0.75 * (1 - seg(t, 0.3, 1.1, ease.io)), 'center', fs);
    tag(c, 'real speed', 1360, 64, CHIP.hot, 0.8 * seg(t, RUSH[1] - 0.6, RUSH[1] + 0.3, ease.io), 'center', fs);

    const counting = seg(t, COUNT_FROM, COUNT_FROM + 0.5, ease.out);
    if (counting > 0) {
      const since = Math.max(0, t - COUNT_FROM);
      const n = Math.floor(since * PER_SECOND);
      // one turn of the ring is one second
      const turn = since % 1;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(CHIP.line, 0.16 * counting);
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(FOCUS.x, y, 150, 0, TAU);
      c.stroke();
      const sweep = c.createConicGradient(-Math.PI / 2 + turn * TAU, FOCUS.x, y);
      sweep.addColorStop(0, rgba(CHIP.hot, 0));
      sweep.addColorStop(0.55, rgba(CHIP.hot, 0));
      sweep.addColorStop(1, rgba(CHIP.hot, 0.85 * counting));
      c.strokeStyle = sweep;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(FOCUS.x, y, 150, 0, TAU);
      c.stroke();
      const hx = FOCUS.x + Math.sin(turn * TAU) * 150;
      const hy = y - Math.cos(turn * TAU) * 150;
      c.restore();
      glow(c, hx, hy, 16, CHIP.hot, 0.9 * counting);
      figures(c, n.toLocaleString('en-US'), CX, y + 232, size(f, 46, 18), CHIP.hot, counting, 'center', 500);
      tag(c, 'flashes while you watch', CX, y + 262, CHIP.pale, 0.85 * counting, 'center', fs);
    }
  });
}
