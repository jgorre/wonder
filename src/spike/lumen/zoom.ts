/** Lumen 1.3: one continuous zoom, building -> hall -> rack -> board -> chip, lit from within. */
import { circle, clamp, ease, H, layer, lerp, prng, rgba, rr, seg, TAU, W, withAffine, zoomCamera, type Ctx, type Portal } from '../canvas';
import { chipGlowAt, zoomAt } from '../shots';
import type { Painter } from '../types';
import { backdrop, dust, glow, grain, L, streak } from './kit';

/** Where each level's frame sits inside the level before it. */
const PORTALS: Portal[] = [
  { x: 720, y: 441, w: 160 }, // building -> hall: the glass bay in the facade
  { x: 551, y: 392, w: 498 }, // hall -> rack: the front row, centre rack
  { x: 660, y: 396.25, w: 280 }, // rack -> board: three sleds in the middle of the rack
  { x: 866.67, y: 375, w: 266.67 }, // board -> chip: the third package
];

interface Info {
  /** Seconds. */
  t: number;
  /** Screen pixels per level unit: levels skip detail that would be smaller than a pixel. */
  px: number;
  /** 0..1 as the camera heads for this level's portal. */
  f: number;
  glow: number;
}

const twinkle = (t: number, i: number) => 0.6 + 0.4 * Math.sin(t * (0.7 + (i % 5) * 0.13) + i * 1.9);

// ------------------------------------------------------------------ level 0: the building, at night

function building(c: Ctx, { t, f }: Info) {
  const sky = c.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#060516');
  sky.addColorStop(0.6, '#17123F');
  sky.addColorStop(1, '#45309A');
  c.fillStyle = sky;
  c.fillRect(-2000, -2000, W + 4000, 2560);
  // stars
  const rand = prng(13);
  for (let i = 0; i < 90; i++) {
    const x = rand() * W;
    const y = rand() * 380;
    const a = (0.25 + rand() * 0.6) * twinkle(t, i);
    c.fillStyle = rgba('#DAD4FF', a * (1 - y / 520));
    circle(c, x, y, 0.7 + rand() * 0.9);
    c.fill();
  }
  // haze on the horizon, lit from below by the building
  streak(c, 800, 560, 1300, 150, '#5B3FD6', 0.5);
  streak(c, 800, 552, 700, 60, L.cyan, 0.16);

  // ground
  const ground = c.createLinearGradient(0, 560, 0, 900);
  ground.addColorStop(0, '#0C0A26');
  ground.addColorStop(1, '#05040F');
  c.fillStyle = ground;
  c.fillRect(-2000, 560, W + 4000, 2000);

  // far pylons, left and right
  c.strokeStyle = rgba('#3A3590', 0.6);
  c.lineWidth = 2;
  for (const x of [96, 176, 1424, 1504]) {
    c.beginPath();
    c.moveTo(x, 560);
    c.lineTo(x, 470);
    c.stroke();
    glow(c, x, 468, 16, L.cyan, 0.7);
  }

  // the building: long and low
  const x0 = 250;
  const x1 = 1350;
  const top = 396;
  const body = c.createLinearGradient(0, top, 0, 560);
  body.addColorStop(0, '#3B3496');
  body.addColorStop(1, '#1C1850');
  c.fillStyle = body;
  c.fillRect(x0, top, x1 - x0, 560 - top);
  // roof plant
  for (let i = 0; i < 12; i++) {
    const x = x0 + 60 + i * 86;
    c.fillStyle = '#1B1850';
    rr(c, x, top - 24, 54, 24, 3);
    c.fill();
    c.fillStyle = rgba('#3A3590', 0.9);
    c.fillRect(x + 4, top - 24, 46, 2);
    if (i % 4 === 1) glow(c, x + 27, top - 30, 12, L.rose, 0.5 + 0.5 * Math.sin(t * 1.4 + i));
  }
  c.fillStyle = rgba('#6C66D0', 0.9);
  c.fillRect(x0, top, x1 - x0, 2.5);
  // facade seams
  c.strokeStyle = rgba('#0C0A28', 0.55);
  c.lineWidth = 1.5;
  for (let x = x0 + 55; x < x1; x += 55) {
    c.beginPath();
    c.moveTo(x, top + 4);
    c.lineTo(x, 560);
    c.stroke();
  }
  // slit windows: warm on the left wing, cool on the right, and their light on the ground
  for (let i = 0; i < 18; i++) {
    const x = x0 + 34 + i * 58.5;
    if (x > 690 && x < 910) continue; // the glass bay
    const warm = i < 8;
    const color = warm ? L.amber : L.cyan;
    const a = 0.7 + 0.3 * twinkle(t, i);
    c.fillStyle = rgba(warm ? '#FFD9A0' : '#C6F5FF', 0.95);
    rr(c, x, 424, 40, 9, 2);
    c.fill();
    glow(c, x + 20, 428, 42, color, 0.55 * a);
    c.fillStyle = rgba(warm ? '#FFD9A0' : '#C6F5FF', 0.5);
    rr(c, x + 6, 500, 28, 5, 2);
    c.fill();
    streak(c, x + 20, 600, 16, 70, color, 0.22 * a);
  }
  // the glass bay: the way in
  const p = PORTALS[0];
  const open = 0.75 + 0.25 * f;
  glow(c, 800, 486, 300, L.cyan, 0.35 * open);
  glow(c, 800, 486, 150, '#DDF8FF', 0.4 * open);
  streak(c, 800, 640, 150, 150, L.cyan, 0.3 * open);
  c.fillStyle = '#0B0926';
  c.fillRect(p.x - 5, p.y - 5, p.w + 10, 95);
  c.fillStyle = rgba('#BFF3FF', 0.9);
  c.fillRect(p.x, p.y, p.w, 90);
  // ground line
  c.fillStyle = rgba('#8F88EA', 0.5);
  c.fillRect(-2000, 559, W + 4000, 1.6);
}

