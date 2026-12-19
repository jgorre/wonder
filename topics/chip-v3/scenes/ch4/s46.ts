/**
 * 4.6 and 4.7: the moment the film exists for.
 *
 * 4.6. The stream at its true pace: a streak of molten tin, too fast to see as drops. Then
 * time gives way. The streak slows into beads, the camera goes in, and one drop hangs in the
 * dark as large as a planet, a ball of liquid mirror. A needle of laser light finds it and it
 * opens into a disc. A second pulse, a column of light, and the disc is gone: in its place a
 * small star, bright enough to show the chamber round it, with the next drop already on its
 * way. Its light pours out in fine waves. Then time is let go again, and it happens to the
 * next drop, and the next (never more than three flashes a second).
 *
 * 4.7. The same chamber, and the film runs up to its true pace: the drops become a thread,
 * the flashes come closer and count for less, until there is only a steady star. Under it a
 * count runs at the script's rate, 50,000 for every real second the viewer sits there.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, figures, hairline, plan, size, stage, stroke, WARM } from '../kit';
import { nozzle } from './parts';
import { FOCUS, NOZ } from './s45';

export const T46 = plan('4.6', { lead: 0.4, room: [7.4, 3.2, 6.6], tail: 3.4 });
export const T47 = plan('4.7', { lead: 0.5, tail: 4.6 });
const [, S2, S3, S4] = T46.cues;

// ---------------------------------------------------------------- the stream, and time

/** The stream: how far apart the drops are, and how large one is, in the wide view. */
const GAP = 110;
const R = 6.5;
/** How fast it runs (stage units a second): at its true-feeling pace, in slow motion, and "at speed". */
const TRUE = 2400;
const CRAWL = 9;
/** At speed the drops are hit one after another: this far apart in time (2.2 a second; the flash limit is 3). */
const BEAT = 0.45;
const PACE = GAP / BEAT;
/** Time slows, and is let go. */
const SLOW: [number, number] = [3.4, 6.2];
const FAST: [number, number] = [S4 + 2.2, S4 + 3.6];
/** The camera goes in to the focus, and comes back. */
const IN: [number, number] = [3.6, 6.6];
const OUT: [number, number] = [S4 + 1.5, S4 + 3.7];
const CLOSE = 6.5;
/** The two pulses: when each arrives. */
const PRE = S2 + 0.9;
const MAIN = S3 + 1.6;

/** The laser comes in from the upper right. */
const BEAM = (27 * Math.PI) / 180;
const BX = Math.cos(BEAM);
const BY = -Math.sin(BEAM);

const mix = (a: number, b: number, u: number) => Math.exp(lerp(Math.log(a), Math.log(b), u));
/** How fast the stream runs at shot-time t. */
const rate = (t: number) => (t < FAST[0] ? mix(TRUE, CRAWL, seg(t, SLOW[0], SLOW[1], ease.io)) : mix(CRAWL, PACE, seg(t, FAST[0], FAST[1], ease.io)));
const STEP = 0.01;
const LAST = FAST[1] + 0.5;
/** How far the stream has run by shot-time t. */
const RUN: number[] = (() => {
  const out = [0];
  for (let t = 0; t < LAST; t += STEP) out.push(out[out.length - 1] + rate(t + STEP / 2) * STEP);
  return out;
})();
const ran = (t: number) => {
  if (t >= LAST) return RUN[RUN.length - 1] + (t - (RUN.length - 1) * STEP) * PACE;
  const i = clamp(t / STEP, 0, RUN.length - 1.001);
  return lerp(RUN[Math.floor(i)], RUN[Math.floor(i) + 1], i % 1);
};
/** Drop `i` (0 is the one we watch; higher numbers follow it) is here at shot-time t. */
const dropX = (i: number, t: number) => FOCUS.x + ran(t) - ran(MAIN) - i * GAP;
/** When drop `i` reaches the focus. */
const hitAt = (() => {
  const known: number[] = [MAIN];
  return (i: number): number => {
    if (i <= 0) return MAIN;
    if (known[i] !== undefined) return known[i];
    let t = known[i - 1] ?? MAIN;
    if (dropX(i, LAST) < FOCUS.x) t = LAST + (FOCUS.x - dropX(i, LAST)) / PACE;
    else while (dropX(i, t) < FOCUS.x) t += STEP;
    known[i] = t;
    return t;
  };
})();

