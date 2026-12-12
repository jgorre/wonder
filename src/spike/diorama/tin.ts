/** Diorama 4.5: the light source as a tabletop machine. Clay drops, a painted beam, a soft sun. */
import { bump, clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../canvas';
import { bloomAt, dropOffsets, flatAt, mainPulseAt, plasmaAt, prePulseAt, ringAges, streamAt, TIN, tinWide, TRAIN } from '../shots';
import type { Painter } from '../types';
import { backdrop, ball, box, cylinder, D, disc, fog, pool, pt, tag, tooth, type Iso } from './kit';

const CLOSE = 5.2;
const ZD = 46; // how high above the chamber floor the drops fly
const TINC = '#E4E8FF';

/** A beam from far up the y axis down to a point: a rounded stripe of paint with a pale core. */
function beam(c: Ctx, iso: Iso, x: number, w: number, a: number, color: string) {
  if (a <= 0.02) return;
  const [x1, y1] = pt(iso, x, 0, ZD);
  const [x2, y2] = pt(iso, x, -Math.min(2600 / iso.s, 360), ZD);
  c.save();
  c.lineCap = 'round';
  c.globalAlpha *= clamp(a * 1.6);
  c.strokeStyle = rgba(color, 0.35);
  c.lineWidth = w * 3.4;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w * 1.7;
  c.stroke();
  c.strokeStyle = '#FFF8E8';
  c.lineWidth = w * 0.7;
  c.stroke();
  c.restore();
}

export const tin: Painter = (c, env) => {
  const t = env.t;
  const wide = tinWide(t);
  const s = lerp(CLOSE, 1, wide);
  const plasma = plasmaAt(t);
  const bloom = bloomAt(t);
  const pre = prePulseAt(t);
  const main = mainPulseAt(t);
  const steady = t >= TRAIN[0] ? seg(t, TRAIN[0], TRAIN[0] + 1.2) : 0;
  const flat = flatAt(t);
  const iso: Iso = { ox: 800, oy: 322 + ZD * s, s }; // the focus, at drop height, sits at (800, 322)
  const r = 7.5 * s;

  backdrop(c, env, bloom * 0.55);

  // ---- the chamber floor: a wide dish with grooves
  const [fx, fy] = pt(iso, 0, 0, 0);
  pool(c, fx, fy + 44 * s, 760 * s, 440 * s, D.shade, 0.34);
  cylinder(c, iso, 0, 0, -26, 500, 26, D.table);
  disc(c, iso, 0, 0, 0, 470, '#7C86F0');
  for (const [rad, w] of [[410, 5], [300, 3], [190, 5], [86, 3]]) {
    c.beginPath();
    c.ellipse(fx, fy, rad * 1.2247 * s, rad * 0.7071 * s, 0, 0, TAU);
    c.strokeStyle = rgba('#A9B1FF', 0.55);
    c.lineWidth = Math.max(1.5, w * s * 0.5);
    c.stroke();
  }
  // light the plasma throws on the floor, and rings rolling out across it
  if (plasma > 0) {
    const k = lerp(1, 0.62, wide);
    pool(c, fx, fy, 900 * k * (0.5 + 0.5 * plasma), 520 * k * (0.5 + 0.5 * plasma), '#FFF1BF', 0.85 * plasma);
    for (const age of ringAges(t)) {
      const u = age / 2.6;
      const R = (60 + 880 * ease.quadOut(u)) * k;
      c.beginPath();
      c.ellipse(fx, fy, R * 1.2247, R * 0.7071, 0, 0, TAU);
      c.strokeStyle = rgba('#FFF8E0', 0.9 * (1 - u) ** 1.5);
      c.lineWidth = lerp(16, 3, u);
      c.stroke();
    }
  }

  // ---- the machine around it, in the wide view (back to front)
  const hardware = wide > 0.02;
  if (hardware) {
    // the laser head, far up the y axis
    box(c, iso, -70, -640, 0, 140, 290, ZD - 30, D.slate, 6);
    box(c, iso, -52, -620, ZD - 30, 104, 250, 62, D.cream, 8);
    box(c, iso, -34, -370, ZD - 18, 68, 16, 38, D.coral, 5);
  }
  if (t < TIN.ignite + 2) beam(c, iso, 0, 9, main, D.coral);
  beam(c, iso, 0, lerp(5, 3, wide), steady * 0.9, D.coral);

  // ---- drops, far ones first; the plasma sits in the middle of the stream
  const range = 1000 / s;
  const speed = streamAt(t + 0.01) - streamAt(t - 0.01);
  const drops = dropOffsets(t, range)
    .filter((d) => !(d.index <= 0 && t >= TIN.ignite && d.x >= 0))
    .sort((a, b) => a.x - b.x);
  let heroX = 0;
  const lightDir = plasma > 0.1 ? 1 : 0;
  const drawDrop = (d: { x: number; hero: boolean }) => {
    const [sx, sy] = pt(iso, d.x, 0, ZD);
    const [gx, gy] = pt(iso, d.x + lightDir * Math.sign(d.x) * 30, 0, 0);
    if (d.hero) heroX = d.x;
    const f = d.hero ? flat : 0;
    pool(c, gx, gy, r * (1.7 + f), r * (0.95 + f * 0.5), D.shade, 0.5);
    const tail = Math.min(46, speed * 50 * 0.9) * s;
    if (tail > 9) {
      // a soft smear behind a fast drop
      const dx = -0.866 * tail;
      const dy = -0.5 * tail;
      c.strokeStyle = rgba(TINC, 0.35);
      c.lineCap = 'round';
      c.lineWidth = r * 1.5;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + dx, sy + dy);
      c.stroke();
    }
    // the laser arrives along the y axis, so the pancake turns its face that way
    ball(c, sx, sy, r, TINC, 1 - 0.7 * f, 1 + 1.75 * f, -Math.PI / 6 * f);
  };
  for (const d of drops) if (d.x < 0) drawDrop(d);

  if (plasma > 0) {
    const k = lerp(1, 0.62, wide);
    const P = 0.45 + 0.55 * plasma;
    const [px, py] = pt(iso, 0, 0, ZD);
    // a soft sun: lobed layers of matte colour, slowly turning
    const blob = (rad: number, lobes: number, amp: number, spin: number, fill: string) => {
      c.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * TAU;
        const rr = rad * (1 + amp * Math.sin(a * lobes + spin));
        c.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    pool(c, px, py, 620 * k * P, 620 * k * P, '#FFE9A6', 0.75 * plasma);
    blob(300 * k * P, 9, 0.07, t * 0.5, rgba(D.coral, 0.9));
    blob(236 * k * P, 7, 0.08, -t * 0.7, '#FFA765');
    blob(176 * k * P, 6, 0.07, t * 0.9, D.butter);
    blob(116 * k * P, 5, 0.06, -t * 1.1, '#FFEFB5');
    blob(62 * k * P, 4, 0.05, t * 1.3, '#FFFDF4');
    // puffs thrown out by the blast
    const age = t - TIN.ignite;
    if (age < 2.4) {
      const rand = prng(451);
      for (let i = 0; i < 26; i++) {
        const a = rand() * TAU;
        const v = (240 + rand() * 520) * k;
        const u = clamp(age / (1 + rand() * 1.4));
        const dd = v * ease.quadOut(u);
        const size = (9 + rand() * 16) * (1 - u);
        ball(c, px + Math.cos(a) * dd, py + Math.sin(a) * dd * 0.8, size, i % 3 ? D.butter : D.cream);
      }
    }
  }
  for (const d of drops) if (d.x >= 0) drawDrop(d);

  // the first, gentle pulse: a thin beam and a little splash on the drop
  if (pre > 0.02) {
    beam(c, iso, heroX, 3.4, pre, D.butter);
    const [hx, hy] = pt(iso, heroX, -6, ZD);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 6 + (i - 3) * 0.42;
      ball(c, hx + Math.cos(a) * (18 + 60 * (1 - pre)), hy + Math.sin(a) * (18 + 60 * (1 - pre)), 7 * pre, D.butter);
    }
  }

  if (hardware) {
    // the nozzle, up the x axis: the drops come out of it
    const nx = -420;
    box(c, iso, nx - 330, -60, 0, 300, 120, ZD - 34, D.slate, 6);
    box(c, iso, nx - 320, -44, ZD - 34, 250, 88, 68, D.cream, 8);
    box(c, iso, nx - 70, -22, ZD - 16, 44, 44, 32, D.coral, 5);
    box(c, iso, nx - 26, -8, ZD - 6, 22, 16, 12, D.butter, 3);
  }

  // ---- labels
  const [hsx, hsy] = pt(iso, heroX, 0, ZD);
  tag(c, 'tin drop', hsx, hsy - r * (1 + 1.75 * flat) - 44, bump(t, 2.9, 3.4, 4.5) * (1 - wide));
  const [lx, ly] = pt(iso, heroX, -72, ZD);
  tag(c, 'laser', lx + 78, ly + 34, bump(t, TIN.prePulse, TIN.prePulse + 0.3, 6.4));
  const [mx, my] = pt(iso, 0, -84, ZD);
  tag(c, 'second, stronger blast', mx + 190, my + 40, bump(t, TIN.mainPulse, TIN.mainPulse + 0.25, 10));
  tag(c, 'plasma', 800, 62, bump(t, TIN.ignite + 0.9, TIN.ignite + 1.4, TIN.swell + 1.6), D.indigo, D.cream);

  fog(c);
  tooth(c, env);
};