// ------------------------------------------------------------------ levels 1 and 2: racks

const RACK_W = 300;
const RACK_PITCH = 330;
const RACK_TOP = 50;
const RACK_H = 800;
const SLEDS = 16;

/** One rack, in rack-level units, at any zoom. */
function rack(c: Ctx, x: number, i: number, t: number, px: number, lit: number) {
  const frame = c.createLinearGradient(x, 0, x + RACK_W, 0);
  frame.addColorStop(0, '#1C1950');
  frame.addColorStop(0.5, '#15123E');
  frame.addColorStop(1, '#100E30');
  c.fillStyle = frame;
  rr(c, x, RACK_TOP, RACK_W, RACK_H, 8);
  c.fill();
  c.fillStyle = rgba('#7D76E0', 0.55 + 0.35 * lit);
  c.fillRect(x + 6, RACK_TOP, RACK_W - 12, 3);
  const rand = prng(1000 + i * 31);
  for (let n = 0; n < SLEDS; n++) {
    const y = RACK_TOP + 20 + n * 48;
    const live = rand() > 0.12;
    const face = c.createLinearGradient(0, y, 0, y + 42);
    face.addColorStop(0, live ? '#2B2770' : '#1B1848');
    face.addColorStop(1, live ? '#1D1A52' : '#151240');
    c.fillStyle = face;
    rr(c, x + 12, y, RACK_W - 24, 42, 4);
    c.fill();
    const ledY = y + 21;
    const tint = rand();
    const color = tint < 0.62 ? L.cyan : tint < 0.88 ? L.amber : L.violet;
    const bright = live ? twinkle(t, i * 20 + n) : 0.12;
    if (px > 0.45) {
      // handle, vents, light bar
      c.fillStyle = rgba('#5C56C2', 0.7);
      rr(c, x + 20, y + 9, 8, 24, 3);
      c.fill();
      if (px > 1.1) {
        c.fillStyle = rgba('#0B0926', 0.75);
        for (let v = 0; v < 14; v++) for (let u = 0; u < 3; u++) circle(c, x + 46 + v * 9, y + 12 + u * 9, 2.4), c.fill();
      } else {
        c.fillStyle = rgba('#0B0926', 0.5);
        c.fillRect(x + 42, y + 9, 126, 24);
      }
      c.fillStyle = rgba(color, 0.22 + 0.5 * bright);
      rr(c, x + 184, y + 18, 58, 6, 3);
      c.fill();
      for (let k = 0; k < 3; k++) {
        const on = live && (k < 2 || rand() > 0.4);
        c.fillStyle = on ? rgba(k === 2 ? L.amber : color, 0.95) : rgba('#3A3590', 0.7);
        circle(c, x + 254 + k * 11, ledY, 3);
        c.fill();
      }
      glow(c, x + 262, ledY, 26, color, 0.5 * bright);
    } else {
      // far away: a rack is a dark slab with a few points of light
      c.fillStyle = rgba(color, 0.55 + 0.4 * bright);
      c.fillRect(x + 240, y + 14, 40, 14);
    }
    if (px <= 0.45 && n % 2 === 0) glow(c, x + 260, ledY, 46, color, 0.4 * bright);
  }
}

