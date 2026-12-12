/**
 * Lumen range test: inside a bank. A cross-section at night. Money is the light: coins are the
 * brightest things in the frame, the vault glows with however many it holds, and what the
 * loans build is dark until the money reaches it.
 *
 * Every coin on screen is one coin of the beat sheet: what arrives, what is in the vault and
 * what leaves always add up.
 */
import { circle, clamp, ease, layer, lerp, prng, rgba, rr, seg, TAU, type Ctx } from '../canvas';
import { BANK, BANK_LABELS, bankOpenAt, BORROWERS, builtAt, COINS, SAVERS, vaultAt } from '../shots';
import type { Painter } from '../types';
import { backdrop, glow, grain, haze, L, label, streak } from './kit';

const GY = 548; // the ground, outside and in
const X0 = 478; // the bank's outer walls
const X1 = 1122;
const TOP = 196; // the ceiling inside
const VX = 800; // the vault
const VY = 392;
const VR = 104;
const SAVER_X = [362, 248, 134];
const COUNTER_X = 598;
const DESK_X = 1002;
const PLOT_X = [1228, 1368, 1508];
const HAND = 86; // how high a saver holds a coin

type P2 = [number, number];

/** A point on a path of straight runs and hops. `hops[i]` is how high run i arcs (0 = it glides). */
function along(path: P2[], stops: number[], hops: number[], u: number): P2 {
  u = clamp(u);
  let i = 0;
  while (i < stops.length - 2 && u > stops[i + 1]) i++;
  const f = clamp((u - stops[i]) / (stops[i + 1] - stops[i]));
  const e = hops[i] ? f : ease.io(f);
  return [lerp(path[i][0], path[i + 1][0], e), lerp(path[i][1], path[i + 1][1], e) - hops[i] * 4 * f * (1 - f)];
}

/** The slot a coin takes in the vault: four stacks, filled in turn. */
const slot = (n: number): P2 => [VX + (n % 4) * 34 - 51, VY + 70 - Math.floor(n / 4) * 10];

const inPath = (k: number, n: number): [P2[], number[], number[]] => [
  [[SAVER_X[k] + 16, GY - HAND], [COUNTER_X, GY - 82], [VX - 40, VY - 30], slot(n)],
  [0, 0.42, 0.8, 1],
  [70 + k * 34, 86, 0],
];
const outPath = (k: number, n: number): [P2[], number[], number[]] => [
  [slot(n), [VX + 40, VY - 30], [DESK_X, GY - 82], [PLOT_X[k], GY - 96]],
  [0, 0.2, 0.56, 1],
  [0, 86, 96 + k * 30],
];

/** A coin lying in the vault: a short bar of gold, seen edge on. */
function stacked(c: Ctx, p: P2) {
  const g = c.createLinearGradient(0, p[1] - 4, 0, p[1] + 4);
  g.addColorStop(0, '#FFE9B0');
  g.addColorStop(0.45, L.amber);
  g.addColorStop(1, '#B86A1E');
  c.fillStyle = g;
  rr(c, p[0] - 14, p[1] - 4, 28, 8, 4);
  c.fill();
}

/** A coin in flight: a point of light with a short tail along the way it came. */
function flying(c: Ctx, pts: P2[]) {
  for (let i = pts.length - 1; i >= 1; i--) {
    const a = 1 - i / pts.length;
    glow(c, pts[i][0], pts[i][1], 16 * a + 6, L.amber, 0.5 * a);
  }
  const [x, y] = pts[0];
  glow(c, x, y, 62, L.amber, 0.7);
  glow(c, x, y, 22, L.hot, 1);
  c.fillStyle = '#FFF6E0';
  circle(c, x, y, 5.2);
  c.fill();
  c.strokeStyle = rgba('#FFC66B', 0.9);
  c.lineWidth = 1.6;
  circle(c, x, y, 7.4);
  c.stroke();
}

