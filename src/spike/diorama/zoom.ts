/**
 * Diorama 1.3: one model, one camera move. The building is a miniature with its roof lifted off;
 * the camera sinks through the hall, to one rack, to the tray slid out of it, to one chip.
 * Nothing is swapped on the way: detail is simply added as things get big enough to show it.
 */
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../canvas';
import { chipGlowAt, zoomAt } from '../shots';
import type { Painter } from '../types';
import { backdrop, ball, box, fog, cylinder, D, disc, onFace, plate, pool, pt, shadow, tones, tooth, type Iso } from './kit';

// ---- the model, in world units (think centimetres on the table)
const BW = 1000; // building, along x
const BD = 640; // building, along y
const WALL = 150;
const RW = 44; // rack width
const RD = 56; // rack depth
const RH = 112; // rack height
const ROWS = [70, 190, 310, 430, 550]; // y of each row's back
const COLS = 18;
const COL0 = 104;
// Racks stand shoulder to shoulder, so a row is one long face. Gaps between racks would
// strobe as the camera rushes along a row; a continuous face does not.
const PITCH = RW;
const TROW = 4; // the rack we fall into: front row...
const TCOL = 9; // ...in the middle
const TX = COL0 + TCOL * PITCH;
const TY = ROWS[TROW];
const SLOTS = 12;
const SLOT_H = RH / (SLOTS + 1);
const TSLOT = 7;
const TRAY_Z = SLOT_H * (TSLOT + 0.5);
const TRAY_OUT = 50; // how far the tray is pulled out
const CHIP = 5.2; // chip package size
const chipX = (i: number) => TX + 9.5 + i * 7.6;
const CHIP_Y = TY + RD + TRAY_OUT - 30;
const TCHIP = 2;

/** Camera stops: what the centre of the frame looks at, and the scale. */
const STOPS: { at: [number, number, number]; s: number }[] = [
  { at: [BW / 2, BD / 2, 60], s: 0.6 },
  { at: [TX + 20, TY - 110, 40], s: 1.9 },
  { at: [TX + RW / 2, TY + RD + 6, 56], s: 6.2 },
  { at: [TX + RW / 2, TY + RD + TRAY_OUT - 26, TRAY_Z], s: 23 },
  { at: [chipX(TCHIP) + CHIP / 2, CHIP_Y + CHIP / 2, TRAY_Z + 1], s: 74 },
];

function camera(z: number): Iso {
  const j = Math.min(STOPS.length - 2, Math.floor(z));
  const f = clamp(z - j);
  const a = STOPS[j];
  const b = STOPS[j + 1];
  const s = a.s * (b.s / a.s) ** f;
  // Move toward the target fastest while it is still small on screen, so it never leaves the frame.
  const g = (1 - (a.s / b.s) ** f) / (1 - a.s / b.s);
  const at = a.at.map((v, i) => lerp(v, b.at[i], g));
  const iso: Iso = { ox: 0, oy: 0, s };
  const [px, py] = pt(iso, at[0], at[1], at[2]);
  return { ox: 800 - px, oy: 318 - py, s };
}

/**
 * A rack's front is a pale wall of panels with thin grooves between them, not pale panels on a
 * dark frame: dark gaps between bright panels strobe as the camera rushes down a row.
 */
const RACK_FRONT = '#B9B4EA';
const RACK_TONES = { top: '#7F7BD6', left: RACK_FRONT, right: '#5E5ABA' };