/** The front row of racks, shared by the hall (small) and the rack level (full frame). */
function rackRow(c: Ctx, t: number, px: number, focus: number) {
  const visible = Math.ceil(900 / (RACK_PITCH * Math.max(px, 0.05))) + 1;
  const n = Math.min(8, visible);
  for (let i = -n; i <= n; i++) rack(c, 650 + i * RACK_PITCH, i, t, px, i === 0 ? focus : 0);
}

function hall(c: Ctx, { t, px }: Info) {
  const p = PORTALS[1];
  const s = p.w / W;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070618');
  bg.addColorStop(0.45, '#17134A');
  bg.addColorStop(1, '#090720');
  c.fillStyle = bg;
  c.fillRect(-3000, -2000, W + 6000, H + 4000);
  // ceiling: rows of light bars running away from us
  for (let r = 0; r < 6; r++) {
    const y = 40 + (1 - 0.72 ** r) * 760 * 0.31;
    const sc = 0.72 ** r;
    const a = 0.28 + 0.5 * sc;
    for (let i = -14; i <= 14; i++) {
      const x = 800 + i * 150 * sc;
      c.fillStyle = rgba('#CDEFFF', a);
      rr(c, x - 44 * sc, y, 88 * sc, 5 * sc + 1, 2);
      c.fill();
    }
    streak(c, 800, y + 2, 1400 * sc + 300, 26 * sc + 6, L.cyan, 0.2 * a);
  }
  // back rows: only their tops show above the row in front, smaller and hazier each time
  const tops = [277, 289, 306, 330, 362];
  tops.forEach((top, k) => {
    const depth = 5 - k; // 5 = farthest
    const sc = s * 0.8 ** depth;
    const haze = clamp(depth / 6);
    c.save();
    c.translate(800, top);
    c.scale(sc, sc);
    c.translate(-800, -RACK_TOP);
    const n = Math.ceil(900 / (RACK_PITCH * sc)) + 1;
    for (let i = -n; i <= n; i++) {
      const x = 650 + i * RACK_PITCH + (depth % 2) * 165;
      c.fillStyle = '#131040';
      rr(c, x, RACK_TOP, RACK_W, RACK_H, 8);
      c.fill();
      c.fillStyle = rgba('#7D76E0', 0.7 - 0.4 * haze);
      c.fillRect(x + 6, RACK_TOP, RACK_W - 12, 4);
      const rand = prng(500 + depth * 97 + i * 13);
      for (let m = 0; m < 4; m++) {
        const color = rand() < 0.7 ? L.cyan : L.amber;
        const yy = RACK_TOP + 40 + m * 52;
        c.fillStyle = rgba(color, (0.75 - 0.45 * haze) * twinkle(t, i * 7 + m + depth * 50));
        c.fillRect(x + 228, yy, 50, 12);
      }
    }
    c.restore();
    // air between the rows
    c.fillStyle = rgba('#2A1F7A', 0.1 + 0.05 * haze);
    c.fillRect(-3000, top - 20, W + 6000, 420);
  });
  // floor under the front row, with the racks mirrored in it
  const floorY = p.y + (RACK_TOP + RACK_H) * s;
  const floor = c.createLinearGradient(0, floorY, 0, floorY + 240);
  floor.addColorStop(0, '#120F3C');
  floor.addColorStop(1, '#06051A');
  c.fillStyle = floor;
  c.fillRect(-3000, floorY, W + 6000, 2000);
  c.save();
  c.globalAlpha = 0.22;
  c.translate(p.x, floorY * 2 - p.y + 2);
  c.scale(s, -s);
  rackRow(c, t, px * s * 0.4, 0);
  c.restore();
  const fade = c.createLinearGradient(0, floorY, 0, floorY + 150);
  fade.addColorStop(0, rgba('#0B0926', 0.2));
  fade.addColorStop(1, rgba('#06051A', 1));
  c.fillStyle = fade;
  c.fillRect(-3000, floorY, W + 6000, 2000);
  // the front row itself: the very racks the next level shows full frame
  withAffine(c, { s, x: p.x, y: p.y }, () => rackRow(c, t, px * s, 0));
  c.fillStyle = rgba('#8F88EA', 0.35);
  c.fillRect(-3000, floorY, W + 6000, 1.2);
}