/** A person, as simple as it gets: a body and a head, edged by whatever light is nearest. */
function person(c: Ctx, x: number, h: number, facing: 1 | -1, lit: number, rise = 0, color = L.amber) {
  const y = GY - rise;
  const w = h * 0.34;
  c.fillStyle = L.body;
  c.beginPath();
  c.moveTo(x - w * 0.5, y);
  c.lineTo(x - w * 0.42, y - h * 0.56);
  c.quadraticCurveTo(x - w * 0.4, y - h * 0.74, x, y - h * 0.75);
  c.quadraticCurveTo(x + w * 0.4, y - h * 0.74, x + w * 0.42, y - h * 0.56);
  c.lineTo(x + w * 0.5, y);
  c.closePath();
  c.fill();
  circle(c, x, y - h * 0.88, h * 0.12);
  c.fill();
  // the edge that faces the light
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba(color, 0.25 + 0.7 * lit);
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x + facing * w * 0.5, y - 2);
  c.lineTo(x + facing * w * 0.42, y - h * 0.56);
  c.quadraticCurveTo(x + facing * w * 0.4, y - h * 0.74, x + facing * w * 0.12, y - h * 0.752);
  c.stroke();
  c.beginPath();
  c.arc(x, y - h * 0.88, h * 0.12, facing > 0 ? -1.2 : Math.PI - 0.9, facing > 0 ? 0.9 : Math.PI + 1.2);
  c.stroke();
  c.restore();
}

/** A hanging lamp and the cone of light under it. */
function lamp(c: Ctx, x: number, on: number) {
  c.strokeStyle = rgba(L.line, 0.5);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x, TOP);
  c.lineTo(x, TOP + 46);
  c.stroke();
  c.fillStyle = L.mid;
  c.beginPath();
  c.moveTo(x - 26, TOP + 62);
  c.quadraticCurveTo(x, TOP + 30, x + 26, TOP + 62);
  c.closePath();
  c.fill();
  if (on <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const cone = c.createLinearGradient(0, TOP + 62, 0, GY);
  cone.addColorStop(0, rgba(L.amber, 0.2 * on));
  cone.addColorStop(1, rgba(L.amber, 0.015 * on));
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(x - 24, TOP + 62);
  c.lineTo(x + 24, TOP + 62);
  c.lineTo(x + 150, GY);
  c.lineTo(x - 150, GY);
  c.closePath();
  c.fill();
  c.restore();
  glow(c, x, TOP + 64, 70, L.amber, 0.8 * on);
  glow(c, x, TOP + 64, 18, L.hot, on);
  haze(c, x, GY + 2, 170, 20, L.amber, 0.34 * on);
}