function rack(c: Ctx, iso: Iso, col: number, row: number, t: number) {
  const x = COL0 + col * PITCH;
  const y = ROWS[row];
  const px = RW * iso.s;
  const target = col === TCOL && row === TROW;
  box(c, iso, x, y, 0, RW, RD, RH, RACK_TONES, 0);
  if (px < 150) {
    // far away, or rushing past: quiet bands that run unbroken along the whole row
    onFace(c, iso, [x, y + RD, 0], 'left', () => {
      c.fillStyle = rgba(D.cream, 0.6);
      for (let k = 0; k < SLOTS; k++) c.fillRect(-0.2, SLOT_H * (k + 0.5) + 0.7, RW + 0.4, SLOT_H - 1.4);
      // a hairline seam: enough to count the racks, too thin to flicker
      c.fillStyle = rgba(D.indigo, 0.9);
      c.fillRect(-0.3, 0, 0.6, RH);
    });
    onFace(c, iso, [x, y, RH], 'top', () => {
      c.fillStyle = rgba(D.indigo, 0.45);
      c.fillRect(-0.4, 0, 0.8, RD);
    });
    return;
  }
  const rand = prng(500 + col * 37 + row * 91);
  onFace(c, iso, [x, y + RD, 0], 'left', () => {
    // close up, the grooves between panels are only a shade darker than the panels
    c.fillStyle = '#E7DFF1';
    c.fillRect(0, 0, RW, RH);
    for (let k = 0; k < SLOTS; k++) {
      const v = SLOT_H * (k + 0.5);
      const live = rand() > 0.1;
      const kind = rand();
      if (target && k === TSLOT) {
        c.fillStyle = '#D6CFEC'; // the empty slot the tray came out of (a soft recess, not a black hole)
        c.beginPath();
        c.roundRect(3, v + 0.6, RW - 6, SLOT_H - 1.2, 1);
        c.fill();
        continue;
      }
      c.fillStyle = live ? D.cream : '#D8D2F2';
      c.beginPath();
      c.roundRect(0.5, v + 0.3, RW - 1, SLOT_H - 0.6, 1.2);
      c.fill();
      if (px > 60) {
        c.fillStyle = rgba(D.shade, 0.07);
        c.fillRect(6, v + 2.4, 17, SLOT_H - 5);
        // pastel details: strong accents on a pale panel flicker as the rack slides past
        c.fillStyle = live && kind < 0.6 ? '#BDEBD8' : '#D3DEFA';
        c.beginPath();
        c.roundRect(26, v + 3.2, 7, SLOT_H - 6.6, 0.8);
        c.fill();
        const blink = Math.sin(t * (0.9 + (k % 4) * 0.25) + col * 3 + k) > -0.1;
        c.fillStyle = live && blink ? '#FFB7A4' : rgba(D.indigo, 0.2);
        c.beginPath();
        c.arc(37, v + SLOT_H / 2, 1.1, 0, TAU);
        c.fill();
      } else if (live) {
        c.fillStyle = kind < 0.6 ? '#BDEBD8' : '#FFC9BB';
        c.fillRect(RW - 12, v + 2.6, 6, SLOT_H - 5.4);
      }
    }
  });
}