function rackLevel(c: Ctx, { t, px, f }: Info) {
  c.fillStyle = '#0A0822';
  c.fillRect(-3000, -3000, W + 6000, H + 6000);
  streak(c, 800, 20, 1500, 120, L.cyan, 0.12);
  rackRow(c, t, px, 1);
  // the three sleds we are heading for light up, as if seen through
  const p = PORTALS[2];
  const a = seg(f, 0.05, 0.5) * (1 - seg(f, 0.75, 1));
  if (a > 0.01) {
    glow(c, p.x + p.w / 2, p.y + 79, 260, L.cyan, 0.45 * a);
    c.strokeStyle = rgba('#CFF6FF', 0.28 * a);
    c.lineWidth = 1.2;
    rr(c, p.x, p.y, p.w, 157.5, 6);
    c.stroke();
  }
}

// ------------------------------------------------------------------ levels 3 and 4: board and chip

/** The chip package, bare die showing, lit from within. Drawn at any size. */
function chipPackage(c: Ctx, cx: number, cy: number, size: number, px: number, t: number, lit: number) {
  const u = size / 660;
  const x = cx - size / 2;
  const y = cy - size / 2;
  // light escaping from under the package
  glow(c, cx, cy, size * (0.7 + 0.45 * lit), L.amber, 0.22 + 0.38 * lit);
  // substrate
  const sub = c.createLinearGradient(x, y, x + size, y + size);
  sub.addColorStop(0, '#1B2A52');
  sub.addColorStop(1, '#0F1838');
  c.fillStyle = sub;
  rr(c, x, y, size, size, 30 * u);
  c.fill();
  c.strokeStyle = rgba('#6E8AE6', 0.65);
  c.lineWidth = Math.max(1 / px, 2.5 * u);
  rr(c, x, y, size, size, 30 * u);
  c.stroke();
  const detail = px * u > 0.5;
  if (detail) {
    // gold contacts round the edge
    c.fillStyle = rgba(L.gold, 0.75);
    for (let i = 0; i < 26; i++) {
      const o = 46 * u + (i * (size - 92 * u)) / 25;
      for (const [dx, dy] of [[o, 20 * u], [o, size - 20 * u], [20 * u, o], [size - 20 * u, o]]) {
        circle(c, x + dx, y + dy, 4 * u);
        c.fill();
      }
    }
    // memory stacks either side of the die, capacitors above and below
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const bx = cx + side * 250 * u - 38 * u;
        const by = cy - 190 * u + k * 100 * u;
        const m = c.createLinearGradient(0, by, 0, by + 80 * u);
        m.addColorStop(0, '#3A3590');
        m.addColorStop(1, '#221F60');
        c.fillStyle = m;
        rr(c, bx, by, 76 * u, 80 * u, 7 * u);
        c.fill();
        c.fillStyle = rgba('#9E97F2', 0.6);
        c.fillRect(bx + 6 * u, by, 64 * u, 2.5 * u);
      }
    c.fillStyle = rgba('#8CA2F0', 0.5);
    for (let k = 0; k < 12; k++)
      for (const dy of [-262, 244]) {
        rr(c, cx - 196 * u + k * 34 * u, cy + dy * u, 20 * u, 14 * u, 3 * u);
        c.fill();
      }
  }
  // the die
  const d = 320 * u;
  const dx = cx - d / 2;
  const dy = cy - d / 2;
  glow(c, cx, cy, d * (0.85 + 0.5 * lit), L.amber, 0.5 + 0.45 * lit);
  c.fillStyle = '#2A1606';
  rr(c, dx, dy, d, d, 8 * u);
  c.fill();
  if (px * u > 0.35) {
    // the surface: blocks of structure, each breathing a little on its own
    const n = 16;
    const cell = d / n;
    const rand = prng(64);
    for (let r = 0; r < n; r++)
      for (let q = 0; q < n; q++) {
        const base = 0.35 + rand() * 0.5;
        const ph = rand() * TAU;
        const sp = 0.5 + rand() * 0.9;
        const a = clamp(base * (0.45 + 0.55 * lit) + 0.22 * lit * Math.sin(t * sp + ph));
        c.fillStyle = rgba(q % 5 === 0 || r % 7 === 3 ? '#FFE3A8' : L.amber, a);
        c.fillRect(dx + q * cell + cell * 0.1, dy + r * cell + cell * 0.1, cell * 0.8, cell * 0.8);
      }
  } else {
    c.fillStyle = rgba(L.amber, 0.6 + 0.3 * lit);
    c.fillRect(dx + d * 0.06, dy + d * 0.06, d * 0.88, d * 0.88);
  }
  c.strokeStyle = rgba('#FFE9C2', 0.75 + 0.25 * lit);
  c.lineWidth = Math.max(1 / px, 3 * u);
  rr(c, dx, dy, d, d, 8 * u);
  c.stroke();
  if (lit > 0.01) {
    glow(c, cx, cy, d * 1.25, '#FFE3A8', 0.5 * lit);
    streak(c, cx, cy, size * 1.25, 14 * u, '#FFEBC8', 0.5 * lit);
    streak(c, cx, cy, 14 * u, size * 0.95, '#FFEBC8', 0.32 * lit);
  }
}

