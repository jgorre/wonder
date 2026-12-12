/** Riso 1.3: the zoom as a printed scale ladder. Flat elevations, each one a window in the last. */
import { clamp, ease, H, lerp, prng, seg, TAU, W, zoomCamera, type Affine, type Portal } from '../canvas';
import { chipGlowAt, zoomAt } from '../shots';
import type { Painter } from '../types';
import { print, type Press } from './kit';

const PORTALS: Portal[] = [
  { x: 720, y: 508, w: 160 }, // building -> hall: the loading bay
  { x: 551, y: 392, w: 498 }, // hall -> rack
  { x: 660, y: 396.25, w: 280 }, // rack -> board
  { x: 866.67, y: 375, w: 266.67 }, // board -> chip
];
/** The picture panel on the page. */
const PX = 56;
const PY = 44;
const PW = 1488;
const PH = 572;

interface Info {
  t: number;
  px: number;
  f: number;
  lit: number;
}

function building(p: Press, { t }: Info) {
  p.rect(-3000, -3000, W + 6000, H + 6000, {});
  // sun, low and large
  p.circle(1130, 330, 190, { yellow: 0.3 });
  p.circle(1130, 330, 150, { yellow: 1 });
  // far hills
  p.fill((c) => {
    c.beginPath();
    c.moveTo(-3000, 600);
    c.lineTo(-3000, 520);
    c.bezierCurveTo(-200, 430, 200, 560, 520, 500);
    c.bezierCurveTo(900, 430, 1300, 540, 1700, 470);
    c.bezierCurveTo(2200, 420, 3000, 520, 4600, 500);
    c.lineTo(4600, 600);
    c.closePath();
  }, { blue: 0.25 });
  // ground
  p.rect(-3000, 600, W + 6000, 3000, { blue: 1 });
  p.rect(-3000, 640, W + 6000, 10, { blue: 1, red: 1 });
  // trees: lollipops
  for (const [x, s] of [[120, 1], [196, 0.75], [1420, 0.9], [1500, 1.1], [1575, 0.7]]) {
    p.rect(x - 4 * s, 600 - 70 * s, 8 * s, 70 * s, { blue: 1 });
    p.circle(x, 600 - 96 * s, 40 * s, { red: 1 });
    p.circle(x - 12 * s, 600 - 106 * s, 18 * s, { red: 1, yellow: 1 });
  }
  // the building
  const x0 = 250;
  const x1 = 1350;
  const top = 396;
  p.rect(x0, top, x1 - x0, 600 - top, { blue: 1 });
  p.rect(x0 + 760, top, x1 - x0 - 760, 600 - top, { blue: 1, red: 0.5 }); // the shaded end
  for (let i = 0; i < 12; i++) {
    const x = x0 + 60 + i * 86;
    p.rrect(x, top - 30, 54, 30, 3, { red: 1 });
    p.rect(x + 30, top - 30, 24, 30, { red: 1, blue: 0.4 });
    if (i % 3 === 0) p.rect(x + 22, top - 52 - 3 * Math.sin(t * 1.3 + i), 10, 22, { blue: 0.5 });
  }
  p.rect(x0 - 8, top - 4, x1 - x0 + 16, 12, {});
  p.rect(x0 - 8, top - 4, x1 - x0 + 16, 12, { red: 1 }, true);
  for (let i = 0; i < 18; i++) {
    const x = x0 + 34 + i * 58.5;
    if (x > 680 && x < 900) continue;
    p.rrect(x, 436, 40, 13, 2, { yellow: 1 });
    p.rrect(x + 6, 470, 28, 6, 2, { yellow: 0.6, blue: 0.5 });
  }
  // the bay: a bright doorway with a red frame
  const d = PORTALS[0];
  p.rect(d.x - 9, d.y - 9, d.w + 18, 99, { red: 1 });
  p.rect(d.x, d.y, d.w, 90, {});
  // a truck waiting at the dock
  p.rrect(980, 548, 96, 46, 4, {});
  p.rrect(1078, 562, 40, 32, 4, { red: 1 });
  p.circle(1004, 598, 11, { blue: 1, red: 1 });
  p.circle(1094, 598, 11, { blue: 1, red: 1 });
}

const RACK_W = 300;
const RACK_PITCH = 330;
const RACK_TOP = 50;
const RACK_H = 800;