/** What each borrower builds. Dark and only staked out until the money arrives. `p` is how far it has got. */
function project(c: Ctx, k: number, p: number, t: number) {
  const x = PLOT_X[k];
  const up = (from: number, to: number) => ease.out(seg(p, from, to));
  // the plot, staked out
  c.save();
  c.strokeStyle = rgba(L.line, 0.5 * (1 - seg(p, 0.5, 1) * 0.7));
  c.lineWidth = 1.4;
  c.setLineDash([5, 7]);
  c.beginPath();
  if (k === 0) {
    c.moveTo(x - 50, GY);
    c.lineTo(x - 50, GY - 72);
    c.lineTo(x, GY - 118);
    c.lineTo(x + 50, GY - 72);
    c.lineTo(x + 50, GY);
  } else if (k === 1) c.rect(x - 56, GY - 84, 112, 84);
  else {
    c.moveTo(x - 60, GY);
    c.lineTo(x + 60, GY);
    c.moveTo(x + 8, GY);
    c.lineTo(x + 8, GY - 66);
    c.lineTo(x + 34, GY - 92);
    c.lineTo(x + 60, GY - 66);
    c.lineTo(x + 60, GY);
  }
  c.stroke();
  c.restore();
  if (p <= 0.001) return;
  const wall = c.createLinearGradient(0, GY - 120, 0, GY);
  wall.addColorStop(0, L.mid);
  wall.addColorStop(1, L.body);
  c.fillStyle = wall;
  c.strokeStyle = rgba(L.line, 0.8);
  c.lineWidth = 1.5;
  if (k === 0) {
    // a house: walls rise, the roof closes, and then someone is home
    const h = 72 * up(0.02, 0.6);
    c.fillRect(x - 50, GY - h, 100, h);
    c.strokeRect(x - 50, GY - h, 100, h);
    edge(c, x - 50, x + 50, GY - h, seg(p, 0.02, 0.1) * (1 - seg(p, 0.56, 0.7)));
    const roof = up(0.56, 0.84);
    if (roof > 0) {
      c.fillStyle = L.hi;
      c.beginPath();
      c.moveTo(x - 60, GY - h);
      c.lineTo(x, GY - h - 50 * roof);
      c.lineTo(x + 60, GY - h);
      c.closePath();
      c.fill();
      c.stroke();
    }
    const home = up(0.82, 1);
    if (home > 0) {
      for (const wx of [x - 30, x + 10]) {
        c.fillStyle = rgba(L.gold, home);
        rr(c, wx, GY - 56, 20, 22, 3);
        c.fill();
        glow(c, wx + 10, GY - 45, 60, L.amber, 0.55 * home);
      }
      c.fillStyle = L.deep;
      rr(c, x - 8, GY - 30, 16, 30, 3);
      c.fill();
    }
  } else if (k === 1) {
    // a shop: the box, an awning, and then the sign comes on
    const h = 84 * up(0.02, 0.58);
    c.fillRect(x - 56, GY - h, 112, h);
    c.strokeRect(x - 56, GY - h, 112, h);
    edge(c, x - 56, x + 56, GY - h, seg(p, 0.02, 0.1) * (1 - seg(p, 0.54, 0.7)));
    const awning = up(0.54, 0.8);
    if (awning > 0) {
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 ? L.hi : L.violet;
        c.beginPath();
        c.moveTo(x - 60 + i * 20, GY - 56);
        c.lineTo(x - 40 + i * 20, GY - 56);
        c.lineTo(x - 40 + i * 20, GY - 56 + 16 * awning);
        c.quadraticCurveTo(x - 50 + i * 20, GY - 50 + 22 * awning, x - 60 + i * 20, GY - 56 + 16 * awning);
        c.closePath();
        c.fill();
      }
    }
    const open = up(0.78, 1);
    if (open > 0) {
      c.fillStyle = rgba(L.cyan, 0.85 * open);
      rr(c, x - 36, GY - 76, 72, 12, 6);
      c.fill();
      glow(c, x, GY - 70, 90, L.cyan, 0.5 * open);
      c.fillStyle = rgba(L.gold, 0.9 * open);
      rr(c, x - 44, GY - 34, 50, 26, 3);
      c.fill();
      glow(c, x - 19, GY - 22, 70, L.amber, 0.5 * open);
      c.fillStyle = L.deep;
      rr(c, x + 18, GY - 36, 20, 36, 3);
      c.fill();
    }
  } else {
    // a farm: rows of something green come up, then the barn, then its lamp
    for (let i = 0; i < 5; i++) {
      const g = up(0.04 + i * 0.09, 0.4 + i * 0.09);
      if (g <= 0) continue;
      const sx = x - 54 + i * 13;
      const sway = 2 * Math.sin(t * 1.2 + i);
      c.strokeStyle = rgba(L.cyan, 0.9);
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sx, GY);
      c.quadraticCurveTo(sx + sway * 0.5, GY - 16 * g, sx + sway, GY - 30 * g);
      c.moveTo(sx, GY - 12 * g);
      c.lineTo(sx + 6, GY - 20 * g);
      c.moveTo(sx, GY - 9 * g);
      c.lineTo(sx - 6, GY - 16 * g);
      c.stroke();
      glow(c, sx + sway, GY - 30 * g, 16, L.cyan, 0.6 * g);
    }
    const h = 66 * up(0.44, 0.82);
    if (h > 0.5) {
      c.fillStyle = wall;
      c.strokeStyle = rgba(L.line, 0.8);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x + 8, GY);
      c.lineTo(x + 8, GY - h);
      c.lineTo(x + 34, GY - h - 26 * (h / 66));
      c.lineTo(x + 60, GY - h);
      c.lineTo(x + 60, GY);
      c.closePath();
      c.fill();
      c.stroke();
      edge(c, x + 8, x + 60, GY - h, seg(p, 0.44, 0.52) * (1 - seg(p, 0.8, 0.9)));
      const lampOn = up(0.84, 1);
      if (lampOn > 0) {
        c.fillStyle = rgba(L.gold, lampOn);
        c.beginPath();
        c.roundRect(x + 24, GY - 40, 20, 40, [10, 10, 0, 0]);
        c.fill();
        glow(c, x + 34, GY - 26, 70, L.amber, 0.55 * lampOn);
      }
    }
  }
  // the ground in front of it catches the light of what it has become
  haze(c, x, GY + 4, 110, 14, k === 1 ? L.cyan : L.amber, 0.3 * seg(p, 0.8, 1));
}

