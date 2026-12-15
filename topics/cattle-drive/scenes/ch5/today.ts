/**
 * 5.5: today. A green field in the morning, seen as the film has seen everything: from above,
 * with the sun low. Along the top of the picture runs a road, and on its first words a cattle
 * truck goes by on it: how cattle travel now. Below, a small herd of the hornless beef cattle
 * of today is crossing the field along its own worn path, with no one driving it. Three walk
 * in front, and the rest come on behind them in a loose line. On "A few lead." the three come
 * alight, faintly, gold: the same light Chapter 3 put on the leaders of the longhorns. The
 * camera goes with them, and the picture holds.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze } from '../../../../src/engine/house';
import { STEER_GAIT, strideOf } from '../../herd/anatomy';
import { lens, see, type Lens } from '../../herd/camera';
import { along, steer, trailThrough, type Beast, type Placed, type Trail } from '../../herd/herd';
import { finish, paintHerd, type Light, type Sun } from '../../herd/render';
import { calm } from '../ch2/drive';
import { onGround, type Cast } from './town';
import { T55 } from './when';

const at = T55.at;
const STRIDE = strideOf(STEER_GAIT);
/** What goes on moving after the words are done: the shot's own clock, which runs on through the hold. */
const now = (f: Frame) => Math.max(f.t, f.life);

/** Morning: the sun is on the other side of the sky from the film's evenings, and higher. Grass, not dust. */
const MORNING: Sun = { bearing: 1.98, stretch: 1.75, across: -230, above: 40 };
const GREEN: Light = { wash: ['#d3e29a', '#8fb96a', '#4c8257'], shadow: '#173c3a', warm: '255,246,196' };
const CAST: Cast = MORNING;

/** The road, and the fence between it and the field. */
const ROAD = 1120;
const FENCE = 900;
const PACE = 38;

interface Walks {
  b: Beast;
  back: number;
  side: number;
}
let PATH: Trail;
let herd: Walks[] | null = null;
function theHerd(): Walks[] {
  if (herd) return herd;
  const rand = prng(2026);
  const pts: [number, number][] = [];
  for (let x = -8000; x <= 40000; x += 500) pts.push([x, 170 + 150 * Math.sin(x / 2100) + 60 * Math.sin(x / 830 + 1) + 0.012 * x]);
  PATH = trailThrough(pts, 10);
  // black, red, and white-faced: the beef breeds of now. None has horns.
  const HIDE = [5, 5, 9, 5, 0, 8, 15, 5, 12, 9, 2, 5, 18, 0];
  const cow = (i: number) => steer(rand, 0, 0, { variant: 2, horn: 0, head: 0.2, hide: HIDE[i % HIDE.length], scale: 1.02 + rand() * 0.14, lead: false });
  // (the three in front are red: the gold shows on a red hide)
  const out: Walks[] = [
    { b: cow(4), back: 0, side: 4 },
    { b: cow(5), back: 150, side: -34 },
    { b: cow(12), back: 265, side: 30 },
  ];
  let back = 640;
  for (let i = 0; i < 24; i++) {
    out.push({ b: cow(i + 3), back, side: (rand() - 0.5) * 2 * (34 + 46 * Math.min(1, i / 8)) });
    back += 62 + rand() * 96;
  }
  herd = out;
  return out;
}

/** The truck: when it comes into the picture's left edge, and how fast it goes. */
const TRUCK = { from: 0.5, speed: 780, length: 1040, size: 0.68 };

/** A cattle truck from the side, its back at 0: the trailer, slatted like the cars of 1867, and the tractor that pulls it. */
function truckSide(g: Ctx) {
  // the trailer: a long box with its sides punched for air
  g.beginPath();
  g.rect(0, -300, 1090, 238);
  for (let row = 0; row < 3; row++) for (let x = 36; x < 1060; x += 48) g.rect(x, -270 + row * 72, 26, 34);
  g.fill('evenodd');
  for (const x of [70, 150, 230]) {
    g.beginPath();
    g.arc(x, -34, 34, 0, TAU);
    g.fill();
  }
  g.fillRect(40, -76, 230, 22);
  // the tractor
  g.fillRect(1050, -92, 420, 30);
  g.beginPath();
  g.moveTo(1140, -90);
  g.lineTo(1140, -288);
  g.lineTo(1300, -288);
  g.lineTo(1340, -200);
  g.lineTo(1470, -186);
  g.lineTo(1480, -70);
  g.lineTo(1140, -70);
  g.closePath();
  g.fill();
  for (const x of [1120, 1200, 1420]) {
    g.beginPath();
    g.arc(x, -34, 34, 0, TAU);
    g.fill();
  }
  g.fillRect(1168, -350, 10, 70);
}
function truckTop(g: Ctx) {
  // the trailer's roof: bright metal, ribbed
  g.fillStyle = '#7f9aa0';
  g.fillRect(0, -62, 1090, 124);
  g.fillStyle = '#e6eeea';
  g.fillRect(0, -38, 1090, 100);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 30, 1090, 20);
  g.fillStyle = 'rgba(60,90,100,0.26)';
  for (let x = 40; x < 1090; x += 58) g.fillRect(x, -62, 5, 124);
  // the tractor: the hood, the cab's roof with its fairing, the glass
  g.fillStyle = '#9c3a2c';
  g.fillRect(1120, -56, 360, 112);
  g.fillStyle = '#c85a40';
  g.fillRect(1120, -6, 360, 62);
  g.fillStyle = '#18242c';
  g.fillRect(1296, -50, 34, 100);
  g.fillStyle = '#d96a4c';
  g.beginPath();
  g.roundRect(1136, -58, 164, 116, 14);
  g.fill();
  g.fillStyle = '#f2b49a';
  g.fillRect(1146, 20, 144, 24);
  g.fillStyle = '#e9eef0';
  g.fillRect(1166, -14, 9, 9);
  g.fillRect(1166, 8, 9, 9);
}