function rack(p: Press, x: number, i: number, t: number, px: number) {
  const face = (dead: boolean) => (dead ? { blue: 0.5 } : {});
  p.rrect(x, RACK_TOP, RACK_W, RACK_H, 8, { blue: 1 });
  p.rrect(x, RACK_TOP, RACK_W, 14, 4, { red: 1 });
  const rand = prng(1000 + i * 31);
  for (let n = 0; n < 16; n++) {
    const y = RACK_TOP + 24 + n * 48;
    const live = rand() > 0.12;
    const tint = rand();
    if (px < 0.4) {
      // far away: a stripe of paper and a spot of colour
      p.rect(x + 14, y + 4, RACK_W - 28, 30, face(!live));
      if (live) p.rect(x + 226, y + 10, 46, 18, tint < 0.6 ? { red: 1 } : { yellow: 1 });
      continue;
    }
    p.rrect(x + 12, y, RACK_W - 24, 40, 5, face(!live));
    p.rrect(x + 22, y + 9, 9, 22, 3, { blue: 1 });
    p.rect(x + 44, y + 9, 124, 22, { blue: live ? 0.35 : 0.7 });
    const blink = Math.sin(t * (0.8 + (n % 4) * 0.2) + i * 3 + n) > -0.2;
    p.rrect(x + 184, y + 16, 56, 8, 4, live && tint < 0.6 ? { yellow: 1 } : { blue: 0.5 });
    for (let k = 0; k < 3; k++) {
      const on = live && (k < 2 || blink);
      p.circle(x + 252 + k * 11, y + 20, 3.6, on ? (k === 2 ? { yellow: 1, red: 1 } : { red: 1 }) : { blue: 1 });
    }
  }
}
function rackRow(p: Press, t: number, px: number) {
  const n = Math.min(8, Math.ceil(900 / (RACK_PITCH * Math.max(px, 0.05))) + 1);
  for (let i = -n; i <= n; i++) rack(p, 650 + i * RACK_PITCH, i, t, px);
}

function hall(p: Press, { t, px }: Info) {
  const d = PORTALS[1];
  const s = d.w / W;
  p.rect(-3000, -3000, W + 6000, H + 6000, {});
  // lamps: three ranks, hanging from their rails
  [0, 1, 2].forEach((r) => {
    const y = 150 + r * 44;
    const sc = 0.6 + r * 0.2;
    p.rect(-3000, y, W + 6000, 3, { blue: 1 });
    for (let i = -16; i <= 16; i++) {
      const x = 800 + i * 150 * sc + (r % 2) * 40;
      p.poly([[x - 26 * sc, y + 3], [x + 26 * sc, y + 3], [x + 40 * sc, y + 3 + 22 * sc], [x - 40 * sc, y + 3 + 22 * sc]], { yellow: 1 });
    }
  });
  // back rows: the further away, the fewer dots
  const tops = [277, 291, 309, 333, 364];
  tops.forEach((top, k) => {
    const depth = 5 - k;
    const sc = s * 0.8 ** depth;
    const tone = 0.2 + 0.14 * k;
    const n = Math.ceil(900 / (RACK_PITCH * sc)) + 1;
    for (let i = -n; i <= n; i++) {
      const x = 800 + (i * RACK_PITCH + (depth % 2) * 165 - 150) * sc;
      p.rrect(x, top, RACK_W * sc, RACK_H * sc, 3, { blue: tone });
      p.rect(x, top, RACK_W * sc, 5 * sc + 2, { red: tone + 0.2 });
    }
  });
  // floor
  const floorY = d.y + (RACK_TOP + RACK_H) * s;
  p.rect(-3000, floorY, W + 6000, 3000, { blue: 0.3 });
  p.rect(-3000, floorY, W + 6000, 6, { blue: 1 });
  // The aisle behind the front row is in half tone, about as dark as a rack seen from afar.
  // (Bare paper between dark racks would strobe as the camera rushes past them.)
  p.rect(-3000, d.y + RACK_TOP * s, W + 6000, RACK_H * s, { blue: 0.5 });
  p.within({ s, x: d.x, y: d.y }, () => rackRow(p, t, px * s));
}

function rackLevel(p: Press, { t, px }: Info) {
  p.rect(-3000, -3000, W + 6000, H + 6000, { blue: 0.5 });
  p.rect(-3000, RACK_TOP + RACK_H, W + 6000, 3000, { blue: 0.3 });
  rackRow(p, t, px);
}

