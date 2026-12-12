/**
 * Diorama range test: inside a bank. A model bank with its roof off: savers on the left send
 * coins in, the coins pile up in the vault, and the bank sends them out again on the right as
 * loans that turn into a house, a shop and a farm.
 *
 * Every coin on screen is one coin of the beat sheet: what arrives, what is in the vault and
 * what leaves always add up.
 */
import { clamp, ease, lerp, rgba, seg, TAU, layer, type Ctx } from '../canvas';
import { BANK, BANK_LABELS, bankOpenAt, BORROWERS, builtAt, COINS, SAVERS, vaultAt } from '../shots';
import type { Painter } from '../types';
import { backdrop, ball, box, cylinder, D, disc, fog, onFace, peg, plate, pool, pt, shadow, tag, tones, tooth, type Iso, type P2, type Tones } from './kit';

const B = 130; // half the bank's floor
const T = 9; // wall thickness
const WALL = 66; // a closed bank's walls
const LOW = 19; // the same walls, cut down so we can see in

// where things are (world units; x runs down-right, y down-left)
const LANE = 64; // savers queue along x at this y, and the door in the left wall is here
const SAVER_X = [-170, -204, -238];
const COUNTER = { x: -74, y: 26, w: 13, d: 78, h: 15 };
const VAULT = { x0: -B + T, y0: -B + T, size: 82, z: 5 }; // a steel floor in the far corner
const STACKS: [number, number][] = [
  [-98, -98],
  [-70, -98],
  [-98, -70],
  [-70, -70],
];
const COIN_R = 10.5;
const COIN_H = 4.2;
const EXIT = 62; // loans leave through a door in the right wall at this x
const DESK = { x: 24, y: -66, w: 76, d: 13, h: 15 };
const PLOTS: [number, number][] = [
  [-52, -232],
  [62, -250],
  [176, -232],
];
const PEG = 1.45; // people are drawn a little larger than life, so they can be seen
const VAULT_WALL = 52; // the vault's corner keeps its height when the rest is cut down
const PLOT = { w: 74, d: 62 };

type P3 = [number, number, number];

/** A point on a path of straight runs and hops. `hops[i]` is how high run i arcs (0 = it slides). */
function along(path: P3[], stops: number[], hops: number[], u: number): P3 {
  u = clamp(u);
  let i = 0;
  while (i < stops.length - 2 && u > stops[i + 1]) i++;
  const f = clamp((u - stops[i]) / (stops[i + 1] - stops[i]));
  const e = hops[i] ? f : ease.io(f);
  const a = path[i];
  const b = path[i + 1];
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e) + hops[i] * 4 * f * (1 - f)];
}

/** The slot a coin takes in the vault: stacks fill in turn. */
const slot = (n: number): P3 => {
  const [x, y] = STACKS[n % STACKS.length];
  return [x, y, VAULT.z + Math.floor(n / STACKS.length) * COIN_H];
};

function coin(c: Ctx, iso: Iso, p: P3, alpha = 1) {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha *= alpha;
  cylinder(c, iso, p[0], p[1], p[2], COIN_R, COIN_H, D.butter);
  disc(c, iso, p[0], p[1], p[2] + COIN_H + 0.1, COIN_R * 0.62, '#FFE3A0');
  c.restore();
}
const coinShadow = (c: Ctx, iso: Iso, p: P3, floor = 0) => disc(c, iso, p[0] + (p[2] - floor) * 0.3, p[1], floor + 0.2, COIN_R * 1.05, rgba(D.shade, 0.2));

