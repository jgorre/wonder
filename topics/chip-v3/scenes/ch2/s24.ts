/**
 * 2.4: a few dozen geniuses, and an army of clerks. Left, about two dozen warm lights, each
 * plainly brilliant, working one at a time. Right, thousands of cool points on a fine lattice:
 * dormant, then every one of them at once. Around each, a ring of the same job being done:
 * the geniuses' fills a notch at a time; the army's closes in a blink.
 *
 * The picture is the approved v1 motion test (docs/style-spike/v1), timed to script v3.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { circle, clamp, ease, hexMix, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, put, sprite, streak, tag } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { onward, plan, size, stage } from '../kit';

export const T24 = plan('2.4', { lead: 0.3, tail: 1.6 });
const TIMES = {
  /** The geniuses start working, one at a time, this far apart. */
  work: 1.0,
  gap: 0.42,
  /** The army appears, dormant, with the second sentence; and fires on "they all work at the same time". */
  dormant: T24.cues[1] - 0.2,
  fire: T24.cues[2] + 3.55,
};

const WARM = { amber: '#FF9E2C', gold: '#FFCB6B', hot: '#FFF2D8' };
const LX = 428;
const RX = 1172;
const CY = 306;
const R = 226;
/** The job: this many notches round each ring. A genius fills one each time it works. */
const NOTCHES = 96;

/** The geniuses: about two dozen lights in a loose constellation, and the order they work in. */
const GENIUSES = (() => {
  const rand = prng(11);
  const stars: { x: number; y: number; s: number; turn: number; wake: number; ph: number }[] = [];
  for (let tries = 0; stars.length < 24 && tries < 6000; tries++) {
    const a = rand() * TAU;
    const d = Math.sqrt(rand()) * (R - 30);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d * 0.94;
    if (stars.some((q) => Math.hypot(q.x - x, q.y - y) < 62)) continue;
    stars.push({ x, y, s: 0.42 + rand() * 0.2, turn: 0, wake: rand(), ph: rand() * 6.28 });
  }
  // the order they work in jumps about: one mind at a time, never a sweep
  const order = stars.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((star, turn) => (stars[star].turn = turn));
  return stars;
})();

/** The army: thousands of points on a fine lattice, filling a disc. */
const CLERKS = (() => {
  const rand = prng(24);
  // (whole numbers, so the lattice sits cleanly on the pixels and does not shimmer)
  const STEP = 8;
  const ROW = 7;
  const pts: number[] = [];
  for (let j = -Math.ceil(R / ROW); j <= R / ROW; j++)
    for (let i = -Math.ceil(R / STEP) - 1; i <= R / STEP + 1; i++) {
      const x = i * STEP + (j & 1 ? STEP / 2 : 0);
      const y = j * ROW;
      const d = Math.hypot(x, y) / R;
      if (d > 1) continue;
      // an even field that thins only at the very rim; no two clerks quite as bright
      const b = (0.74 + rand() * 0.26) * Math.min(1, (1 - d) / 0.07);
      pts.push(x, y, d, b, rand());
    }
  return { pts: new Float32Array(pts), n: pts.length / 5 };
})();
const LEVELS = 5;
/** The waves of work: which way they roll, how far apart the crests are, and how often one passes. */
const WAVE = { dir: [0.94, 0.342], angle: Math.atan2(0.342, 0.94), length: 300, every: 1.5 };
/**
 * The shot's clock runs on while it waits: the geniuses go on working one at a time (and their
 * ring goes on filling, a notch for each), and the army's waves go on rolling.
 */
const clock = onward();

/** The ring of work round a group: `done` of it finished, 0..1, from the top, clockwise. */
function job(c: Ctx, x: number, done: number, color: string, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  c.lineCap = 'butt';
  c.strokeStyle = rgba(CHIP.line, 0.3);
  c.lineWidth = 5;
  c.setLineDash([2.2, (TAU * (R + 30)) / NOTCHES - 2.2]);
  circle(c, x, CY, R + 30);
  c.stroke();
  if (done > 0) {
    c.strokeStyle = rgba(color, 0.95);
    c.beginPath();
    c.arc(x, CY, R + 30, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(done));
    c.stroke();
  }
  c.restore();
}