function chipPackage(p: Press, cx: number, cy: number, size: number, px: number, t: number, lit: number) {
  const u = size / 660;
  const x = cx - size / 2;
  const y = cy - size / 2;
  if (lit > 0.01) {
    // light from within, in print: rays of yellow, long ones in halftone
    const star = (n: number, r0: number, r1: number, twist: number) => (c: CanvasRenderingContext2D) => {
      c.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = twist + (i / (n * 2)) * TAU;
        const r = i % 2 ? r0 : r1 * (0.8 + 0.2 * Math.sin(i * 1.7));
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      c.closePath();
    };
    p.fill(star(36, 420 * u, lerp(430, 1150, lit) * u, t * 0.05), { yellow: 0.45 });
    p.fill(star(24, 400 * u, lerp(410, 760, lit) * u, -t * 0.08), { yellow: 1 });
  }
  p.rrect(x, y, size, size, 30 * u, { red: 1 });
  const detail = px * u > 0.5;
  if (detail) {
    for (let i = 0; i < 26; i++) {
      const o = 46 * u + (i * (size - 92 * u)) / 25;
      for (const [dx, dy] of [[o, 20 * u], [o, size - 20 * u], [20 * u, o], [size - 20 * u, o]]) p.circle(x + dx, y + dy, 4.5 * u, {});
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const bx = cx + side * 250 * u - 38 * u;
        const by = cy - 190 * u + k * 100 * u;
        p.rrect(bx, by, 76 * u, 80 * u, 7 * u, { blue: 1 });
        p.rect(bx + 8 * u, by + 10 * u, 60 * u, 6 * u, {});
        p.rect(bx + 8 * u, by + 26 * u, 60 * u, 6 * u, { blue: 0.4 });
      }
    for (let k = 0; k < 12; k++) for (const dy of [-262, 244]) p.rrect(cx - 196 * u + k * 34 * u, cy + dy * u, 20 * u, 14 * u, 3 * u, { blue: 1, red: 1 });
  }
  // the die
  const d = 320 * u;
  const dx = cx - d / 2;
  const dy = cy - d / 2;
  p.rrect(dx - 8 * u, dy - 8 * u, d + 16 * u, d + 16 * u, 10 * u, { blue: 1 });
  p.rect(dx, dy, d, d, { yellow: 1 });
  if (px * u > 0.35) {
    const n = 12;
    const cell = d / n;
    const rand = prng(64);
    for (let r = 0; r < n; r++)
      for (let q = 0; q < n; q++) {
        const base = rand();
        const ph = rand() * TAU;
        const sp = 0.5 + rand() * 0.9;
        const v = base * 0.7 + 0.3 * Math.sin(t * sp + ph) + lit * 0.55;
        // dark, mid, bright, bare paper: four steps of light, no more
        const tones = v < 0.3 ? { yellow: 1, red: 1 } : v < 0.62 ? { yellow: 1, red: 0.45 } : v < 1.02 ? { yellow: 1 } : {};
        p.rect(dx + q * cell + cell * 0.08, dy + r * cell + cell * 0.08, cell * 0.84, cell * 0.84, tones);
      }
  }
}

const PACKAGES = [560, 780, 1000, 1220];

