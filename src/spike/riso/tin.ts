/** Riso 4.5: tin drop, pancake, plasma. Light in print is bare paper: the brightest thing is no ink at all. */
import { bump, clamp, ease, lerp, prng, seg, TAU } from '../canvas';
import { bloomAt, dropOffsets, flatAt, mainPulseAt, plasmaAt, prePulseAt, ringAges, streamAt, TIN, tinWide, TRAIN } from '../shots';
import type { Painter } from '../types';
import { print, SERIF, type Press } from './kit';

const FX = 800;
const FY = 322;
const CLOSE = 5.2;
const BEAM = (27 * Math.PI) / 180;
const BX = Math.cos(BEAM);
const BY = -Math.sin(BEAM);
/** The printed panel: the chamber is a flood of blue inside a paper margin. */
const PX = 56;
const PY = 44;
const PW = 1488;
const PH = 572;

function drop(p: Press, x: number, y: number, r: number, flat: number) {
  const rx = r * (1 - 0.7 * flat);
  const ry = r * (1 + 1.75 * flat);
  const rot = -BEAM * flat;
  const ell = (sx: number, sy: number, ox = 0, oy = 0) => (c: CanvasRenderingContext2D) => {
    c.beginPath();
    c.ellipse(x + ox, y + oy, rx * sx, ry * sy, rot, 0, TAU);
  };
  p.fill(ell(1, 1), {}); // bare paper: the brightest thing on the page
  if (r > 9) {
    // shade: a crescent of halftone on the side away from the light, and a hard little shadow line
    p.clipped(ell(1, 1), () => {
      p.fill(ell(1, 1, -rx * 0.42, ry * 0.34), { blue: 0.45 }, true);
      p.fill(ell(0.82, 0.82, -rx * 0.62, ry * 0.52), { blue: 1 }, true);
      p.fill(ell(0.34, 0.24, rx * 0.34, -ry * 0.42), { yellow: 1 }, true);
    });
  }
}