/** A pitched roof: the ridge runs along x. */
function gable(c: Ctx, iso: Iso, x: number, y: number, z: number, w: number, d: number, h: number, color: string) {
  const t = tones(color);
  const quad = (pts: P2[], fill: string) => {
    c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = fill;
    c.lineWidth = 1.5;
    c.lineJoin = 'round';
    c.stroke();
  };
  const r0 = pt(iso, x, y + d / 2, z + h);
  const r1 = pt(iso, x + w, y + d / 2, z + h);
  quad([pt(iso, x, y, z), pt(iso, x + w, y, z), r1, r0], t.top);
  quad([pt(iso, x, y + d, z), pt(iso, x + w, y + d, z), r1, r0], t.left);
  quad([pt(iso, x + w, y, z), pt(iso, x + w, y + d, z), r1], t.right);
}

/** What each borrower builds with the loan. `p` is how far it has got. */
function project(c: Ctx, iso: Iso, k: number, p: number, t: number) {
  const [px, py] = PLOTS[k];
  const x = px - PLOT.w / 2;
  const y = py - PLOT.d / 2;
  // the plot: staked out and waiting
  plate(c, iso, x, y, 0.3, PLOT.w, PLOT.d, rgba('#C9CEFF', 0.55), 3);
  for (const [cx, cy] of [[x + 3, y + 3], [x + PLOT.w - 3, y + 3], [x + 3, y + PLOT.d - 3], [x + PLOT.w - 3, y + PLOT.d - 3]]) box(c, iso, cx - 1.2, cy - 1.2, 0, 2.4, 2.4, 6, D.cream);
  const rise = (from: number, to: number) => ease.out(seg(p, from, to));
  if (k === 0) {
    // a house: walls go up, then the roof, then a door and a lit window
    const h = 26 * rise(0.02, 0.62);
    if (h > 0.4) {
      shadow(c, iso, x + 14, y + 12, 0, 46, 38, h, 0.2);
      box(c, iso, x + 14, y + 12, 0, 46, 38, h, D.cream, 2);
      const roof = rise(0.6, 0.86);
      if (roof > 0) gable(c, iso, x + 11, y + 9, h + (1 - roof) * 22, 52, 44, 17 * roof, D.coral);
      const trim = rise(0.82, 1);
      if (trim > 0) {
        onFace(c, iso, [x + 14, y + 50, 0], 'left', () => {
          c.globalAlpha = trim;
          c.fillStyle = D.indigo;
          c.beginPath();
          c.roundRect(8, 0, 9, 15, 2);
          c.fill();
          c.fillStyle = D.butter;
          c.beginPath();
          c.roundRect(26, 9, 12, 10, 2);
          c.fill();
        });
      }
    }
  } else if (k === 1) {
    // a shop: a box, a flat roof, then a striped awning over the front
    const h = 23 * rise(0.02, 0.6);
    if (h > 0.4) {
      shadow(c, iso, x + 10, y + 12, 0, 54, 38, h, 0.2);
      box(c, iso, x + 10, y + 12, 0, 54, 38, h, D.mint, 2);
      const roof = rise(0.55, 0.78);
      if (roof > 0) box(c, iso, x + 8, y + 10, h + (1 - roof) * 16, 58, 42, 3.4, D.cream, 2);
      const trim = rise(0.76, 1);
      if (trim > 0) {
        onFace(c, iso, [x + 10, y + 50, 0], 'left', () => {
          c.globalAlpha = trim;
          c.fillStyle = D.indigo;
          c.beginPath();
          c.roundRect(5, 0, 10, 13, 2);
          c.fill();
          c.fillStyle = '#FFF8EA';
          c.beginPath();
          c.roundRect(20, 5, 29, 10, 2);
          c.fill();
        });
        // the awning: stripes of butter and cream, sloping out over the pavement
        for (let i = 0; i < 6; i++) {
          const ax = x + 10 + i * 9;
          const a = pt(iso, ax, y + 50, h - 2);
          const b = pt(iso, ax + 9, y + 50, h - 2);
          const e = pt(iso, ax + 9, y + 50 + 11 * trim, h - 8);
          const f = pt(iso, ax, y + 50 + 11 * trim, h - 8);
          c.beginPath();
          [a, b, e, f].forEach(([qx, qy], j) => (j ? c.lineTo(qx, qy) : c.moveTo(qx, qy)));
          c.closePath();
          c.fillStyle = i % 2 ? '#FFF8EA' : D.coral;
          c.fill();
        }
      }
    }
  } else {
    // a farm: furrows first, then a crop that comes up row by row, then a barn
    for (let i = 0; i < 5; i++) {
      const fy = y + 8 + i * 10;
      const row = rise(0.02 + i * 0.07, 0.2 + i * 0.07);
      if (row <= 0) continue;
      plate(c, iso, x + 5, fy, 0.5, 40 * row, 5, '#8E78C8', 2);
      const crop = rise(0.3 + i * 0.08, 0.6 + i * 0.08);
      if (crop <= 0) continue;
      for (let j = 0; j < 6; j++) {
        const sway = 0.5 * Math.sin(t * 1.3 + i + j);
        const [sx, sy] = pt(iso, x + 9 + j * 6.4 + sway, fy + 2.5, 3.4 * crop);
        ball(c, sx, sy, 3.5 * crop * iso.s, j % 2 ? D.mint : '#9BE8CE');
      }
    }
    const h = 22 * rise(0.5, 0.86);
    if (h > 0.4) {
      shadow(c, iso, x + 49, y + 10, 0, 22, 34, h, 0.2);
      box(c, iso, x + 49, y + 10, 0, 22, 34, h, D.coral, 2);
      const roof = rise(0.84, 1);
      if (roof > 0) box(c, iso, x + 47, y + 8, h + (1 - roof) * 14, 26, 38, 3.4, D.cream, 2);
    }
  }
}