/** The tray pulled out of the target rack: a board with fans, memory and four chips. */
function tray(c: Ctx, iso: Iso, t: number, lit: number) {
  const x = TX + 3;
  const y = TY + RD - 6;
  const w = RW - 6;
  const d = TRAY_OUT + 6;
  const z = TRAY_Z;
  const px = iso.s;
  // rails, then the tray itself
  // The tray is the board's own colour, a shade deeper: a pale rim round a dark board is a
  // hard stripe, and it sweeps out through the corners of the frame during the last zoom.
  box(c, iso, x, y, z - 1.6, w, d, 1.6, '#35827A', 0.4);
  plate(c, iso, x + 1, y + 1, z, w - 2, d - 2, '#3C8F86');
  // light from the working chip, spilled on the board
  if (lit > 0) {
    const [gx, gy] = pt(iso, chipX(TCHIP) + CHIP / 2, CHIP_Y + CHIP / 2, z);
    pool(c, gx, gy, 19 * px * (0.6 + 0.4 * lit), 11 * px * (0.6 + 0.4 * lit), '#FFF6C4', 0.9 * lit);
  }
  if (px > 5) {
    // traces, drawn flat on the board
    onFace(c, iso, [x + 1, y + 1, z], 'top', () => {
      c.strokeStyle = rgba('#63B5A6', 0.9);
      c.lineWidth = 0.28;
      c.lineCap = 'round';
      const rand = prng(77);
      for (let i = 0; i < 26; i++) {
        const u = 2 + rand() * (w - 8);
        const v = 16 + rand() * 12;
        const len = 6 + rand() * 12;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(u, v + len * 0.5);
        c.lineTo(u + 1.6, v + len * 0.5 + 1.6);
        c.lineTo(u + 1.6, v + len);
        c.stroke();
      }
    });
  }
  // memory sticks at the back, fans at the front
  for (let i = 0; i < 8; i++) {
    const mx = x + 3.5 + i * 4.4;
    box(c, iso, mx, y + 8, z, 1.5, 12, 1.8, '#52A397', 0.2);
  }
  // the four chips
  for (let i = 0; i < 4; i++) chip(c, iso, chipX(i), CHIP_Y, z, t, i === TCHIP ? lit : 0);
  for (let i = 0; i < 3; i++) {
    const fx = x + 7 + i * 12.5;
    const fy = y + d - 9;
    // fans in the board's own family of greens: cream housings with dark discs would flicker
    // as they sweep off the edge of the frame in the last zoom
    box(c, iso, fx - 5, fy - 5, z, 10, 10, 2.4, '#58A398', 0.6);
    disc(c, iso, fx, fy, z + 2.45, 4, '#2F7A72');
    if (px > 8) {
      const [sx, sy] = pt(iso, fx, fy, z + 2.5);
      c.save();
      c.translate(sx, sy);
      c.scale(1.2247 * px, 0.7071 * px);
      c.rotate(t * 2.2 + i);
      c.fillStyle = '#A5DBD0';
      for (let k = 0; k < 5; k++) {
        c.rotate(TAU / 5);
        c.beginPath();
        c.ellipse(2, 0, 1.7, 0.75, 0.5, 0, TAU);
        c.fill();
      }
      c.fillStyle = D.coral;
      c.beginPath();
      c.arc(0, 0, 0.8, 0, TAU);
      c.fill();
      c.restore();
    }
  }
  // the front handle
  box(c, iso, x, y + d, z - 1.6, w, 1.6, 5, D.cream, 0.4);
  box(c, iso, x + w / 2 - 5, y + d + 1.6, z + 0.6, 10, 1.2, 1.2, D.coral, 0.3);
}

function chip(c: Ctx, iso: Iso, x: number, y: number, z: number, t: number, lit: number) {
  const px = iso.s;
  shadow(c, iso, x, y, z, CHIP, CHIP, 1.1, 0.25);
  box(c, iso, x, y, z, CHIP, CHIP, 0.7, D.coral, 0.25);
  const m = 1.05;
  const dz = z + 0.7;
  const dw = CHIP - m * 2;
  if (px > 30) {
    // small parts around the die
    for (let i = 0; i < 4; i++) {
      box(c, iso, x + 0.25, y + 0.9 + i * 0.95, dz, 0.5, 0.6, 0.22, D.cream, 0.05);
      box(c, iso, x + CHIP - 0.75, y + 0.9 + i * 0.95, dz, 0.5, 0.6, 0.22, D.cream, 0.05);
    }
  }
  // the die: a slab that lights from within
  const die = lit > 0 ? { top: '#FFE9A3', left: '#F6B94B', right: '#E99A3C' } : tones(D.butter);
  box(c, iso, x + m, y + m, dz, dw, dw, 0.5, die, 0.12);
  if (px > 14) {
    const n = 8;
    const cell = dw / n;
    const rand = prng(64);
    onFace(c, iso, [x + m, y + m, dz + 0.5], 'top', () => {
      for (let r = 0; r < n; r++)
        for (let q = 0; q < n; q++) {
          const base = rand();
          const v = base * 0.6 + 0.4 * Math.sin(t * (0.5 + rand()) + rand() * TAU) + lit * 0.7;
          c.fillStyle = v > 1.05 ? '#FFFDF2' : v > 0.7 ? '#FFEFB0' : v > 0.35 ? '#FFD063' : '#F3A84A';
          c.beginPath();
          c.roundRect(q * cell + cell * 0.1, r * cell + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.16);
          c.fill();
        }
    });
  }
}