export const tin: Painter = (c, env) => {
  const t = env.t;
  const wide = tinWide(t);
  const S = lerp(CLOSE, 1, wide);
  const plasma = plasmaAt(t);
  const bloom = bloomAt(t);
  const pre = prePulseAt(t);
  const main = mainPulseAt(t);
  const steady = t >= TRAIN[0] ? seg(t, TRAIN[0], TRAIN[0] + 1.2) : 0;
  const r = 7.5 * S;
  const flat = flatAt(t);

  print(c, env, (p) => {
    const panel = (cc: CanvasRenderingContext2D) => (cc.beginPath(), cc.roundRect(PX, PY, PW, PH, 10));
    // the flood. At the flash the whole plate thins to dots: the page itself goes bright.
    p.fill(panel, { blue: clamp(1 - 0.78 * bloom) });
    p.clipped(panel, () => {
      // vessel ribs: thin paper lines, faint
      for (const [rad, w] of [[250, 1.6], [395, 2.4], [560, 1.6], [760, 2.4]]) {
        const R0 = rad * lerp(2.4, 1, wide);
        if (R0 < 2200) p.stroke((cc) => (cc.beginPath(), cc.arc(FX, FY, R0, 0, TAU)), w, { blue: 0.55 });
      }

      // ---- plasma, printed behind the drops: red out of the blue, yellow in the red, paper in the yellow
      if (plasma > 0) {
        const k = lerp(1, 0.62, wide);
        const P = 0.45 + 0.55 * plasma;
        for (const age of ringAges(t)) {
          const u = age / 2.6;
          if (u > 0.62) continue; // in print, a ring that has faded is simply gone
          const R1 = (40 + 900 * ease.quadOut(u)) * k;
          p.stroke((cc) => (cc.beginPath(), cc.arc(FX, FY, R1, 0, TAU)), lerp(7, 1.5, u), { blue: lerp(0.15, 0.85, u) });
        }
        // long rays first (halftone), then the solid star, then the hot rings
        const spin = t * 0.12;
        const star = (n: number, r0: number, r1: number, twist: number) => (cc: CanvasRenderingContext2D) => {
          cc.beginPath();
          for (let i = 0; i < n * 2; i++) {
            const a = twist + (i / (n * 2)) * TAU;
            const rr0 = i % 2 ? r0 : r1 * (0.82 + 0.18 * Math.sin(i * 2.7));
            cc.lineTo(FX + Math.cos(a) * rr0, FY + Math.sin(a) * rr0);
          }
          cc.closePath();
        };
        p.fill(star(28, 250 * k * P, 760 * k * P, spin), { blue: 0.55, red: 0.5 });
        p.fill(star(20, 190 * k * P, 470 * k * P, -spin * 1.6), { red: 1, blue: 0.3 });
        p.circle(FX, FY, 250 * k * P, { red: 1 });
        p.fill(star(16, 150 * k * P, 300 * k * P, spin * 2), { red: 1, yellow: 1 });
        p.circle(FX, FY, 172 * k * P, { red: 0.5, yellow: 1 });
        p.circle(FX, FY, 124 * k * P, { yellow: 1 });
        p.circle(FX, FY, 78 * k * P, { yellow: 0.3 });
        p.circle(FX, FY, 46 * k * P, {});
        // debris
        const age = t - TIN.ignite;
        if (age < 2.2) {
          const rand = prng(451);
          for (let i = 0; i < 40; i++) {
            const a = rand() * TAU;
            const v = (160 + rand() * 560) * k;
            const u = clamp(age / (0.9 + rand() * 1.3));
            const d = v * ease.quadOut(u);
            const size = (5 + rand() * 9) * (1 - u);
            if (size > 0.8 && d > 190 * k) p.circle(FX + Math.cos(a) * d, FY + Math.sin(a) * d * 0.9, size, i % 3 ? { yellow: 1 } : {});
          }
        }
      }

      // ---- hardware in the wide view
      if (wide > 0.02) {
        const s = S;
        const nx = FX - 640 * s;
        // nozzle: paper body, blue shade, red-hot tip
        p.poly([[nx - 400 * s, FY - 58 * s], [nx - 74 * s, FY - 58 * s], [nx - 30 * s, FY - 16 * s], [nx, FY - 7 * s], [nx, FY + 7 * s], [nx - 30 * s, FY + 16 * s], [nx - 74 * s, FY + 58 * s], [nx - 400 * s, FY + 58 * s]], {});
        p.poly([[nx - 400 * s, FY + 8 * s], [nx - 20 * s, FY + 8 * s], [nx - 30 * s, FY + 16 * s], [nx - 74 * s, FY + 58 * s], [nx - 400 * s, FY + 58 * s]], { blue: 0.4 }, true);
        for (const cx of [-130, -180]) p.rrect(nx + cx * s, FY - 66 * s, 22 * s, 132 * s, 4 * s, { red: 1 });
        p.poly([[nx - 30 * s, FY - 16 * s], [nx, FY - 7 * s], [nx, FY + 7 * s], [nx - 30 * s, FY + 16 * s]], { red: 1, yellow: 1 });
        // laser port, upper right, along the beam
        const lx = FX + 600 * s * BX;
        const ly = FY + 600 * s * BY;
        const along = (d: number, o: number) => [lx + d * s * BX + o * s * BY, ly + d * s * BY - o * s * BX];
        p.poly([along(0, -44), along(420, -44), along(420, 44), along(0, 44)], {});
        p.poly([along(0, 4), along(420, 4), along(420, 44), along(0, 44)], { blue: 0.4 }, true);
        p.poly([along(-14, -58), along(16, -58), along(16, 58), along(-14, 58)], { red: 1 });
      }

      // ---- the drop stream
      const range = 880 / S;
      const speed = streamAt(t + 0.01) - streamAt(t - 0.01);
      let heroX = FX;
      for (const d of dropOffsets(t, range)) {
        if (d.index <= 0 && t >= TIN.ignite && d.x >= 0) continue;
        const x = FX + d.x * S;
        if (d.hero) heroX = x;
        const tail = Math.min(46, speed * 50 * 0.9) * S;
        if (tail > 9) {
          // speed lines, the way a comic would print them
          for (const [o, len] of [[-0.5, 1], [0, 1.5], [0.5, 0.8]]) p.line(x - r * 1.4, FY + o * r, x - r * 1.4 - tail * len, FY + o * r, Math.max(1.2, r * 0.22), {});
        }
        drop(p, x, FY, r, d.hero ? flat : 0);
      }

      // ---- laser: a red line with a paper core, from the upper right
      const beam = (x: number, y: number, w: number, a: number) => {
        if (a <= 0.02) return;
        const x2 = x + 2400 * BX;
        const y2 = y + 2400 * BY;
        p.line(x, y, x2, y2, w * 2.6 * (0.4 + 0.6 * a), { red: 1 });
        p.line(x, y, x2, y2, w * (0.4 + 0.6 * a), a > 0.5 ? {} : { yellow: 1 });
      };
      beam(heroX + r * 0.7 * BX, FY + r * 0.7 * BY, 3.2, pre);
      if (t < TIN.ignite + 2) beam(FX, FY, 9, main);
      beam(FX, FY, lerp(4.5, 2.6, wide), steady * 0.9);
      if (pre > 0.08) {
        // the hit: a small burst on the drop's lit side
        const hx = heroX + r * (1 - 0.7 * flat) * BX;
        const hy = FY + r * (1 - 0.7 * flat) * BY;
        for (let i = 0; i < 9; i++) {
          const a = -BEAM + (i - 4) * 0.36;
          p.line(hx + Math.cos(a) * 16, hy + Math.sin(a) * 16, hx + Math.cos(a) * (16 + 46 * pre), hy + Math.sin(a) * (16 + 46 * pre), 3, i % 2 ? { yellow: 1 } : {});
        }
      }

      // ---- labels: italic serif, knocked out of the flood
      const lab = (str: string, x: number, y: number, a: number, align: CanvasTextAlign = 'center') => {
        if (a > 0.5) p.text(str, x, y, `italic 500 25px ${SERIF}`, {}, align);
      };
      const dropTop = FY - r * (1 + 1.75 * flat);
      lab('tin drop', heroX, dropTop - 26, bump(t, 2.9, 3.4, 4.5) * (1 - wide));
      lab('laser', heroX + 400 * BX + 26, FY + 400 * BY + 46, bump(t, TIN.prePulse, TIN.prePulse + 0.3, 6.4), 'left');
      lab('second, stronger blast', FX + 430 * BX + 36, FY + 430 * BY + 62, bump(t, TIN.mainPulse, TIN.mainPulse + 0.25, 10), 'left');
      lab('plasma', PX + 34, PY + 50, bump(t, TIN.ignite + 0.9, TIN.ignite + 1.4, TIN.swell + 1.6), 'left');
    });
  });
};