/** Thorn trees grown up along the fence, singly and in twos and threes: [x, z, size]. Small ones: their shadows stop short of the cattle's path. */
const TREES: [number, number, number][] = [];
{
  const r = prng(88);
  for (let x = -6000; x < 30000; x += 700 + r() * 2300) {
    const n = 1 + Math.floor(r() * 2.6);
    for (let i = 0; i < n; i++) TREES.push([x + i * (130 + r() * 90), FENCE + 14 + (r() - 0.5) * 70, 0.4 + r() * 0.24]);
  }
}
/** A tree from the side (its shadow), and its crown from above. */
function treeSide(g: Ctx) {
  g.fillRect(-9, -150, 18, 150);
  for (const [x, y, r] of [
    [0, -250, 120],
    [-90, -200, 84],
    [92, -208, 88],
    [-40, -330, 86],
    [52, -322, 90],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}
function treeTop(g: Ctx, seed: number) {
  const r = prng(seed);
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) blobs.push([(r() - 0.5) * 190, (r() - 0.5) * 190, 62 + r() * 46]);
  // (the crown, darkest underneath; then each bough's lit side, towards the sun)
  for (const [k, color] of [
    [0, '#2c5a40'],
    [1, '#5f9450'],
    [2, '#b5d47a'],
  ] as const)
    for (const [x, z, rad] of blobs) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x + k * -9, z + k * 20, rad * (1 - k * 0.24), 0, TAU);
      g.fill();
    }
}

const P = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };
/** The road and the fence, on the ground. */
function ground(c: Ctx, L: Lens) {
  const K = c.getTransform().a;
  const W = L.tx - L.px / L.S - 300;
  const E = L.tx + (1600 - L.px) / L.S + 300;
  c.save();
  onGround(c, L, K);
  // the verge, the road, its lines
  c.fillStyle = 'rgba(214,206,150,0.5)';
  c.fillRect(W, ROAD - 150, E - W, 300);
  c.fillStyle = '#56666c';
  c.fillRect(W, ROAD - 108, E - W, 216);
  c.fillStyle = 'rgba(255,255,255,0.07)';
  c.fillRect(W, ROAD - 108, E - W, 60);
  c.fillStyle = '#f1ecd2';
  c.fillRect(W, ROAD - 100, E - W, 7);
  c.fillRect(W, ROAD + 93, E - W, 7);
  c.fillStyle = '#f6e27c';
  for (let x = Math.floor(W / 260) * 260; x < E; x += 260) c.fillRect(x, ROAD - 3.5, 130, 7);
  // the fence: wire, and a post every few paces
  c.fillStyle = 'rgba(240,244,220,0.6)';
  c.fillRect(W, FENCE - 1.6, E - W, 3.2);
  c.fillStyle = '#5b4a3a';
  for (let x = Math.floor(W / 210) * 210; x < E; x += 210) c.fillRect(x - 5, FENCE - 5, 10, 10);
  c.restore();
}
function shadows(g: Ctx, L: Lens, truckX: number) {
  const K = g.getTransform().a;
  const W = L.tx - L.px / L.S - 700;
  const E = L.tx + (1600 - L.px) / L.S + 700;
  g.fillStyle = '#000';
  const sx = Math.cos(CAST.bearing) * CAST.stretch;
  const sz = Math.sin(CAST.bearing) * CAST.stretch;
  const laid = (x: number, z: number) => {
    onGround(g, L, K);
    g.transform(1, 0, sx, sz, x, z);
  };
  for (let x = Math.floor(W / 210) * 210; x < E; x += 210) {
    laid(x, FENCE);
    g.fillRect(-4, -84, 8, 84);
  }
  laid(W, FENCE);
  for (const y of [-30, -52, -76]) g.fillRect(0, y, E - W, 2.6);
  for (const [x, z, size] of TREES) {
    if (x < W - 600 || x > E + 600) continue;
    laid(x, z);
    g.scale(size, size);
    treeSide(g);
  }
  // (the side of it that is away from the sun)
  if (truckX + TRUCK.length > W && truckX < E) {
    laid(truckX, ROAD - 48 - 40);
    g.scale(TRUCK.size, TRUCK.size);
    truckSide(g);
  }
  g.setTransform(K, 0, 0, K, 0, 0);
}
function over(c: Ctx, L: Lens, truckX: number) {
  const K = c.getTransform().a;
  const W = L.tx - L.px / L.S - 300;
  const E = L.tx + (1600 - L.px) / L.S + 300;
  c.save();
  onGround(c, L, K);
  TREES.forEach(([x, z, size], i) => {
    if (x < W - 300 || x > E + 300) return;
    c.save();
    c.translate(x, z);
    c.scale(size, size);
    treeTop(c, i * 13 + 5);
    c.restore();
  });
  if (truckX + TRUCK.length > W && truckX < E) {
    c.translate(truckX, ROAD - 48);
    c.scale(TRUCK.size, TRUCK.size);
    truckTop(c);
  }
  c.restore();
  c.setTransform(K, 0, 0, K, 0, 0);
}

