/**
 * volcanoes: the sideways blast. A wide fan of light out of the gap where the side was, and
 * in it shards that leave white-hot and go dark as they cool: the dark ash. Drawn about the
 * vent (0, 0), heading right.
 *
 * No harmful flashing: the light comes up once, over most of a second, and stays. Nothing in
 * it flickers; the fan only breathes, slowly.
 */
import { clamp, ease, lerp, prng, rgba, seg, type Ctx } from '../../../src/engine/draw';
import { glow, streak } from '../../../src/engine/house-kit';
import { heat, V } from '../look';

/** The fan: from this angle (up and to the right) to this one (just under level). */
const UP = -0.62;
const DOWN = 0.24;

const RAYS = (() => {
  const rand = prng(41);
  return Array.from({ length: 22 }, (_, i) => ({
    angle: lerp(UP, DOWN, (i + 0.2 + 0.6 * rand()) / 22),
    len: 0.5 + 0.5 * rand(),
    wide: 9 + 16 * rand(),
    beat: rand() * 6.283,
    gold: rand() < 0.45,
  }));
})();

const SHARDS = (() => {
  const rand = prng(42);
  return Array.from({ length: 1400 }, () => {
    // (more of them along the middle of the fan than at its edges)
    const k = (rand() + rand() + rand()) / 3;
    return {
      angle: lerp(UP - 0.06, DOWN + 0.04, k),
      reach: 260 + 720 * rand() ** 0.8,
      every: 2.4 + 2.2 * rand(),
      phase: rand(),
      size: 2 + 3.6 * rand() ** 2,
      turn: rand() * 6.283,
    };
  });
})();

/** The cooling of a shard, in steps: white, gold, orange, red, and then the dark of ash. */
const COOL = [heat(1), heat(0.86), heat(0.68), heat(0.45), heat(0.24), V.hi];

/**
 * Paint the blast. `since` is seconds since it began (below 0: nothing); `clock` keeps the
 * shards coming for as long as the shot is on screen; `px` as for the mountain.
 */
export function blast(c: Ctx, since: number, clock: number, px = 1, strength = 1) {
  if (since <= 0) return;
  // one slow bloom, up over 0.9 s, easing back to a steady burn
  const bright = strength * seg(since, 0, 0.9, ease.io) * lerp(1, 0.78, seg(since, 1.2, 3.4, ease.io));
  const grown = seg(since, 0, 2.6, ease.out);
  const R = 130 + 760 * grown;

  // the fan of light
  for (const r of RAYS) {
    const len = R * r.len;
    const breathe = 0.86 + 0.14 * Math.sin(clock * 0.9 + r.beat);
    const x = Math.cos(r.angle) * len * 0.46;
    const y = Math.sin(r.angle) * len * 0.46;
    streak(c, x, y, len * 0.6, r.wide * (0.6 + 0.4 * grown), r.gold ? V.pale : V.halo, 0.42 * bright * breathe, r.angle);
  }
  // its body: a wedge of heat, soft at both edges
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const inset = i * 0.075;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.95);
    g.addColorStop(0, rgba(V.pale, 0.16 * bright));
    g.addColorStop(0.35, rgba(V.halo, 0.1 * bright));
    g.addColorStop(1, rgba(V.halo, 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, R * 0.95, UP + inset, DOWN - inset * 0.6);
    c.closePath();
    c.fill();
  }
  c.restore();
  glow(c, 0, 0, 420 * (0.4 + 0.6 * grown), V.halo, 0.5 * bright);
  glow(c, 20, -4, 190 * (0.5 + 0.5 * grown), V.pale, 0.6 * bright);
  streak(c, -16, 2, 84, 46, V.hot, 0.85 * bright);

  // the shards
  const paths = COOL.map(() => new Path2D());
  for (const s of SHARDS) {
    const age = (((clock / s.every + s.phase) % 1) + 1) % 1;
    // (only those that left after the blast began)
    if (age * s.every > since) continue;
    const far = 1 - (1 - age) ** 2.2;
    const d = s.reach * far;
    const x = Math.cos(s.angle) * d;
    const y = Math.sin(s.angle) * d + 90 * age * age;
    const level = Math.min(COOL.length - 1, Math.floor(far * 1.25 * COOL.length));
    const size = (s.size * (0.7 + 0.6 * far) * (1 - seg(age, 0.82, 1))) / Math.sqrt(px);
    if (size < 0.3) continue;
    const a = s.turn + age * 3;
    const p = paths[level];
    p.moveTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
    p.lineTo(x + Math.cos(a + 2.2) * size, y + Math.sin(a + 2.2) * size);
    p.lineTo(x + Math.cos(a + 4.4) * size * 0.8, y + Math.sin(a + 4.4) * size * 0.8);
    p.closePath();
  }
  paths.forEach((p, level) => {
    c.fillStyle = rgba(COOL[level], clamp(strength) * (level === COOL.length - 1 ? 0.75 : 0.95));
    c.fill(p);
  });
}
