/**
 * Diorama 4.5: the light source as a tabletop machine. Clay drops, a painted beam, a soft sun.
 *
 * There are two versions. `tin` is pure Diorama: the plasma is matte paint, like everything
 * else. `tinLight` is the test of whether Diorama can do awe: the same models from the same
 * angle, but for this one moment the room goes dark and the plasma is real light (Lumen's
 * way of drawing light, borrowed), so the model is lit by the thing it is showing.
 */
import { glow, haze, streak } from '../lumen/kit';
import { bump, clamp, ease, H, lerp, prng, rgba, seg, TAU, W, type Ctx } from '../canvas';
import { bloomAt, dropOffsets, flatAt, mainPulseAt, plasmaAt, prePulseAt, ringAges, streamAt, TIN, tinWide, TRAIN } from '../shots';
import type { Painter } from '../types';
import { backdrop, ball, blend, box, cylinder, D, disc, fog, pool, pt, tag, tooth, type Iso } from './kit';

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

/** How dark the room is, 0..1: the lights go down just before the second blast and stay down. */
const nightAt = (t: number) => 0.9 * seg(t, TIN.mainPulse - 0.9, TIN.mainPulse - 0.05, ease.io);

const paintTin = (light: boolean): Painter => (c, env) => {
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

  const night = light ? nightAt(t) : 0;
  backdrop(c, env, light ? 0 : bloom * 0.55);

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
  if (plasma > 0 && !light) {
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

  if (plasma > 0 && !light) {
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

  // ---- the light version: the room goes dark, and everything bright from here on is light
  if (light) {
    if (night > 0.004) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = rgba('#1E1760', night);
      c.fillRect(0, 0, W, H);
      c.restore();
    }
    // the haze under the words goes on first here, so the light can spill across it
    fog(c, 548, 690, blend('#5A67E2', '#201A5C', night));
    const k = lerp(1, 0.62, wide);
    const [px, py] = pt(iso, 0, 0, ZD);
    // the laser is light too: a hot line down the y axis
    const shot = Math.max(t < TIN.ignite + 2 ? main : 0, steady * 0.55);
    if (shot > 0.02) {
      const [x2, y2] = pt(iso, 0, -Math.min(2600 / s, 360), ZD);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      for (const [w, col, a] of [[26, '#FF6A4A', 0.16], [10, '#FF8A70', 0.5], [3.4, '#FFF3E2', 0.95]] as const) {
        c.strokeStyle = rgba(col, a * clamp(shot * 1.5));
        c.lineWidth = w * lerp(1, 0.6, wide);
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(x2, y2);
        c.stroke();
      }
      c.restore();
    }
    if (plasma > 0) {
      // Light on a dark room is far more contrast than paint on a bright one. Once the blasts
      // come in a train, the body of light holds steady and only its heart and the laser beat,
      // so the picture never pulses faster than is safe.
      const calm = seg(t, TIN.speedFrom - 0.6, TIN.speedFrom + 0.4, ease.io);
      const beat = plasma;
      const body = lerp(beat, Math.max(beat, 0.94), calm);
      const P = 0.45 + 0.55 * body;
      // what it throws on the floor: a pool of light, the grooves catching it, rings rolling out
      haze(c, fx, fy, 980 * k * P, 540 * k * P, '#FF8A4A', 0.42 * body);
      haze(c, fx, fy, 520 * k * P, 290 * k * P, '#FFD9A0', 0.4 * body);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [rad, w] of [[410, 5], [300, 3], [190, 5], [86, 3]]) {
        c.beginPath();
        c.ellipse(fx, fy, rad * 1.2247 * s, rad * 0.7071 * s, 0, 0, TAU);
        c.strokeStyle = rgba('#FFD9A0', 0.6 * body * (160 / (160 + rad)));
        c.lineWidth = Math.max(1.5, w * s * 0.5);
        c.stroke();
      }
      for (const age of ringAges(t)) {
        const u = age / 2.6;
        const R = (60 + 880 * ease.quadOut(u)) * k;
        c.beginPath();
        c.ellipse(fx, fy, R * 1.2247, R * 0.7071, 0, 0, TAU);
        c.strokeStyle = rgba('#FFE9C4', lerp(0.7, 0.16, calm) * (1 - u) ** 1.6);
        c.lineWidth = lerp(14, 2, u) * lerp(1, 2.4, calm);
        c.stroke();
      }
      c.restore();
      // a halo first, so the sun's own shapes sit on top of their light
      glow(c, px, py, 760 * k * P, '#FF6A3E', 0.5 * body);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI + t * 0.06 + (i % 2) * 0.13;
        streak(c, px, py, (700 + (i % 3) * 170) * k * P, 13 + (i % 2) * 8, '#FFA860', 0.2 * body, a);
      }
      // the plasma itself is still Diorama's lobed sun, in the same matte layers...
      const lobe = (rad: number, lobes: number, amp: number, spin: number, fill: string) => {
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
      c.save();
      c.globalAlpha = clamp(body * 2.2);
      lobe(300 * k * P, 9, 0.07, t * 0.5, rgba('#FF6E54', 0.82));
      lobe(236 * k * P, 7, 0.08, -t * 0.7, '#FF9A52');
      lobe(176 * k * P, 6, 0.07, t * 0.9, '#FFC95C');
      lobe(116 * k * P, 5, 0.06, -t * 1.1, '#FFEDB0');
      lobe(62 * k * P, 4, 0.05, t * 1.3, '#FFFDF4');
      c.restore();
      // ...but now it gives off light: a hot heart, a bloom over its own edges, one long flare
      glow(c, px, py, 330 * k * P, '#FFC878', 0.5 * body);
      glow(c, px, py, 150 * k * P, '#FFF6E0', 0.85 * lerp(beat, body, 0.5));
      streak(c, px, py, 1000 * k * body, 7 + 8 * body, '#FFE2B8', 0.55 * body);
      // the drops and the machine take its light on the side that faces it
      for (const d of drops) {
        const [sx, sy] = pt(iso, d.x, 0, ZD);
        const near = clamp(1 - Math.abs(d.x * s) / 760) * body;
        if (near > 0.02) glow(c, sx - Math.sign(d.x) * r * 0.45, sy - Math.sign(d.x) * r * 0.26, r * 2.6, '#FFD9A0', 0.9 * near);
      }
      if (hardware) {
        const [nx, ny] = pt(iso, -446, 0, ZD + 8);
        haze(c, nx, ny, 150 * s, 100 * s, '#FFB870', 0.4 * body);
        const [lx2, ly2] = pt(iso, 0, -362, ZD + 6);
        haze(c, lx2, ly2, 150 * s, 100 * s, '#FFB870', 0.4 * body);
      }
      // sparks thrown out by the blast
      const age = t - TIN.ignite;
      if (age < 2.4) {
        const rand = prng(451);
        for (let i = 0; i < 40; i++) {
          const a = rand() * TAU;
          const v = (240 + rand() * 560) * k;
          const u = clamp(age / (1 + rand() * 1.4));
          const dd = v * ease.quadOut(u);
          glow(c, px + Math.cos(a) * dd, py + Math.sin(a) * dd * 0.8, 10 + rand() * 12, i % 3 ? '#FFD063' : '#FFFFFF', (1 - u) ** 1.5);
        }
      }
    }
    // the one true flash, at ignition
    if (bloom > 0.003) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const [bx, by] = pt(iso, 0, 0, ZD);
      const wash = c.createRadialGradient(bx, by, 0, bx, by, 1100);
      wash.addColorStop(0, rgba('#FFFFFF', 0.9 * bloom));
      wash.addColorStop(0.35, rgba('#FFE9C4', 0.7 * bloom));
      wash.addColorStop(1, rgba('#FF8A5C', 0.25 * bloom));
      c.fillStyle = wash;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  }

  // ---- labels
  const [hsx, hsy] = pt(iso, heroX, 0, ZD);
  tag(c, 'tin drop', hsx, hsy - r * (1 + 1.75 * flat) - 44, bump(t, 2.9, 3.4, 4.5) * (1 - wide));
  const [lx, ly] = pt(iso, heroX, -72, ZD);
  tag(c, 'laser', lx + 78, ly + 34, bump(t, TIN.prePulse, TIN.prePulse + 0.3, 6.4));
  const [mx, my] = pt(iso, 0, -84, ZD);
  tag(c, 'second, stronger blast', mx + 190, my + 40, bump(t, TIN.mainPulse, TIN.mainPulse + 0.25, 10));
  tag(c, 'plasma', 800, 62, bump(t, TIN.ignite + 0.9, TIN.ignite + 1.4, TIN.swell + 1.6), D.indigo, D.cream);

  if (!light) fog(c);
  tooth(c, env);
};

export const tin = paintTin(false);
export const tinLight = paintTin(true);