export function paint24(c: Ctx, f: Frame) {
  const { k } = f;
  const t = clock(f);
  const tf = t - TIMES.fire;
  /** How far the army has caught fire, as a whole. */
  const blaze = seg(tf, 0, 1.1, ease.out);

  // the dial: low while the geniuses work, up for the blaze
  stage(c, f, { intensity: lerp(0.3, 0.5, seg(tf, 0, 1.6, ease.io)), glow: 0.15 + 0.85 * blaze, bloom: 0.5 }, () => {
    // Right: the army. Thousands of tiny cool points. Dormant, then every one of them at once.
    const dormant = seg(t, TIMES.dormant, TIMES.dormant + 0.9, ease.out);
    if (dormant > 0) {
      const pad = 12;
      const dim = sprite('v3-clerks-dim', k, [RX - R - pad, CY - R - pad, (R + pad) * 2, (R + pad) * 2], (g) => {
        g.fillStyle = rgba(CHIP.line, 0.5);
        g.beginPath();
        for (let i = 0; i < CLERKS.n; i++) g.rect(RX + CLERKS.pts[i * 5] - 0.8, CY + CLERKS.pts[i * 5 + 1] - 0.8, 1.6, 1.6);
        g.fill();
      });
      c.save();
      c.globalAlpha = dormant * (1 - 0.6 * blaze);
      put(c, dim);
      c.restore();
      // "simple multiplication and addition": before the order comes, one clerk or another stirs
      if (tf < 0.3) {
        const stir = seg(t, T24.cues[2] - 0.2, T24.cues[2] + 0.6) * (1 - seg(tf, -0.2, 0.3));
        for (let n = 0; n < 9 && stir > 0; n++) {
          const beat = (t * 0.9 + n * 0.37) % 1;
          const i = (Math.floor(t * 0.9 + n * 0.37) * 131 + n * 977) % CLERKS.n;
          const v = Math.sin(Math.PI * beat) ** 2 * stir;
          glow(c, RX + CLERKS.pts[i * 5], CY + CLERKS.pts[i * 5 + 1], 12, CHIP.pale, 0.8 * v);
        }
      }
    }
    if (tf > 0) {
      // the light of the whole field: each clerk's own small halo, painted once
      const pad = 40;
      const halo = sprite('v3-clerks-halo', k, [RX - R - pad, CY - R - pad, (R + pad) * 2, (R + pad) * 2], (g) => {
        for (let i = 0; i < CLERKS.n; i++) {
          const [x, y, , b, r] = CLERKS.pts.subarray(i * 5, i * 5 + 5);
          glow(g, RX + x, CY + y, 10, r < 0.5 ? CHIP.blue : CHIP.violet, 0.15 * b);
        }
      });
      haze(c, RX, CY, R * 2.2, R * 2.2, CHIP.blue, 0.13 * blaze);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = blaze;
      put(c, halo);
      c.restore();

      // Every clerk, every frame. It catches from the middle outwards in a third of a second, then
      // work rolls across the field in waves: a crest of white, and never a dark trough.
      const paths: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
      const P = CLERKS.pts;
      for (let i = 0; i < CLERKS.n; i++) {
        const x = P[i * 5];
        const y = P[i * 5 + 1];
        const since = tf - P[i * 5 + 2] * 0.34 - P[i * 5 + 4] * 0.14;
        if (since <= 0) continue;
        const on = since > 0.3 ? 1 : ease.out(since / 0.3);
        const crest = (0.5 + 0.5 * Math.cos(6.2832 * ((x * WAVE.dir[0] + y * WAVE.dir[1]) / WAVE.length - tf / WAVE.every))) ** 2;
        // the first instant overshoots, like a filament
        const strike = since < 0.9 ? 0.5 * (1 - since / 0.9) ** 2 : 0;
        const lit = on * P[i * 5 + 3] * Math.min(1, 0.36 + 0.64 * crest + strike);
        const level = Math.min(LEVELS - 1, Math.floor(lit * LEVELS));
        const side = 1.7 + 0.32 * level;
        paths[level].rect(RX + x - side / 2, CY + y - side / 2, side, side);
      }
      paths.forEach((path, level) => {
        const u = (level + 0.5) / LEVELS;
        c.fillStyle = rgba(hexMix(CHIP.pale, '#FFFFFF', u, LEVELS), Math.min(1, 0.45 + 0.75 * u));
        c.fill(path);
      });
      // it catches: a burst of light that opens from the middle and is gone in a second
      const burst = seg(tf, 0, 1.1, ease.out);
      haze(c, RX, CY, R * (0.25 + 0.95 * burst), R * (0.25 + 0.95 * burst), CHIP.pale, 0.42 * (1 - burst) ** 1.5);
      // the crest of each wave glows: a soft bar of light lying along it, as long as the field is wide there
      const rolling = seg(tf, 0.5, 1.5, ease.io);
      for (let n = -2; n <= 2; n++) {
        const along = (n + ((tf / WAVE.every) % 1)) * WAVE.length;
        const chord = Math.sqrt(Math.max(0, R * R - along * along));
        if (chord < 30) continue;
        c.save();
        c.translate(RX + along * WAVE.dir[0], CY + along * WAVE.dir[1]);
        c.rotate(WAVE.angle);
        haze(c, 0, 0, WAVE.length * 0.42, chord * 1.02, CHIP.blue, 0.17 * rolling * (chord / R));
        haze(c, 0, 0, WAVE.length * 0.2, chord * 0.96, CHIP.pale, 0.1 * rolling * (chord / R));
        c.restore();
      }
    }

    // Left: the geniuses. Each one plainly brilliant, and only one of them working at a time.
    const cycle = GENIUSES.length * TIMES.gap;
    for (const g of GENIUSES) {
      const awake = seg(t, 0.15 + g.wake * 0.7, 0.9 + g.wake * 0.7, ease.out);
      if (awake <= 0) continue;
      // time since this one's turn last came round
      const first = TIMES.work + g.turn * TIMES.gap;
      const dt = t < first ? -1 : (t - first) % cycle;
      const beat = dt < 0 ? 0 : dt < 0.16 ? ease.out(dt / 0.16) : 1 - ease.io(clamp((dt - 0.16) / 0.85));
      const e = awake * (0.62 + 0.03 * Math.sin(f.film * 0.9 + g.ph) + 0.7 * beat);
      const s = g.s * (0.7 + 0.3 * awake);
      const x = LX + g.x;
      const y = CY + g.y;
      glow(c, x, y, 150 * s * (0.85 + 0.35 * beat), WARM.amber, 0.34 * e);
      glow(c, x, y, 74 * s, WARM.gold, 0.8 * e);
      glow(c, x, y, 34 * s * (0.9 + 0.3 * beat), WARM.hot, e);
      streak(c, x, y, 118 * s * (0.75 + 0.75 * beat), 4.2, WARM.hot, 0.7 * e);
      streak(c, x, y, 3.4, 78 * s * (0.75 + 0.75 * beat), WARM.hot, 0.45 * e);
      c.fillStyle = rgba('#FFFFFF', Math.min(1, awake * 1.4));
      circle(c, x, y, 7.5 * s * (0.9 + 0.25 * beat));
      c.fill();
    }

    // the same job, round each: a notch for every piece of work done
    const steps = Math.max(0, Math.floor((t - TIMES.work) / TIMES.gap) + 1);
    job(c, LX, steps / NOTCHES, WARM.gold, seg(t, 0.6, 1.4));
    job(c, RX, seg(tf, 0.05, 0.5, ease.out), '#FFFFFF', dormant);

    const fs = size(f, 14, 10.5);
    tag(c, 'A regular processor', LX, 606, '#E7C58E', 0.9 * seg(t, 0.5, 1.2), 'center', fs);
    tag(c, 'An AI chip', RX, 606, CHIP.pale, 0.95 * seg(t, TIMES.dormant + 0.3, TIMES.dormant + 1), 'center', fs);
  });
}