/** The top of a wall while it is still going up: the newest course is the one that glows. */
function edge(c: Ctx, x0: number, x1: number, y: number, a: number) {
  if (a <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba(L.gold, 0.9 * a);
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x1, y);
  c.stroke();
  c.restore();
  haze(c, (x0 + x1) / 2, y, (x1 - x0) * 0.8, 26, L.amber, 0.5 * a);
}

/** A quick lift: up and back within about half a second of `dt` = 0. */
const hopAt = (dt: number) => (dt <= 0 || dt >= 0.5 ? 0 : Math.sin((dt / 0.5) * Math.PI) ** 2);

export const bank: Painter = (c, env) => {
  const t = env.t;
  const open = bankOpenAt(t);
  const pile = vaultAt(t);
  // how brightly the vault shines: with every coin it holds
  const gold = clamp(pile / 14);

  backdrop(c, env, '#191446', 0.5, 0.5);
  {
    const rand = prng(91);
    for (let i = 0; i < 70; i++) {
      const x = rand() * 1600;
      const y = rand() * 170;
      c.fillStyle = rgba('#DAD4FF', (0.2 + rand() * 0.5) * (0.7 + 0.3 * Math.sin(t * (0.4 + rand()) + i)));
      circle(c, x, y, 0.6 + rand() * 0.9);
      c.fill();
    }
  }
  // the ground
  const ground = c.createLinearGradient(0, GY, 0, 900);
  ground.addColorStop(0, '#15123C');
  ground.addColorStop(0.3, '#0B0924');
  ground.addColorStop(1, '#06051A');
  c.fillStyle = ground;
  c.fillRect(0, GY, 1600, 900 - GY);
  c.strokeStyle = rgba(L.line, 0.5);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, GY);
  c.lineTo(1600, GY);
  c.stroke();

  // ---- the bank's shell: a roof, a beam, two walls with a doorway in each
  const shell = () => {
    const body = c.createLinearGradient(0, 80, 0, GY);
    body.addColorStop(0, L.mid);
    body.addColorStop(1, L.body);
    c.fillStyle = body;
    c.strokeStyle = rgba(L.line, 0.7);
    c.lineWidth = 1.6;
    // pediment and beam
    c.beginPath();
    c.moveTo(X0 - 34, TOP - 26);
    c.lineTo(VX, 84);
    c.lineTo(X1 + 34, TOP - 26);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillRect(X0 - 24, TOP - 26, X1 - X0 + 48, 26);
    c.strokeRect(X0 - 24, TOP - 26, X1 - X0 + 48, 26);
    // walls: the doorways are the gaps below
    for (const x of [X0 - 14, X1 - 14]) {
      c.fillRect(x, TOP, 28, GY - TOP - 130);
      c.strokeRect(x, TOP, 28, GY - TOP - 130);
    }
    // steps
    c.fillRect(X0 - 40, GY - 6, 60, 6);
    c.fillRect(X1 - 20, GY - 6, 60, 6);
  };

  // ---- inside, as the lights come up
  layer(c, open, (g0) => {
    const g = g0;
    // the room: a deep wall, faint panelling
    const room = g.createLinearGradient(0, TOP, 0, GY);
    room.addColorStop(0, '#120F38');
    room.addColorStop(1, '#1B1650');
    g.fillStyle = room;
    g.fillRect(X0 + 14, TOP, X1 - X0 - 28, GY - TOP);
    g.strokeStyle = rgba(L.mid, 0.6);
    g.lineWidth = 1;
    g.beginPath();
    for (let x = X0 + 60; x < X1 - 20; x += 62) {
      g.moveTo(x, TOP + 14);
      g.lineTo(x, GY - 12);
    }
    g.stroke();
    // the floor inside shines a little
    const floor = g.createLinearGradient(0, GY - 10, 0, GY);
    floor.addColorStop(0, rgba(L.hi, 0));
    floor.addColorStop(1, rgba(L.hi, 0.35));
    g.fillStyle = floor;
    g.fillRect(X0 + 14, GY - 10, X1 - X0 - 28, 10);
  });
  if (open > 0.01) {
    c.save();
    c.globalAlpha = open;
    for (const [x, delay] of [[COUNTER_X + 22, 0.0], [DESK_X - 22, 0.25]] as const) lamp(c, x, seg(open, 0.3 + delay, 0.75 + delay));

    // the vault: a round steel door, standing open, and the gold behind it
    glow(c, VX, VY + 30, 330, L.amber, 0.5 * gold);
    c.fillStyle = '#080618';
    circle(c, VX, VY, VR);
    c.fill();
    haze(c, VX, VY + 60, 150, 90, L.amber, 0.45 * gold);
    c.save();
    circle(c, VX, VY, VR - 2);
    c.clip();
    // shelves, then the coins on them
    c.strokeStyle = rgba(L.hi, 0.5);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(VX - VR, VY + 76);
    c.lineTo(VX + VR, VY + 76);
    c.stroke();
    for (let n = 0; n < pile; n++) stacked(c, slot(n));
    c.restore();
    // the ring, its bolts, and the door leaf swung out to the left
    c.strokeStyle = L.hi;
    c.lineWidth = 12;
    circle(c, VX, VY, VR + 5);
    c.stroke();
    c.strokeStyle = rgba(L.line, 0.9);
    c.lineWidth = 1.5;
    circle(c, VX, VY, VR + 11);
    c.stroke();
    circle(c, VX, VY, VR - 1);
    c.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      c.fillStyle = rgba(L.line, 0.9);
      circle(c, VX + Math.cos(a) * (VR + 5), VY + Math.sin(a) * (VR + 5), 2.1);
      c.fill();
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(L.amber, 0.75 * gold);
    c.lineWidth = 3;
    c.beginPath();
    c.arc(VX, VY, VR - 2, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.restore();
    const leaf = c.createLinearGradient(VX - VR - 62, 0, VX - VR - 14, 0);
    leaf.addColorStop(0, L.body);
    leaf.addColorStop(1, L.hi);
    c.fillStyle = leaf;
    c.beginPath();
    c.ellipse(VX - VR - 36, VY, 22, VR + 6, 0, 0, TAU);
    c.fill();
    c.strokeStyle = rgba(L.line, 0.8);
    c.stroke();
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(L.amber, 0.7 * gold);
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(VX - VR - 36, VY, 22, VR + 6, 0, -0.42 * Math.PI, 0.42 * Math.PI);
    c.stroke();
    c.restore();

    // the counter where deposits are taken, the desk where loans are signed
    let nodIn = 0;
    let nodOut = 0;
    for (const cn of COINS) {
      nodIn = Math.max(nodIn, hopAt(t - cn.tIn - BANK.inTrip * 0.42));
      if (cn.tOut !== Infinity) nodOut = Math.max(nodOut, hopAt(t - cn.tOut - BANK.outTrip * 0.56));
    }
    person(c, COUNTER_X + 44, 118, -1, 0.5 + 0.5 * nodIn, nodIn * 5);
    person(c, DESK_X - 44, 118, 1, 0.5 + 0.5 * nodOut, nodOut * 5);
    for (const x of [COUNTER_X, DESK_X]) {
      const desk = c.createLinearGradient(0, GY - 76, 0, GY);
      desk.addColorStop(0, L.hi);
      desk.addColorStop(0.12, L.mid);
      desk.addColorStop(1, L.body);
      c.fillStyle = desk;
      c.beginPath();
      c.roundRect(x - 30, GY - 76, 60, 76, [6, 6, 0, 0]);
      c.fill();
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(L.amber, 0.7);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - 28, GY - 76);
      c.lineTo(x + 28, GY - 76);
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  // the shell goes on top of the room, so the walls and roof frame it
  shell();
  // shut, the front is a dark wall of columns: it fades as the lights come up inside
  layer(c, 1 - seg(open, 0, 0.7), (g) => {
    const front = g.createLinearGradient(0, TOP, 0, GY);
    front.addColorStop(0, L.mid);
    front.addColorStop(1, L.body);
    g.fillStyle = front;
    g.fillRect(X0 + 14, TOP, X1 - X0 - 28, GY - TOP);
    for (let i = 0; i < 7; i++) {
      const x = X0 + 58 + i * 88;
      const col = g.createLinearGradient(x - 16, 0, x + 16, 0);
      col.addColorStop(0, L.hi);
      col.addColorStop(0.5, L.mid);
      col.addColorStop(1, L.deep);
      g.fillStyle = col;
      g.fillRect(x - 16, TOP, 32, GY - TOP);
    }
    g.fillStyle = '#0A0820';
    g.beginPath();
    g.roundRect(VX - 34, GY - 120, 68, 120, [34, 34, 0, 0]);
    g.fill();
    glow(g, VX, GY - 70, 110, L.amber, 0.35);
  });

  // ---- outside: the people the money comes from, the things it turns into
  for (let k = 0; k < BORROWERS; k++) {
    const p = builtAt(k, t);
    project(c, k, p, t);
    let hop = 0;
    for (const cn of COINS) if (cn.borrower === k && cn.tOut !== Infinity) hop = Math.max(hop, hopAt(t - cn.tOut - BANK.outTrip));
    person(c, PLOT_X[k] - 78, 100, 1, 0.25 + 0.6 * p + 0.3 * hop, hop * 12, k === 1 ? L.cyan : L.amber);
  }
  for (let k = SAVERS - 1; k >= 0; k--) {
    let toss = 0;
    for (const cn of COINS) if (cn.saver === k) toss = Math.max(toss, hopAt(t - cn.tIn + 0.12));
    person(c, SAVER_X[k], 104, 1, 0.55 + 0.45 * toss, toss * 8);
    // the coin in their hand, waiting its turn
    glow(c, SAVER_X[k] + 16, GY - HAND, 34, L.amber, 0.55);
    c.fillStyle = L.gold;
    circle(c, SAVER_X[k] + 16, GY - HAND, 4);
    c.fill();
  }

  // ---- the coins in flight
  for (const cn of COINS) {
    for (const [u, path] of [
      [(t - cn.tIn) / BANK.inTrip, () => inPath(cn.saver, vaultAt(cn.tIn + BANK.inTrip - 0.001))],
      [(t - cn.tOut) / BANK.outTrip, () => outPath(cn.borrower, vaultAt(cn.tOut + 0.001))],
    ] as const) {
      if (u <= 0 || u >= 1) continue;
      const [pts, stops, hops] = path();
      flying(c, [0, 0.022, 0.044, 0.066, 0.088].map((back) => along(pts, stops, hops, Math.max(0, u - back))));
    }
  }

  // ---- the two words of the shot
  label(c, 396, 286, BANK_LABELS.in, seg(t, BANK.depositsFrom + 0.2, BANK.depositsFrom + 0.7), { to: [436, 356], color: L.gold });
  label(c, 1232, 250, BANK_LABELS.out, seg(t, BANK.loansFrom + 0.2, BANK.loansFrom + 0.7), { to: [1196, 316], color: L.gold });

  streak(c, VX, GY + 2, 520, 10, L.amber, 0.3 * gold * open);
  grain(c, env);
};