const PACKAGES = [560, 780, 1000, 1220];

function board(c: Ctx, { t, px, glow: lit }: Info) {
  c.fillStyle = '#080719';
  c.fillRect(-3000, -3000, W + 6000, H + 6000);
  // the board
  const pcb = c.createLinearGradient(0, 60, 0, 840);
  pcb.addColorStop(0, '#12284A');
  pcb.addColorStop(1, '#0B1832');
  c.fillStyle = pcb;
  rr(c, 70, 50, 1460, 800, 18);
  c.fill();
  c.strokeStyle = rgba('#4E79D8', 0.5);
  c.lineWidth = 2;
  rr(c, 70, 50, 1460, 800, 18);
  c.stroke();
  // traces: bundles running between the parts
  const rand = prng(31);
  c.lineWidth = 1.6;
  for (let b = 0; b < 26; b++) {
    const y0 = 110 + rand() * 680;
    const x0 = 330 + rand() * 300;
    const len = 300 + rand() * 600;
    const jog = (rand() - 0.5) * 120;
    const lines = 3 + Math.floor(rand() * 5);
    for (let k = 0; k < lines; k++) {
      c.strokeStyle = rgba(L.cyan, 0.13);
      c.beginPath();
      c.moveTo(x0, y0 + k * 5);
      c.lineTo(x0 + len * 0.4, y0 + k * 5);
      c.lineTo(x0 + len * 0.4 + Math.abs(jog), y0 + k * 5 + jog);
      c.lineTo(x0 + len, y0 + k * 5 + jog);
      c.stroke();
    }
    // a pulse of data running along the bundle
    const u = (t * (0.18 + rand() * 0.2) + rand()) % 1;
    const px0 = x0 + len * u;
    const py0 = u < 0.4 ? y0 : u > 0.4 + Math.abs(jog) / len ? y0 + jog : y0 + jog * ((u - 0.4) * len) / Math.max(1, Math.abs(jog));
    glow(c, px0, py0 + lines * 2.5, 16, L.cyan, 0.7);
  }
  // fans
  for (const fy of [200, 450, 700]) {
    c.fillStyle = '#0A1022';
    circle(c, 200, fy, 100);
    c.fill();
    c.strokeStyle = rgba('#4E79D8', 0.5);
    c.lineWidth = 2;
    circle(c, 200, fy, 100);
    c.stroke();
    c.save();
    c.translate(200, fy);
    c.rotate(t * 1.1 + fy);
    c.fillStyle = rgba('#27407E', 0.9);
    for (let k = 0; k < 7; k++) {
      c.rotate(TAU / 7);
      c.beginPath();
      c.moveTo(14, -6);
      c.quadraticCurveTo(60, -34, 90, -8);
      c.quadraticCurveTo(58, 2, 14, 8);
      c.fill();
    }
    c.restore();
    c.fillStyle = '#1D2E60';
    circle(c, 200, fy, 22);
    c.fill();
    glow(c, 200, fy, 40, L.cyan, 0.35);
  }
  // memory sticks, both sides
  for (const mx of [344, 1346])
    for (let k = 0; k < 6; k++) {
      const x = mx + k * 26;
      c.fillStyle = '#231F62';
      rr(c, x, 150, 17, 600, 4);
      c.fill();
      c.fillStyle = rgba('#8E86F0', 0.55);
      for (let q = 0; q < 9; q++) c.fillRect(x + 3, 170 + q * 64, 11, 40);
      glow(c, x + 8, 150, 16, L.violet, 0.3 * twinkle(t, k + mx));
    }
  // power parts above and below each package
  for (const cx of PACKAGES)
    for (const cy of [310, 590]) {
      for (let k = 0; k < 5; k++) {
        c.fillStyle = '#1A2B58';
        rr(c, cx - 70 + k * 30, cy - 12, 22, 24, 4);
        c.fill();
        c.fillStyle = rgba('#7C98EC', 0.5);
        c.fillRect(cx - 70 + k * 30 + 3, cy - 12, 16, 2.5);
      }
      for (let k = 0; k < 6; k++) {
        c.fillStyle = rgba('#B8C6F6', 0.5);
        circle(c, cx - 62 + k * 25, cy + (cy < 450 ? -34 : 34), 6);
        c.fill();
      }
    }
  // the few slabs of silicon doing the actual work
  for (const cx of PACKAGES) chipPackage(c, cx, 450, 110, px, t, cx === 1000 ? lit : 0);
}