function trees(c: Ctx, iso: Iso) {
  for (const [x, y, k] of [[-95, 60, 1], [-100, 210, 0.75], [-90, 590, 0.9], [1085, 80, 0.8], [1090, 560, 1], [1080, 690, 0.7]]) {
    const [sx, sy] = pt(iso, x, y, 0);
    pool(c, sx + 30 * iso.s * k, sy - 4 * iso.s, 62 * iso.s * k, 30 * iso.s * k, D.shade, 0.42);
    cylinder(c, iso, x, y, 0, 6 * k, 46 * k, D.cream);
    const [bx, by] = pt(iso, x, y, 78 * k);
    ball(c, bx, by, 40 * k * iso.s, k > 0.8 ? D.mint : D.coral);
  }
}

export const zoom: Painter = (c, env) => {
  const t = env.t;
  const z = zoomAt(t);
  const lit = chipGlowAt(t);
  const iso = camera(z);
  const s = iso.s;
  backdrop(c, env);

  // ---- the table and the plinth the model stands on
  if (s < 9) {
    const [cx, cy] = pt(iso, BW / 2, BD / 2, -30);
    pool(c, cx, cy + 70 * s, 1150 * s, 640 * s, D.shade, 0.3);
    box(c, iso, -150, -150, -30, BW + 300, BD + 300, 30, D.table, 12);
    trees(c, iso);
    shadow(c, iso, 0, 0, 0, BW, BD, 40, 0.2);
  }
  // ---- floor and the two far walls
  box(c, iso, 0, 0, -2, BW, BD, 2, '#A3ABF8', 2);
  if (s < 30) {
    // floor tiles and the aisles' painted lines
    onFace(c, iso, [0, 0, 0], 'top', () => {
      c.fillStyle = rgba('#FFFFFF', 0.2);
      for (const ry of ROWS) c.fillRect(70, ry + RD + 22, BW - 140, 5);
    });
    box(c, iso, 0, -14, 0, BW, 14, WALL, D.cream, 2);
    box(c, iso, -14, -14, 0, 14, BD + 14, WALL, D.cream, 2);
    onFace(c, iso, [0, 0, 0], 'left', () => {
      // windows in the far wall, and a stripe
      c.fillStyle = D.coral;
      c.fillRect(0, WALL - 26, BW, 10);
      c.fillStyle = D.sky;
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.roundRect(60 + i * 78, 62, 44, 34, 5);
        c.fill();
      }
    });
    onFace(c, iso, [0, BD, 0], 'right', () => {
      c.fillStyle = D.coral;
      c.fillRect(0, WALL - 26, BD, 10);
      c.fillStyle = D.sky;
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.roundRect(50 + i * 82, 62, 44, 34, 5);
        c.fill();
      }
    });
  }

  // ---- the racks, back row first
  for (let row = 0; row < ROWS.length; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = COL0 + col * PITCH;
      const [sx, sy] = pt(iso, x + RW / 2, ROWS[row] + RD / 2, RH / 2);
      if (sx < -140 * s - 60 || sx > 1600 + 140 * s + 60 || sy < -140 * s - 60 || sy > 700 + 140 * s) continue;
      if (col === COLS - 1 || s > 1.2) shadow(c, iso, x, ROWS[row], 0, RW, RD, RH * 0.5, 0.2);
      rack(c, iso, col, row, t);
    }
  }
  tray(c, iso, t, lit);

  // ---- the low front walls, and the roof lifting away
  if (s < 3) {
    box(c, iso, 0, BD, 0, BW, 14, 22, D.cream, 2);
    box(c, iso, BW, -14, 0, 14, BD + 28, 22, D.cream, 2);
    const lift = seg(t, 0.25, 2.3, ease.io);
    if (lift < 1) {
      c.save();
      c.globalAlpha = 1 - seg(lift, 0.55, 1);
      const rz = WALL + 2 + lift * 560;
      box(c, iso, -24, -24, rz, BW + 48, BD + 48, 16, D.coral, 4);
      for (let i = 0; i < 5; i++) {
        box(c, iso, 110 + i * 170, 140, rz + 16, 80, 80, 26, D.cream, 3);
        box(c, iso, 110 + i * 170, 400, rz + 16, 80, 80, 26, D.cream, 3);
      }
      c.restore();
    }
  }
  fog(c);
  tooth(c, env);
};