export const bank: Painter = (c, env) => {
  const t = env.t;
  const open = bankOpenAt(t);
  const wall = lerp(WALL, LOW, open);
  const s = 1.72;
  const iso: Iso = { ox: 790, oy: 372, s };

  backdrop(c, env);

  // ---- the board the model stands on, with the two paths money takes
  const [gx, gy] = pt(iso, -20, -40, 0);
  pool(c, gx, gy + 60, 820, 470, D.shade, 0.3);
  box(c, iso, -300, -310, -14, 560, 540, 14, D.table, 10);
  plate(c, iso, -292, -302, 0.1, 544, 524, '#939CF7', 8);
  const path = '#B4BBFF';
  plate(c, iso, -292, LANE - 15, 0.2, 292 - B, 30, path, 4);
  plate(c, iso, EXIT - 15, -196, 0.2, 30, 196 - B, path, 4);
  plate(c, iso, PLOTS[0][0] - 20, -206, 0.2, PLOTS[2][0] - PLOTS[0][0] + 40, 22, path, 4);

  // ---- behind the bank: the borrowers and what they are building
  const BORROWER_SHIRTS = [D.butter, D.coral, D.mint];
  for (let k = 0; k < BORROWERS; k++) {
    project(c, iso, k, builtAt(k, t), t);
    const [px, py] = PLOTS[k];
    const bx = px + PLOT.w / 2 - 4;
    const by = py + PLOT.d / 2 + 13;
    // a little hop of joy each time a loan lands
    let hop = 0;
    for (const cn of COINS) if (cn.borrower === k && cn.tOut !== Infinity) hop = Math.max(hop, hopAt(t - cn.tOut - BANK.outTrip));
    disc(c, iso, bx + 4, by, 0.3, 8, rgba(D.shade, 0.22));
    peg(c, iso, bx, by, hop * 7, BORROWER_SHIRTS[k], D.cream, PEG);
  }

  // ---- the savers, in a queue outside the door
  const SAVER_SHIRTS = [D.coral, '#A9C4FF', D.mint];
  for (let k = SAVERS - 1; k >= 0; k--) {
    let toss = 0;
    for (const cn of COINS) if (cn.saver === k) toss = Math.max(toss, hopAt(t - cn.tIn + 0.12));
    disc(c, iso, SAVER_X[k] + 4, LANE, 0.3, 8, rgba(D.shade, 0.22));
    peg(c, iso, SAVER_X[k], LANE, toss * 5, SAVER_SHIRTS[k], D.cream, PEG);
  }

  // ---- the bank: floor, then the two far walls
  const floorTone = '#FFF8EA';
  box(c, iso, -B, -B, -6, 2 * B, 2 * B, 6, D.cream, 3);
  plate(c, iso, -B + T, -B + T, 0.1, 2 * B - T, 2 * B - T, floorTone);
  // tiles
  c.strokeStyle = rgba('#E9D6BE', 0.9);
  c.lineWidth = 1.2;
  c.beginPath();
  for (let v = -B + T + 30; v < B; v += 30) {
    const a = pt(iso, v, -B + T, 0.2);
    const b = pt(iso, v, B, 0.2);
    const e = pt(iso, -B + T, v, 0.2);
    const f = pt(iso, B, v, 0.2);
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.moveTo(e[0], e[1]);
    c.lineTo(f[0], f[1]);
  }
  c.stroke();
  // a rug in the hall
  plate(c, iso, -14, 8, 0.3, 104, 86, '#FFB8A4', 6);
  plate(c, iso, -6, 16, 0.4, 88, 70, D.coral, 5);
  // the lines money follows across the floor: in to the vault, out to the door
  const dots = (pts: P2[], from: number, color: string) => {
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d0 = 4; d0 < len; d0 += 11) {
        const a = seg(t, from + n * 0.03, from + n * 0.03 + 0.4);
        n++;
        if (a <= 0) continue;
        disc(c, iso, lerp(ax, bx, d0 / len), lerp(ay, by, d0 / len), 0.5, 2.1, rgba(color, a));
      }
    }
  };
  dots([[-50, 44], [-84, -4], [-84, -36]], BANK.depositsFrom - 0.6, '#E9B94A');
  dots([[-34, -84], [EXIT, -84], [EXIT, -B + T]], BANK.loansFrom - 0.6, '#E9B94A');

  const wallTone: Tones = { top: '#FFF8EA', left: tones(D.cream).left, right: tones(D.cream).right };
  const vaultWall = lerp(WALL, VAULT_WALL, open);
  const vaultEnd = VAULT.x0 + VAULT.size + 4;
  // the right wall (along x, at the back), with the door the loans leave by
  box(c, iso, -B, -B, 0, vaultEnd + B, T, vaultWall, wallTone, 2);
  box(c, iso, vaultEnd, -B, 0, EXIT - 17 - vaultEnd, T, wall, wallTone, 2);
  box(c, iso, EXIT + 17, -B, 0, B - EXIT - 17, T, wall, wallTone, 2);
  // the left wall (along y), with the door the deposits come in by
  box(c, iso, -B, -B, 0, T, vaultEnd + B, vaultWall, wallTone, 2);
  box(c, iso, -B, vaultEnd, 0, T, LANE - 20 - vaultEnd, wall, wallTone, 2);
  box(c, iso, -B, LANE + 20, 0, T, B - LANE - 20, wall, wallTone, 2);

  // ---- the vault: a steel floor in the far corner, a round door on the wall behind it
  box(c, iso, VAULT.x0, VAULT.y0, 0, VAULT.size, VAULT.size, VAULT.z, '#7F8AE0', 3);
  plate(c, iso, VAULT.x0 + 5, VAULT.y0 + 5, VAULT.z + 0.1, VAULT.size - 10, VAULT.size - 10, '#99A3F0', 3);
  {
    // the vault door, drawn on the inside of the right wall
    onFace(c, iso, [VAULT.x0 + VAULT.size / 2, -B + T, VAULT.z], 'left', () => {
      const r = 20;
      const cy = r + 3;
      c.fillStyle = D.slate;
      c.beginPath();
      c.arc(0, cy, r, 0, TAU);
      c.fill();
      c.fillStyle = '#6C68C4';
      c.beginPath();
      c.arc(0, cy, r * 0.74, 0, TAU);
      c.fill();
      c.strokeStyle = D.cream;
      c.lineWidth = r * 0.1;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3 + t * 0.15;
        c.moveTo(-Math.cos(a) * r * 0.5, cy - Math.sin(a) * r * 0.5);
        c.lineTo(Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5);
      }
      c.stroke();
      c.fillStyle = D.cream;
      c.beginPath();
      c.arc(0, cy, r * 0.16, 0, TAU);
      c.fill();
    });
  }

  // ---- coins: in the vault, on their way in, on their way out
  const inPath = (k: number, n: number): [P3[], number[], number[]] => [
    [[SAVER_X[k] + 6, LANE, 17], [COUNTER.x + COUNTER.w / 2, LANE, COUNTER.h + 0.5], [-50, 44, 0.6], [-84, -4, 0.6], [-84, -36, VAULT.z + 0.6], slot(n)],
    [0, 0.3, 0.42, 0.68, 0.8, 1],
    [22 + k * 6, 5, 0, 4, 9],
  ];
  const outPath = (k: number, n: number): [P3[], number[], number[]] => [
    [slot(n), [-34, -84, 0.6], [EXIT, -84, 0.6], [EXIT, -B - 22, 0.6], [EXIT, -205, 0.6], [PLOTS[k][0], PLOTS[k][1], 4]],
    [0, 0.14, 0.42, 0.56, 0.68, 1],
    [8, 0, 0, 0, 24 + Math.abs(k - 1) * 8],
  ];
  // the pile: coins that have arrived and not left
  const pile = vaultAt(t);
  for (let n = 0; n < pile; n++) coin(c, iso, slot(n));
  // moving coins, far ones first
  const moving: { depth: number; p: P3; floor: number }[] = [];
  for (const cn of COINS) {
    const uIn = (t - cn.tIn) / BANK.inTrip;
    if (uIn > 0 && uIn < 1) {
      const [pts, stops, hops] = inPath(cn.saver, vaultAt(cn.tIn + BANK.inTrip - 0.001));
      const p = along(pts, stops, hops, uIn);
      moving.push({ depth: p[0] + p[1], p, floor: 0 });
    }
    const uOut = (t - cn.tOut) / BANK.outTrip;
    if (uOut > 0 && uOut < 1) {
      const [pts, stops, hops] = outPath(cn.borrower, vaultAt(cn.tOut + 0.001));
      const p = along(pts, stops, hops, uOut);
      moving.push({ depth: p[0] + p[1], p, floor: 0 });
    }
  }
  moving.sort((a, b) => a.depth - b.depth);
  for (const m of moving) coinShadow(c, iso, m.p, m.floor);

  // ---- inside: the counter where deposits are taken, the desk where loans are signed, people
  const inside: { depth: number; draw: () => void }[] = [];
  inside.push({
    depth: -1000, // furniture goes down first: everyone inside stands on the near side of it
    draw: () => {
      shadow(c, iso, COUNTER.x, COUNTER.y, 0, COUNTER.w, COUNTER.d, COUNTER.h, 0.16);
      box(c, iso, COUNTER.x, COUNTER.y, 0, COUNTER.w, COUNTER.d, COUNTER.h, D.coral, 2);
      plate(c, iso, COUNTER.x - 1.5, COUNTER.y - 1.5, COUNTER.h, COUNTER.w + 3, COUNTER.d + 3, D.cream, 2);
    },
  });
  inside.push({
    depth: -999,
    draw: () => {
      shadow(c, iso, DESK.x, DESK.y, 0, DESK.w, DESK.d, DESK.h, 0.16);
      box(c, iso, DESK.x, DESK.y, 0, DESK.w, DESK.d, DESK.h, D.mint, 2);
      plate(c, iso, DESK.x - 1.5, DESK.y - 1.5, DESK.h, DESK.w + 3, DESK.d + 3, D.cream, 2);
    },
  });
  // the teller nods at each deposit; the loan officer at each loan
  let nodIn = 0;
  let nodOut = 0;
  for (const cn of COINS) {
    nodIn = Math.max(nodIn, hopAt(t - cn.tIn - BANK.inTrip * 0.3));
    if (cn.tOut !== Infinity) nodOut = Math.max(nodOut, hopAt(t - cn.tOut - BANK.outTrip * 0.3));
  }
  const person = (x: number, y: number, hop: number, shirt: string) => ({
    depth: x + y,
    draw: () => {
      disc(c, iso, x + 4, y, 0.3, 8, rgba(D.shade, 0.2));
      peg(c, iso, x, y, hop * 4, shirt, D.cream, PEG);
    },
  });
  inside.push(person(COUNTER.x + COUNTER.w + 14, LANE, nodIn, D.indigo));
  inside.push(person(DESK.x + 40, DESK.y + DESK.d + 14, nodOut, D.indigo));
  // customers waiting in the hall, and two plants
  inside.push(person(26, 70, 0, '#A9C4FF'));
  inside.push(person(70, 40, 0, D.butter));
  for (const [px, py] of [[106, 108], [-104, 108]]) {
    inside.push({
      depth: px + py,
      draw: () => {
        cylinder(c, iso, px, py, 0, 6, 8, D.coral);
        const [sx, sy] = pt(iso, px, py, 17);
        ball(c, sx, sy, 10 * s, D.mint);
      },
    });
  }
  for (const m of moving) inside.push({ depth: m.depth + 6, draw: () => coin(c, iso, m.p) });
  inside.sort((a, b) => a.depth - b.depth);
  for (const it of inside) it.draw();

  // ---- the two near walls: full height while the bank is shut, a kerb once it is open
  const near = lerp(WALL, 4, open);
  const frontTone: Tones = { top: '#FFF8EA', left: tones(D.cream).left, right: tones(D.cream).right };
  box(c, iso, -B, B - T, 0, 2 * B, T, near, frontTone, 2);
  box(c, iso, B - T, -B, 0, T, 2 * B, near, frontTone, 2);
  // what a shut bank looks like from outside: columns, a door, a roof. It lifts away as we look in.
  layer(c, 1 - seg(open, 0.1, 0.8), (g) => {
    const lift = open * 90;
    for (let i = 0; i < 5; i++) {
      cylinder(g, iso, -B + 26 + i * 52, B + 7, 0, 7, WALL - 6, '#FFF8EA');
      cylinder(g, iso, B + 7, -B + 26 + i * 52, 0, 7, WALL - 6, '#FFF8EA');
    }
    onFace(g, iso, [-B, B, 0], 'left', () => {
      g.fillStyle = D.indigo;
      g.beginPath();
      g.roundRect(B - 16, 0, 32, 40, [0, 0, 12, 12]);
      g.fill();
    });
    box(g, iso, -B - 8, -B - 8, WALL + lift, 2 * B + 24, 2 * B + 24, 9, D.coral, 3);
    box(g, iso, -B + 6, -B + 6, WALL + 9 + lift, 2 * B - 4, 2 * B - 4, 7, D.cream, 3);
  });

  // ---- the two words of the shot
  const [dx, dy] = pt(iso, (SAVER_X[0] + COUNTER.x) / 2 - 10, LANE, 56);
  tag(c, BANK_LABELS.in, dx, dy, seg(t, BANK.depositsFrom + 0.2, BANK.depositsFrom + 0.7), D.butter);
  const [lx, ly] = pt(iso, EXIT, -212, 62);
  tag(c, BANK_LABELS.out, lx, ly, seg(t, BANK.loansFrom + 0.2, BANK.loansFrom + 0.7), D.butter);

  fog(c);
  tooth(c, env);
};

/** A quick hop or nod: up and back within about half a second of `dt` = 0. */
function hopAt(dt: number): number {
  if (dt <= 0 || dt >= 0.5) return 0;
  return Math.sin((dt / 0.5) * Math.PI) ** 2;
}