function board(p: Press, { t, px, lit }: Info) {
  p.rect(-3000, -3000, W + 6000, H + 6000, { blue: 1 });
  p.rrect(70, 50, 1460, 800, 18, { blue: 0.25 });
  // traces
  const rand = prng(31);
  for (let b = 0; b < 22; b++) {
    const y0 = 110 + rand() * 680;
    const x0 = 330 + rand() * 300;
    const len = 300 + rand() * 600;
    const jog = (rand() - 0.5) * 120;
    const lines = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < lines; k++) {
      p.stroke((c) => {
        c.beginPath();
        c.moveTo(x0, y0 + k * 8);
        c.lineTo(x0 + len * 0.4, y0 + k * 8);
        c.lineTo(x0 + len * 0.4 + Math.abs(jog), y0 + k * 8 + jog);
        c.lineTo(x0 + len, y0 + k * 8 + jog);
      }, 2.6, { blue: 1 });
    }
  }
  // fans
  for (const fy of [200, 450, 700]) {
    p.circle(200, fy, 100, { blue: 1 });
    for (let k = 0; k < 7; k++) {
      const a = t * 1.1 + fy + (k * TAU) / 7;
      p.fill((c) => {
        c.beginPath();
        c.moveTo(200 + Math.cos(a) * 16, fy + Math.sin(a) * 16);
        c.quadraticCurveTo(200 + Math.cos(a + 0.5) * 70, fy + Math.sin(a + 0.5) * 70, 200 + Math.cos(a + 0.12) * 90, fy + Math.sin(a + 0.12) * 90);
        c.quadraticCurveTo(200 + Math.cos(a - 0.1) * 60, fy + Math.sin(a - 0.1) * 60, 200 + Math.cos(a - 0.5) * 16, fy + Math.sin(a - 0.5) * 16);
        c.closePath();
      }, {});
    }
    p.circle(200, fy, 22, { red: 1 });
  }
  // memory
  for (const mx of [344, 1346])
    for (let k = 0; k < 6; k++) {
      const x = mx + k * 26;
      p.rrect(x, 150, 17, 600, 4, { blue: 1 });
      for (let q = 0; q < 9; q++) p.rect(x + 3, 170 + q * 64, 11, 40, { yellow: 1 });
    }
  for (const cx of PACKAGES)
    for (const cy of [310, 590]) {
      for (let k = 0; k < 5; k++) p.rrect(cx - 70 + k * 30, cy - 12, 22, 24, 4, { blue: 1 });
      for (let k = 0; k < 6; k++) p.circle(cx - 62 + k * 25, cy + (cy < 450 ? -34 : 34), 6, {});
    }
  for (const cx of PACKAGES) chipPackage(p, cx, 450, 110, px, t, cx === 1000 ? lit : 0);
}

function chip(p: Press, info: Info) {
  // The chip's surroundings are the board itself, six times closer: nothing changes but the scale.
  const d = PORTALS[3];
  const s = W / d.w;
  p.within({ s, x: -d.x * s, y: -d.y * s }, () => board(p, { ...info, px: info.px * s }));
}

const LEVELS = [building, hall, rackLevel, board, chip];

export const zoom: Painter = (c, env) => {
  const t = env.t;
  const z = zoomAt(t);
  const lit = chipGlowAt(t);
  const { j, f, m } = zoomCamera(PORTALS, z);
  print(c, env, (p) => {
    const panel = (cc: CanvasRenderingContext2D) => (cc.beginPath(), cc.roundRect(PX, PY, PW, PH, 10));
    // Fit the 16:9 picture into the wider panel; pull back a little for the last level so the whole chip shows.
    const gs = lerp(PW / W, 0.74, seg(z, 3.1, 4, ease.io));
    const G: Affine = { s: gs, x: PX + PW / 2 - 800 * gs, y: PY + PH / 2 - 450 * gs };
    // How fast the camera is rushing, 0..1. At speed the page closes up toward an even tint.
    const rush = clamp((Math.abs(zoomAt(t + 0.05) - zoomAt(t - 0.05)) / 0.1 - 0.15) / 0.25);
    const info = (i: number): Info => ({ t, px: m[i].s * gs * env.k, f: i === j ? f : 0, lit });
    p.clipped(panel, () => {
      p.flat = 0.75 * rush;
      p.within(G, () => {
        p.within(m[j], () => LEVELS[j](p, info(j)));
        if (j + 1 < LEVELS.length) {
          const mm = m[j + 1];
          const frame = (cc: CanvasRenderingContext2D) => (cc.beginPath(), cc.rect(mm.x, mm.y, W * mm.s, H * mm.s));
          const inner = () => p.within(mm, () => LEVELS[j + 1](p, info(j + 1)), frame);
          if (j === 2) {
            // rack -> board is a change of view (front to top), so it opens like an iris
            const R = seg(f, 0.12, 0.8, ease.io) * W * mm.s * 0.62;
            if (R > 1) {
              const cx = mm.x + (W * mm.s) / 2;
              const cy = mm.y + (H * mm.s) / 2;
              p.circle(cx, cy, R + 7 * clamp(mm.s * 4, 0.5, 1.4), { red: 1 });
              p.clipped((cc) => (cc.beginPath(), cc.arc(cx, cy, R, 0, TAU)), inner);
            }
          } else inner();
        }
      });
    });
    p.flat = 0;
    // the panel's keyline
    p.stroke(panel, 3, { blue: 1 }, true);
  });
};