const placed: Placed[] = [];
const way: [number, number][] = [];

export function paint55(c: Ctx, f: Frame) {
  const { t } = f;
  const H = theHerd();
  const time = now(f);
  const front = 9000 + PACE * time;
  // "A few lead.": the three in front come alight, one after another
  const lit = (i: number) => 0.9 * seg(t, at(2, 0.05) + i * 0.22, at(2, 0.05) + i * 0.22 + 1.1, ease.out);
  H.forEach((w, i) => {
    const b = w.b;
    // (each has its own way of going: it gains a little on the others, and drops back)
    const s = front - w.back + b.drift[0] * 0.8 * Math.sin(time * b.drift[1] + b.drift[2]);
    const p = along(PATH, s);
    const side = w.side + b.sway[0] * Math.sin(time * b.sway[1] + b.sway[2]);
    const q = (placed[i] ??= { b, x: 0, z: 0, a: 0, phase: 0 });
    q.b = b;
    q.x = p.x - Math.sin(p.a) * side;
    q.z = p.z + Math.cos(p.a) * side;
    q.a = p.a;
    q.phase = b.phase0 + s / (STRIDE * b.scale);
    b.show = 1;
    b.light = i < 3 ? lit(i) : 0;
  });
  placed.length = H.length;
  const head = along(PATH, front);
  const u = seg(t, 0, T55.seconds, calm);
  const L = lens({ tx: head.x - lerp(880, 760, u), tz: lerp(430, 400, u) + (head.z - 170) * 0.6, elev: Math.PI / 2, S: lerp(0.33, 0.352, u), k: 1 / 9000, px: 800, py: 338 });
  // the path they are on: worn by their own feet, the same way every day
  let n = 0;
  for (let s = front - 5200; s <= front + 4200; s += 200) {
    const p = along(PATH, s);
    const w = (way[n++] ??= [0, 0]);
    w[0] = p.x;
    w[1] = p.z;
  }
  way.length = n;
  const truckX = L.tx - L.px / L.S - TRUCK.length + TRUCK.speed * (time - TRUCK.from);
  paintHerd(c, f, L, placed, {
    sun: MORNING,
    time,
    f0: 1040,
    focus: [820, 340],
    light: GREEN,
    shadow: 0.5,
    meadow: { a: 0.34, worn: { line: way, half: 46, a: 0.9 } },
    beyond: (g, l) => ground(g, l),
    casts: (g, l) => shadows(g, l, truckX),
    over: (g, l) => over(g, l, truckX),
  });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  // morning mist, thinning: it lies in the low of the field and drifts
  for (let i = 0; i < 5; i++) {
    const r = prng(i * 31 + 7);
    const x = (((r() * 2600 + time * (8 + 6 * r()) - (L.tx * L.S) * 0.9) % 2600) + 2600) % 2600 - 500;
    haze(c, x, 150 + r() * 420, 420 + 300 * r(), 90 + 60 * r(), '#f4ffe6', 0.09 + 0.05 * Math.sin(time * 0.2 + i));
  }
  // the leaders' light, soft on the grass ahead of them
  for (let i = 0; i < 3; i++) {
    const on = lit(i);
    if (on <= 0.003) continue;
    const s = see(L, placed[i].x, 58, placed[i].z, P);
    glow(c, s.x, s.y, 74, '#FFD27A', 0.3 * on);
    glow(c, s.x, s.y, 30, '#FFE9B8', 0.22 * on);
  }
  finish(c, f, L);
}
export const REHEARSE55 = [0.5, 2.5, T55.seconds - 2];