/** How close the camera is at shot-time t (1 is the wide view). */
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

/** A drop going too fast to be seen as one: a dash of light. */
function dash(c: Ctx, x: number, y: number, r: number, len: number, a: number) {
  if (a <= 0.003) return;
  const tail = c.createLinearGradient(x - len, 0, x, 0);
  tail.addColorStop(0, rgba(WARM.gold, 0));
  tail.addColorStop(0.7, rgba(CHIP.pale, 0.55 * a));
  tail.addColorStop(1, rgba(CHIP.hot, a));
  c.strokeStyle = tail;
  c.lineWidth = r * 1.5;
  c.lineCap = 'round';
  stroke(c, x - len, y, x, y);
  glow(c, x, y, r * 3, WARM.gold, 0.35 * a);
}

// ---------------------------------------------------------------- the light

/** One pulse of the laser on its way in to (x, y): `p` 0 far off, 1 arrived; then `held` 0 to 1 while it pours in and fades. */
function pulse(c: Ctx, x: number, y: number, p: number, held: number, strong: number) {
  if (p <= 0 || held >= 1) return;
  const reach = 1500;
  const len = lerp(110, 520, strong);
  const head = reach * (1 - p);
  const from = p < 1 ? head + len : reach;
  const a = p < 1 ? 1 : 1 - held;
  c.save();
  c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (const [w, col, al] of [[lerp(9, 54, strong), CHIP.violet, 0.22], [lerp(3.4, 22, strong), CHIP.pale, 0.6], [lerp(1.3, 8, strong), CHIP.hot, 1]] as [number, string, number][]) {
    // (on its way in it is a bolt with a tail; once it lands, a beam)
    const g = c.createLinearGradient(x + BX * head, y + BY * head, x + BX * from, y + BY * from);
    g.addColorStop(0, rgba(col, al * a));
    g.addColorStop(1, rgba(col, p < 1 ? 0 : al * a));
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

/**
 * The plasma: a small star. `p` is how hard it burns, `s` how large it stands in the frame,
 * `age` how long since it lit (it throws off a shell of light and the last of the tin).
 */
function star(c: Ctx, x: number, y: number, p: number, s: number, film: number, age = -1) {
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
  if (age < 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // the shell of light it throws off
  for (let j = 0; j < 2; j++) {
    const since = age - j * 0.42;
    if (since <= 0) continue;
    const r = s * (70 + 640 * (1 - Math.exp(-since * 0.5)));
    const a = 0.6 * Math.exp(-since * 0.42) * seg(since, 0, 0.12);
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
    const a = bit.a * Math.exp(-age * 0.3) * seg(age, 0, 0.1) * (0.7 + 0.3 * Math.sin(film * 3 + bit.tw));
    if (a <= 0.01) continue;
    const cx = Math.cos(bit.ang);
    const cy = Math.sin(bit.ang);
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

/** The fire's strength a time `since` after a drop is hit, when they come one after another. */
const burst = (since: number) => (since < 0 ? 0 : since < 0.08 ? since / 0.08 : Math.exp(-(since - 0.08) * 6.2));

// ---------------------------------------------------------------- 4.6

export function paint46(c: Ctx, f: Frame) {
  const t = clock46(f);
  const z = zoomAt(t);
  const near = Math.log(z) / Math.log(CLOSE);
  const sx = (x: number) => FOCUS.x + (x - FOCUS.x) * z;
  const y = FOCUS.y;
  const v = rate(t) * z;

  // the first pulse opens it; the second is the end of it
  const sincePre = t - PRE;
  const flat0 = sincePre < 0 ? 0 : seg(sincePre, 0, 0.85, ease.out) * (1 + 0.16 * Math.exp(-sincePre * 2.6) * Math.sin(sincePre * 13));
  const age = t - MAIN;
  const let_go = seg(t, FAST[0] - 0.3, FAST[0] + 0.9, ease.io);
  const held = age < 0 ? 0 : seg(age, 0, 0.16, ease.out) * lerp(1, 0.84, seg(age, 0.4, 3.2, ease.io)) * (1 - let_go);
  // afterwards, at speed: one after another
  let beat = 0;
  const first = Math.max(1, Math.floor((ran(t) - ran(MAIN)) / GAP) - 1);
  for (let i = first; i <= first + 2; i++) beat = Math.max(beat, burst(t - hitAt(i)));
  const power = Math.max(held, beat);
  const white = age < 0 ? 0 : seg(age, 0, 0.13, ease.out) * (1 - seg(age, 0.13, 1.7, ease.out));
  const euv = seg(t, S4 + 0.15, S4 + 1.1, ease.io) * (1 - seg(t, OUT[0] + 0.4, OUT[1] - 0.2, ease.io));
  const hero = sx(dropX(0, t));
  const struck = sx(dropX(0, PRE));
  const fs = size(f, 14, 10.5);

  stage(c, f, { intensity: lerp(0.3, 0.9, clamp(held * 1.3)), glow: 0.3 + 0.7 * clamp(power), bloom: 0.4 + 0.22 * clamp(held) }, () => {
    chamberRings(c, z, clamp(power));
    if (white > 0) haze(c, FOCUS.x, y, 1500, 1100, CHIP.pale, 0.5 * white);

    // where the tin comes from
    const nx = sx(NOZ.x);
    if (nx > -400 * z) {
      c.save();
      c.translate(nx, y);
      c.scale(z, z);
      nozzle(c);
      c.restore();
    }

    // the laser: a line it will come down, then the pulse itself
    const aim = during(t, PRE - 1.5, MAIN + 0.3, 0.8, 0.5);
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
      line(struck, aim * (1 - seg(t, PRE + 0.2, PRE + 1)));
      line(FOCUS.x, aim * seg(t, PRE + 0.9, PRE + 2));
      c.restore();
    }
    pulse(c, struck + BX * R * z, y + BY * R * z, seg(t, PRE - 0.5, PRE), seg(t, PRE, PRE + 0.35), 0);
    pulse(c, FOCUS.x, y, seg(t, MAIN - 0.55, MAIN), seg(t, MAIN + 0.25, MAIN + 1.1), 1);

    // the stream
    const len = v / 34;
    const blur = seg(len, R * z * 1.6, R * z * 5);
    const from = Math.floor((ran(t) - ran(MAIN) - (1700 - FOCUS.x) / z) / GAP) - 1;
    const to = Math.ceil((ran(t) - ran(MAIN) + (FOCUS.x - NOZ.x)) / GAP);
    for (let i = from; i <= to; i++) {
      const wx = dropX(i, t);
      if (wx < NOZ.x - 2) continue;
      if (i >= 0 && t >= hitAt(i)) continue;
      const x = sx(wx);
      if (x < -200 || x > 1800) continue;
      const a = clamp((wx - NOZ.x) / 24);
      if (blur > 0) dash(c, x, y, R * z, len, a * blur);
      if (blur < 1) {
        // (at speed each drop is opened just before it arrives)
        const flat = i === 0 ? flat0 : i > 0 ? seg(wx, FOCUS.x - 44, FOCUS.x - 12, ease.io) : 0;
        const lit = i === 0 ? during(t, PRE - 0.03, PRE + 0.9, 0.05, 0.7) + seg(t, MAIN - 0.3, MAIN) : 0;
        drop(c, x, y, R * z, { flat, lit, sun: x < FOCUS.x ? 0.85 * clamp(power) * clamp(1.3 - (FOCUS.x - x) / 900) : 0, a: a * (1 - blur), wobble: 0.022 * Math.sin(f.film * 3.1 + i * 2.4) * near });
      }
    }
    // where the first pulse lands: a spark, and a breath of tin thrown back along the beam
    if (sincePre > -0.03 && sincePre < 2.2) {
      const px = hero + BX * R * z * lerp(1, 0.6, clamp(flat0));
      const py = y + BY * R * z * lerp(1, 0.6, clamp(flat0));
      const flash = during(t, PRE - 0.03, PRE + 0.7, 0.05, 0.6);
      glow(c, px, py, 150, CHIP.pale, 0.5 * flash);
      glow(c, px, py, 60, '#FFFFFF', 0.95 * flash);
      streak(c, px, py, 210, 2.4, CHIP.hot, 0.7 * flash, -BEAM + Math.PI / 2);
      const rand = prng(8);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 22; k++) {
        const ang = -BEAM + (rand() - 0.5) * 1.5;
        const d = (40 + rand() * 150) * (1 - Math.exp(-sincePre * 1.6));
        const a = (0.4 + 0.6 * rand()) * Math.exp(-sincePre * 1.7) * seg(sincePre, 0, 0.06);
        c.fillStyle = rgba(rand() < 0.4 ? WARM.gold : CHIP.hot, a);
        c.beginPath();
        c.arc(px + Math.cos(ang) * d, py + Math.sin(ang) * d, 0.9 + rand() * 1.3, 0, TAU);
        c.fill();
      }
      c.restore();
    }
    // at speed, each pulse is a flicker down the beam
    if (t > FAST[0]) {
      for (let i = first; i <= first + 2; i++) {
        const a = during(t, hitAt(i) - 0.14, hitAt(i) + 0.12, 0.1, 0.12);
        if (a > 0) streak(c, FOCUS.x + BX * 330 * z, y + BY * 330 * z, 330 * z, 2.6, CHIP.pale, 0.6 * a, -BEAM);
      }
    }

    waves(c, FOCUS.x, y, euv * clamp(held * 1.6), f.film, lerp(0.5, 1, near));
    star(c, FOCUS.x, y, power, lerp(0.5, 1, near), f.film, t < FAST[0] + 0.9 ? age : -1);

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
    tag(c, 'slow motion', CX, 64, CHIP.pale, 0.75 * seg(t, SLOW[0] + 1.2, SLOW[1], ease.io), 'center', fs);
    tag(c, 'extreme ultraviolet light', FOCUS.x, y + 262, CHIP.hot, 0.9 * euv, 'center', fs);
  });
}

// ---------------------------------------------------------------- 4.7

/** The film runs up to its true pace over this stretch; the count starts when the number is said. */
const RUSH: [number, number] = [0.5, 3.3];
const COUNT_FROM = 1.5;
const PER_SECOND = 50000;
/** How far the stream has run by 4.7's time t, as its pace climbs from 4.6's to the true one. */
const RUN47: number[] = (() => {
  const out = [0];
  for (let t = 0; t < RUSH[1]; t += STEP) out.push(out[out.length - 1] + mix(PACE, TRUE, seg(t + STEP / 2, RUSH[0], RUSH[1], ease.io)) * STEP);
  return out;
})();
const ran47 = (t: number) => {
  if (t >= RUSH[1]) return RUN47[RUN47.length - 1] + (t - RUSH[1]) * TRUE;
  const i = clamp(t / STEP, 0, RUN47.length - 1.001);
  return lerp(RUN47[Math.floor(i)], RUN47[Math.floor(i) + 1], i % 1);
};

export function paint47(c: Ctx, f: Frame) {
  const t = clock47(f);
  const y = FOCUS.y;
  // the flashes keep their beat (never faster), and count for less and less, until the light is steady
  const steady = seg(t, RUSH[0] + 0.2, RUSH[1], ease.io);
  const beat = burst(((t % BEAT) + BEAT) % BEAT);
  const power = lerp(beat, 0.86 + 0.02 * Math.sin(f.film * 2.3), steady);
  const v = mix(PACE, TRUE, seg(t, RUSH[0], RUSH[1], ease.io));
  const len = v / 34;
  const blur = seg(len, R * 1.6, R * 5);
  const thread = seg(t, RUSH[1] - 1.1, RUSH[1] + 0.3, ease.io);
  const fs = size(f, 14, 10.5);

  stage(c, f, { intensity: lerp(0.3, 0.75, steady), glow: 0.3 + 0.7 * power, bloom: 0.4 + 0.15 * steady }, () => {
    chamberRings(c, 1, clamp(power));
    c.save();
    c.translate(NOZ.x, y);
    nozzle(c);
    c.restore();

    // the laser: flickers, then a beam that never goes out
    c.save();
    c.globalCompositeOperation = 'lighter';
    const flick = during(((t + 0.14) % BEAT + BEAT) % BEAT, 0, 0.26, 0.1, 0.12) * (1 - steady);
    const beam = Math.max(flick * 0.6, 0.55 * steady);
    streak(c, FOCUS.x + BX * 330, y + BY * 330, 330, lerp(2.6, 3.6, steady), CHIP.pale, beam, -BEAM);
    streak(c, FOCUS.x + BX * 640, y + BY * 640, 640, 1.4, CHIP.line, 0.5 * steady, -BEAM);
    c.restore();

    // the stream: drops, then dashes, then one thread of molten light
    const far = ran47(t);
    if (thread < 1) {
      for (let wx = FOCUS.x - (((far % GAP) + GAP) % GAP); wx > NOZ.x; wx -= GAP) {
        const a = clamp((wx - NOZ.x) / 24) * (1 - thread);
        if (blur > 0) dash(c, wx, y, R, len, a * blur);
        if (blur < 1) drop(c, wx, y, R, { flat: seg(wx, FOCUS.x - 44, FOCUS.x - 12, ease.io), a: a * (1 - blur) });
      }
    }
    if (thread > 0) {
      const run = c.createLinearGradient(NOZ.x, 0, FOCUS.x, 0);
      run.addColorStop(0, rgba(WARM.gold, 0.9 * thread));
      run.addColorStop(0.7, rgba(CHIP.hot, 0.85 * thread));
      run.addColorStop(1, rgba(CHIP.hot, 0));
      c.strokeStyle = run;
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      stroke(c, NOZ.x, y, FOCUS.x - 20, y);
      streak(c, (NOZ.x + FOCUS.x) / 2, y, 300, 5, WARM.gold, 0.4 * thread);
      // (it shivers: the only sign that it is not one thing but fifty thousand a second)
      const shimmer = prng(Math.floor(f.film * 30));
      for (let k = 0; k < 9; k++) glow(c, lerp(NOZ.x + 30, FOCUS.x - 60, shimmer()), y, 7, CHIP.hot, 0.5 * thread * shimmer());
    }

    waves(c, FOCUS.x, y, 0.8 * steady, f.film, 0.62);
    star(c, FOCUS.x, y, power, 0.46 + 0.1 * steady, f.film);

    // the number, and what it comes to while you sit here
    const shown = seg(t, 1.2, 2.0, ease.out);
    figures(c, '50,000', CX, 118, size(f, 88, 28), CHIP.ink, shown, 'center', 500);
    tag(c, 'times every second', CX, 154, CHIP.pale, 0.85 * shown, 'center', fs);
    tag(c, 'slow motion', 1360, 64, CHIP.pale, 0.75 * (1 - seg(t, RUSH[0], RUSH[0] + 1.2, ease.io)), 'center', fs);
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