function chip(c: Ctx, { t, px, glow: lit }: Info) {
  const pcb = c.createRadialGradient(800, 450, 100, 800, 450, 1100);
  pcb.addColorStop(0, '#13294C');
  pcb.addColorStop(1, '#080F24');
  c.fillStyle = pcb;
  c.fillRect(-3000, -3000, W + 6000, H + 6000);
  // traces fanning out from under the package
  c.strokeStyle = rgba(L.cyan, 0.13);
  c.lineWidth = 2;
  for (let k = -24; k <= 24; k++) {
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(800 + side * 330, 450 + k * 11);
      c.lineTo(800 + side * 430, 450 + k * 11);
      c.lineTo(800 + side * (520 + Math.abs(k) * 6), 450 + k * 26);
      c.lineTo(800 + side * 1400, 450 + k * 26);
      c.stroke();
    }
  }
  chipPackage(c, 800, 450, 660, px, t, lit);
}

const LEVELS = [building, hall, rackLevel, board, chip];

export const zoom: Painter = (c, env) => {
  const t = env.t;
  const z = zoomAt(t);
  const lit = chipGlowAt(t);
  const { j, f, m } = zoomCamera(PORTALS, z);
  backdrop(c, env);
  const info = (i: number): Info => ({ t, px: m[i].s * env.k, f: i === j ? f : 0, glow: lit });

  // The whole picture rides up as we go indoors, and eases back at the end, so the subject
  // always sits above the words rather than under them.
  const gs = lerp(1, 0.8, seg(z, 3.1, 4, ease.io));
  const gy = lerp(450, 345, seg(z, 0.25, 1.2, ease.io));
  const G = { s: gs, x: 800 - 800 * gs, y: gy - 450 * gs };
  withAffine(c, G, () => withAffine(c, m[j], () => LEVELS[j](c, info(j))));
  if (j + 1 < LEVELS.length) {
    // The first wall is glass: the hall can be glimpsed through it from the very start.
    const a = j === 0 ? lerp(0.62, 1, seg(f, 0.05, 0.5, ease.sine)) : seg(f, 0.08, 0.6, ease.sine);
    layer(c, a, (g) => {
      const mm = m[j + 1];
      withAffine(g, G, () => {
        g.save();
        g.beginPath();
        g.rect(mm.x, mm.y, W * mm.s, H * mm.s);
        g.clip();
        withAffine(g, mm, () => LEVELS[j + 1](g, info(j + 1)));
        g.restore();
      });
    });
  }

  // air between the camera and the scene, and a breath of light as we pass through a wall
  dust(c, t, 13, 18, '#B9B2FF', 0.3);
  const pass = Math.sin(Math.PI * f) ** 2 * (j === 0 ? 0.16 : 0.07);
  if (pass > 0.004) glow(c, 800, gy, 1300, j === 0 ? L.cyan : '#6B5CE8', pass);
  if (lit > 0) glow(c, 800, gy, 1300, L.amber, 0.14 * lit);
  // a gentle vignette keeps the eye in the middle while everything rushes outwards
  const vig = c.createRadialGradient(800, gy - 20, 380, 800, gy - 20, 1050);
  vig.addColorStop(0, 'rgba(4,3,14,0)');
  vig.addColorStop(1, `rgba(4,3,14,${lerp(0.55, 0.7, Math.sin(Math.PI * f))})`);
  c.fillStyle = vig;
  c.fillRect(0, 0, W, H);
  grain(c, env);
};
