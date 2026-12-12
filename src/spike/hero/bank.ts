/**
 * The hero frame, diorama lens: an ordinary bank, cut open, on its street corner.
 *
 * One scene, lit four ways (moods.ts). The geometry never changes. What a mood changes is
 * the light: where the key comes from, which lamps burn, what the windows show, how the
 * air looks. Every surface is shaded from that light, shadows are cast by it (floor and
 * walls are real receivers: one wall's shadow, with its window holes, falls on the floor
 * and on the other wall), and anything that glows is added on top.
 *
 * World units are metres. The room is x 0..15 (down-right on screen), y 0..11 (down-left),
 * floor at z 0; the street is half a metre lower. The two far walls stand; the two near
 * ones are cut down to a parapet.
 */
import { clamp, ease, H, lerp, prng, seg, TAU, W, type Ctx } from '../canvas';
import type { Env } from '../types';
import { addc, archPath, camera, css, Iso, mixc, mulc, norm, rgb, scl, UP, XP, YP, type RGB, type V3 } from './iso';
import type { Mood } from './moods';
import { bokeh, finish, glow, grain, pool, soft, sparkle, streak, texture } from './post';
import { boxShadow, building, car, hash, lampPost, person, personShadow, tram, tree, treeShadow, van, type Bld, type Guy, type Item } from './props';

export const RW = 15;
export const RD = 11;
export const WH = 6.2;
export const WT = 0.6;
const PH = 1.0;
export const GZ = -0.5;

export const C = {
  stone: rgb('#E6D6BE'),
  stoneTrim: rgb('#F3E8D6'),
  cut: rgb('#4B2F3A'),
  marble: rgb('#EFE5D2'),
  marbleDark: rgb('#2B504C'),
  wood: rgb('#70402A'),
  woodDark: rgb('#4D2A1E'),
  brass: rgb('#DDA945'),
  carpet: rgb('#97212F'),
  carpetEdge: rgb('#D2A24C'),
  steel: rgb('#B3BDCC'),
  steelDark: rgb('#58637A'),
  leather: rgb('#2F5B4B'),
  gold: rgb('#FFC23C'),
  asphalt: rgb('#3C4054'),
  pave: rgb('#B9ADA6'),
  kerb: rgb('#8A817F'),
  grass: rgb('#5E8748'),
  gravel: rgb('#CDBB9C'),
  paint: rgb('#E6DFC8'),
  brick: rgb('#AD5540'),
  ochre: rgb('#DBA75F'),
  slate: rgb('#4B536B'),
  zinc: rgb('#9AA3A6'),
  tar: rgb('#7C6C68'),
  gravel2: rgb('#B3A79B'),
  copper: rgb('#6FA592'),
  terracotta: rgb('#BD5C3D'),
  plaster: rgb('#DCCDBB'),
  sage: rgb('#93A98B'),
  rose: rgb('#CE8E85'),
  blue: rgb('#8196B2'),
  leaf: rgb('#3F7240'),
  leaf2: rgb('#6F8F3C'),
  autumn: rgb('#D07E2E'),
  uniform: rgb('#24493F'),
  navy: rgb('#232C4A'),
};
export const COATS: RGB[] = ['#C99A2E', '#2F7377', '#7B3154', '#B8552B', '#2A3B63', '#DBC8A6', '#3F6549', '#912D2D', '#5E6F93', '#CB736C'].map(rgb);

interface Win {
  a0: number;
  a1: number;
  b0: number;
  b1: number;
}
/** Tall round-headed windows: three in the left wall (x = 0), one in the right wall (y = 0). */
const WIN_B: Win[] = [2.3, 5.5, 8.7].map((c) => ({ a0: c - 0.95, a1: c + 0.95, b0: 1.55, b1: 5.25 }));
const WIN_A: Win[] = [{ a0: 4.3, a1: 6.2, b0: 1.55, b1: 5.25 }];
const VAULT = { a: 11.6, b: 2.2, r: 1.75 };
const STATIONS = [2.0, 4.2, 6.4, 8.6];

function inWin(list: Win[], a: number, b: number) {
  for (const w of list) {
    if (a < w.a0 || a > w.a1 || b < w.b0 || b > w.b1) continue;
    const r = (w.a1 - w.a0) / 2;
    if (b <= w.b1 - r) return true;
    if ((a - w.a0 - r) ** 2 + (b - w.b1 + r) ** 2 <= r * r) return true;
  }
  return false;
}

/** How much of the key light reaches a point inside the room: the far walls block it, their windows let it through. */
function sunVis(m: Mood, x: number, y: number, z: number): number {
  const [kx, ky, kz] = m.key;
  if (kx < -0.01 && x > 0) {
    const s = x / -kx;
    const yw = y + s * ky;
    const zw = z + s * kz;
    if (yw > -WT && yw < RD + WT && zw < WH && !inWin(WIN_B, yw, zw)) return 0;
  }
  if (ky < -0.01 && y > 0) {
    const s = y / -ky;
    const xw = x + s * kx;
    const zw = z + s * kz;
    if (xw > -WT && xw < RW + WT && zw < WH && !inWin(WIN_A, xw, zw)) return 0;
  }
  return 1;
}
/** The same, averaged over a standing figure, so someone walking into a shaft of light brightens gradually. */
function sunOn(m: Mood, x: number, y: number, h = 1.7) {
  let v = 0;
  for (const [dx, dy, dz] of [[0, 0, 0.25], [0.12, 0, 0.6], [-0.12, 0.1, 0.95], [0, -0.1, 1.3], [0.1, 0.1, 1.6]]) v += sunVis(m, x + dx, y + dy, dz * (h / 1.7));
  return v / 5;
}

interface Lamp {
  x: number;
  y: number;
  z: number;
  /** Reach in metres, and strength. */
  r: number;
  k: number;
  kind: 'torch' | 'sconce' | 'desk';
  i: number;
}
const LAMPS: Lamp[] = [
  { x: 5.0, y: 3.3, z: 2.8, r: 3.6, k: 1, kind: 'torch' },
  { x: 5.0, y: 7.7, z: 2.8, r: 3.6, k: 1, kind: 'torch' },
  { x: 13.3, y: 3.4, z: 2.8, r: 3.6, k: 1, kind: 'torch' },
  { x: 13.3, y: 7.6, z: 2.8, r: 3.6, k: 1, kind: 'torch' },
  { x: 0.3, y: 3.9, z: 3.55, r: 2.6, k: 0.7, kind: 'sconce' },
  { x: 0.3, y: 7.1, z: 3.55, r: 2.6, k: 0.7, kind: 'sconce' },
  { x: 2.55, y: 0.3, z: 3.55, r: 2.6, k: 0.7, kind: 'sconce' },
  { x: 7.3, y: 0.3, z: 3.55, r: 2.6, k: 0.7, kind: 'sconce' },
  { x: 14.25, y: 0.3, z: 3.55, r: 2.6, k: 0.7, kind: 'sconce' },
  ...STATIONS.map((yc) => ({ x: 2.8, y: yc - 0.72, z: 1.5, r: 1.5, k: 0.5, kind: 'desk' as const })),
  { x: 9.2, y: 8.7, z: 1.45, r: 1.7, k: 0.55, kind: 'desk' },
].map((l, i) => ({ ...l, i }) as Lamp);

// ------------------------------------------------------------------ the scene

/** One finished frame: the scene, then depth of field, bloom, grade, an optional caption, grain. */
export function paintBank(c: Ctx, env: Env, m: Mood, caption?: (c: Ctx) => void) {
  drawBank(c, env.t, m);
  finish(c, { focusY: 470, sharp: 185, blur1: 330, blur2: 520, tilt: -0.07, bloom: m.bloom, bloomMode: m.bloomMode, gradeTop: m.gradeTop, gradeBottom: m.gradeBottom, grade: m.grade, vignette: m.vignette, grain: m.grain, t: env.t });
  caption?.(c);
  grain(c, m.grain, env.t);
}

export function drawBank(g: Ctx, t: number, m: Mood) {
  // The camera breathes: a slow push in, a slight turn, a drift. It never rests.
  const push = ease.sine(clamp(t / 10));
  const cam = camera(45 + 1.3 * Math.sin(t * 0.31 + 0.5), 31, lerp(47.5, 51, push), [7.45 + 0.3 * Math.sin(t * 0.23), 5.25, 1.3], 800, 440);
  const iso = new Iso(g, cam, m);
  const lampLevel = LAMPS.map((l) => m.lamp(l.i, t));
  const ox = -m.key[0] / m.key[2];
  const oy = -m.key[1] / m.key[2];
  /** Warm light reaching a point from the room's lamps. */
  const lampAt = (x: number, y: number, z = 1): RGB => {
    let s = 0;
    for (const l of LAMPS) {
      const lv = lampLevel[l.i];
      if (lv < 0.01) continue;
      const d2 = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2 * 0.5;
      s += (lv * l.k) / (1 + d2 / (l.r * l.r * 0.3)) ** 1.4;
    }
    return scl(m.lampCol, Math.min(1.1, s) * 0.6);
  };
  const fogAt = (x: number, y: number) => m.fog * clamp((390 - iso.sy(x, y, GZ)) / 430) ** 1.25;

  const ext: (Item & { front: boolean })[] = [];
  const int: Item[] = [];
  /** Something outdoors, in the haze of its own distance. It is drawn after the bank if it stands nearer than the bank's near walls. */
  const out = (x: number, y: number, draw: () => void, sh?: Item['sh']) =>
    ext.push({
      front: x > RW + 0.3 || y > RD + 0.3,
      d: iso.depth(x, y),
      draw: () => {
        iso.fog = fogAt(x, y);
        draw();
        iso.fog = 0;
      },
      sh,
    });
  const ins = (x: number, y: number, draw: () => void, sh?: Item['sh']) => int.push({ d: iso.depth(x, y), draw, sh });

  city(iso, t, out);
  street(iso, t, out);
  furnish(iso, t, ins, lampLevel, lampAt);

  // ---- outdoors: ground, its shadows, its light
  iso.inside = false;
  ground(iso);
  soft(
    g,
    'shadow-out',
    m.soft,
    '#fff',
    (s) =>
      iso.on(s, () =>
        iso.ground(GZ, (s) => {
          const tint = css(iso.shadowTint(UP, m.shadow));
          s.fillStyle = tint;
          s.strokeStyle = tint;
          s.lineCap = 'round';
          for (const it of ext) it.sh?.(s, ox, oy);
          boxShadow(s, -WT, -WT, 0, RD + WT, WH - GZ, ox, oy);
          boxShadow(s, -WT, -WT, RW + WT, 0, WH - GZ, ox, oy);
          boxShadow(s, RW, -WT, RW + WT, RD + WT, PH - GZ, ox, oy);
          boxShadow(s, -WT, RD, RW + WT, RD + WT, PH - GZ, ox, oy);
        }),
      ),
    'multiply',
  );
  groundLight(iso, t);

  // atmosphere over the ground: distance fades to haze, and the far edge is all haze
  const fogG = g.createLinearGradient(0, -50, 0, 400);
  fogG.addColorStop(0, css(m.hazeTop, Math.min(1, m.fog * 1.12)));
  fogG.addColorStop(0.3, css(mixc(m.hazeTop, m.haze, 0.6), m.fog * 0.72));
  fogG.addColorStop(0.65, css(m.haze, m.fog * 0.3));
  fogG.addColorStop(1, css(m.haze, 0));
  g.fillStyle = fogG;
  g.fillRect(0, 0, W, 400);
  if (m.glow) pool(g, m.glow.x, m.glow.y, m.glow.r, m.glow.r * 0.62, m.glow.col, m.glow.a, 'screen');

  // ---- everything outdoors that is behind the bank, the bank, then everything in front
  ext.sort((a, b) => a.d - b.d);
  for (const it of ext) if (!it.front) it.draw();
  bank(iso, t, int, lampLevel);
  for (const it of ext) if (it.front) it.draw();

  // out-of-focus lights between the camera and the model, drifting
  if (m.windows > 0.15) {
    const rand = prng(404);
    for (let i = 0; i < 9; i++) {
      const x = ((rand() * 1900 + t * (5 + rand() * 9)) % 1900) - 150;
      const y = rand() < 0.5 ? 20 + rand() * 120 : 800 + rand() * 90;
      const col: RGB = i % 3 === 0 ? [1, 0.7, 0.36] : i % 3 === 1 ? [0.5, 0.6, 1] : [1, 0.86, 0.6];
      bokeh(g, x, y, 22 + rand() * 46, col, (0.05 + rand() * 0.07) * m.windowLight);
    }
  }
}

// ------------------------------------------------------------------ outdoors

export function ground(iso: Iso, base = true) {
  const g = iso.g;
  const m = iso.m;
  if (base) {
    g.fillStyle = iso.col(C.asphalt, UP);
    g.fillRect(0, 0, W, H);
  }
  iso.ground(GZ, (g) => {
    if (!base) {
      g.fillStyle = iso.col(C.asphalt, UP);
      g.fillRect(-70, -70, 150, 150);
    }
    const pave = iso.col(C.pave, UP);
    const kerb = iso.col(C.kerb, UP);
    const block = (x0: number, y0: number, x1: number, y1: number) => {
      g.fillStyle = kerb;
      g.fillRect(x0 - 0.2, y0 - 0.2, x1 - x0 + 0.4, y1 - y0 + 0.4);
      g.fillStyle = pave;
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    };
    block(-3.5, -9, 18.5, 14.5); // the bank's own block
    block(-70, -70, 18.5, -15); // the row behind
    block(27.5, -70, 80, -15);
    block(27.5, -9, 80, 14.5); // across the main street
    block(-70, 22.5, 18.5, 80); // across the near street
    block(27.5, 22.5, 80, 80);
    block(-70, -9, -9.5, 14.5); // the park
    g.fillStyle = iso.col(C.grass, UP);
    g.beginPath();
    g.roundRect(-60, -7.8, 49.2, 21.1, 1.4);
    g.fill();
    g.strokeStyle = iso.col(C.gravel, UP);
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-11.4, 9.5);
    g.quadraticCurveTo(-20, 3, -18.5, -7);
    g.moveTo(-11.4, -3.5);
    g.quadraticCurveTo(-18, 2, -34, 5);
    g.stroke();
    // a pond: it holds the colour of the sky
    g.fillStyle = css(mixc(iso.shade([0.3, 0.42, 0.5], UP), m.out[0], 0.55));
    g.beginPath();
    g.ellipse(-25, 7.5, 4.4, 2.7, 0.35, 0, TAU);
    g.fill();

    // road paint, worn
    g.fillStyle = iso.col(C.paint, UP, 1, undefined, 0.5);
    for (let y = -14; y < 40; y += 3.2) g.fillRect(24.6, y, 0.16, 1.7);
    for (let x = -60; x < 17; x += 3.2) g.fillRect(x, 18.42, 1.7, 0.16);
    for (let x = -60; x < 60; x += 3.2) g.fillRect(x, -12.08, 1.7, 0.16);
    for (let y = -8; y < 14; y += 3.2) g.fillRect(-6.58, y, 0.14, 1.5);
    g.fillStyle = iso.col(C.paint, UP, 1, undefined, 0.62);
    for (let x = 19.1; x < 27; x += 1.05) g.fillRect(x, 11.4, 0.55, 2.5);
    for (let y = 15.1; y < 22; y += 1.05) g.fillRect(15.2, y, 2.5, 0.55);
    for (let y = 15.1; y < 22; y += 1.05) g.fillRect(28.2, y, 2.5, 0.55);
    for (let x = 19.1; x < 27; x += 1.05) g.fillRect(x, 23.1, 0.55, 2.5);
    // tram rails
    g.fillStyle = iso.col([0.62, 0.65, 0.72], UP, 1, undefined, 0.7);
    for (const x of [20.4, 21.85]) g.fillRect(x, -70, 0.09, 150);
    // paving joints on the bank's block
    g.strokeStyle = 'rgba(30,20,40,0.1)';
    g.lineWidth = 0.035;
    g.beginPath();
    for (let x = -3.5; x <= 18.5; x += 1.375) {
      g.moveTo(x, -9);
      g.lineTo(x, 14.5);
    }
    for (let y = -9; y <= 14.5; y += 1.38) {
      g.moveTo(-3.5, y);
      g.lineTo(18.5, y);
    }
    g.stroke();
    // material: every ground surface has a little tooth
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.55;
    g.fillStyle = texture(g, 'speckle', 26);
    g.fillRect(-70, -70, 150, 150);
  });
}

/** Light lying on the ground outdoors: street-lamp pools, and the room's own light spilling out. */
export function groundLight(iso: Iso, t: number) {
  const m = iso.m;
  iso.ground(GZ, (g) => {
    STREET_LAMPS.forEach(([x, y], i) => {
      const lv = m.street(i, t);
      if (lv > 0.01) pool(g, x, y, 6.5, 6.5, m.lampCol, 0.5 * lv);
    });
    if (m.spill > 0.01) {
      const a = m.spill * m.lamp(0, t);
      // a general warmth round the lantern, then the door and each window
      pool(g, 8, 6, 22, 20, mulc(m.lampCol, [1, 0.8, 0.7]), 0.2 * a);
      pool(g, 17.6, 5.5, 4.2, 3.2, m.lampCol, 0.75 * a);
      for (const w of WIN_B) pool(g, -2.6, (w.a0 + w.a1) / 2, 3.4, 2.2, m.lampCol, 0.5 * a);
      pool(g, 5.2, -2.4, 2.2, 3.2, m.lampCol, 0.5 * a);
      pool(g, 7, 13.6, 9, 2.6, m.lampCol, 0.32 * a);
      pool(g, 17.8, 9.5, 2.4, 4, m.lampCol, 0.25 * a);
    }
  });
}

export const STREET_LAMPS: [number, number][] = [
  [17.9, 13.9],
  [17.9, -1.5],
  [17.9, -8.2],
  [5.5, 13.9],
  [-2.9, 13.9],
  [-10.1, 2],
  [-10.1, -8],
  [28.1, 3.5],
  [28.1, -9.5],
  [4, -15.6],
  [-8, -15.6],
  [14, -15.6],
  [28.1, 14],
  [9, 23.1],
  [-4, 23.1],
];

/** Place something in the scene. `big` marks a whole building (a lens may leave out the ones between it and the bank). */
export type Put = (x: number, y: number, draw: () => void, sh?: Item['sh'], big?: boolean) => void;

/** The neighbourhood: rows of buildings, the park, trees. */
export function city(iso: Iso, t: number, out: Put) {
  const blds: Bld[] = [
    // the row behind, across the back street
    { x0: -22, y0: -26, x1: -15.6, y1: -15.6, z: GZ, h: 7, wall: C.ochre, roof: 'gx', roofCol: C.terracotta, seed: 1 },
    { x0: -15, y0: -27, x1: -8, y1: -15.6, z: GZ, h: 9.5, wall: C.brick, roof: 'flat', roofCol: C.tar, seed: 2, shop: rgb('#2F6F73') },
    { x0: -7.4, y0: -25, x1: -0.8, y1: -15.6, z: GZ, h: 6.6, wall: C.plaster, roof: 'gy', roofCol: C.slate, seed: 3 },
    { x0: -0.2, y0: -27, x1: 7.2, y1: -15.6, z: GZ, h: 10.5, wall: C.blue, roof: 'flat', roofCol: C.zinc, seed: 4, shop: rgb('#B8552B') },
    { x0: 7.8, y0: -25.5, x1: 13, y1: -15.6, z: GZ, h: 7.4, wall: C.rose, roof: 'gy', roofCol: C.terracotta, seed: 5 },
    { x0: 13.6, y0: -26, x1: 18.2, y1: -15.6, z: GZ, h: 8.6, wall: C.sage, roof: 'flat', roofCol: C.gravel2, seed: 6, shop: rgb('#C99A2E') },
    { x0: 28, y0: -27, x1: 36, y1: -15.6, z: GZ, h: 9, wall: C.plaster, roof: 'flat', roofCol: C.zinc, seed: 7 },
    // far behind: taller, almost gone into the haze
    { x0: -26, y0: -44, x1: -16, y1: -31, z: GZ, h: 13, wall: C.blue, roof: 'flat', roofCol: C.zinc, seed: 11 },
    { x0: -14, y0: -46, x1: -5, y1: -31, z: GZ, h: 17, wall: C.plaster, roof: 'flat', roofCol: C.gravel2, seed: 12 },
    { x0: -3, y0: -44, x1: 6, y1: -31, z: GZ, h: 12, wall: C.rose, roof: 'flat', roofCol: C.tar, seed: 13 },
    { x0: 8, y0: -47, x1: 17, y1: -31, z: GZ, h: 19, wall: C.sage, roof: 'flat', roofCol: C.zinc, seed: 14 },
    { x0: 19, y0: -44, x1: 30, y1: -31, z: GZ, h: 14, wall: C.ochre, roof: 'flat', roofCol: C.gravel2, seed: 15 },
    // across the main street, on the right
    { x0: 28, y0: -8.4, x1: 37, y1: -1.2, z: GZ, h: 8.2, wall: C.brick, roof: 'flat', roofCol: C.gravel2, seed: 21, shop: rgb('#DBC8A6') },
    { x0: 28, y0: -0.6, x1: 36, y1: 6.6, z: GZ, h: 6.2, wall: C.ochre, roof: 'gy', roofCol: C.terracotta, seed: 22 },
    { x0: 28.6, y0: 7.2, x1: 37, y1: 14, z: GZ, h: 6.2, wall: C.plaster, roof: 'gy', roofCol: C.terracotta, seed: 23, shop: rgb('#912D2D') },
    // across the near street: their roofs are the foreground
    { x0: -19, y0: 24.6, x1: -10.6, y1: 34, z: GZ, h: 5, wall: C.rose, roof: 'gx', roofCol: C.terracotta, seed: 31 },
    { x0: -10, y0: 24.6, x1: -1.6, y1: 34, z: GZ, h: 5.6, wall: C.plaster, roof: 'flat', roofCol: C.gravel2, seed: 32 },
    { x0: -1, y0: 24.6, x1: 7, y1: 34, z: GZ, h: 4.8, wall: C.ochre, roof: 'gx', roofCol: C.terracotta, seed: 33 },
    { x0: 7.6, y0: 24.6, x1: 17.8, y1: 34, z: GZ, h: 5.2, wall: C.sage, roof: 'flat', roofCol: C.tar, seed: 34 },
    { x0: 28, y0: 23.2, x1: 38, y1: 34, z: GZ, h: 5.6, wall: C.ochre, roof: 'flat', roofCol: C.zinc, seed: 35 },
  ];
  for (const b of blds)
    out(
      (b.x0 + b.x1) / 2,
      (b.y0 + b.y1) / 2,
      () => building(iso, b, t),
      (g, ox, oy) => boxShadow(g, b.x0, b.y0, b.x1, b.y1, b.h * (b.roof === 'flat' ? 1 : 1.25), ox, oy),
      true,
    );

  // the bank's own back: the strongroom block behind the right wall, with a skylight
  out(
    11.4,
    -3.6,
    () => {
      iso.box(7.2, -7, GZ, RW + WT, -WT, 4.4, { x: C.stone, y: C.stone, t: C.stoneTrim });
      iso.face([[7.6, -6.6, 4.42], [RW + 0.2, -6.6, 4.42], [RW + 0.2, -1, 4.42], [7.6, -1, 4.42]], iso.col(C.copper, UP));
      iso.ground(4.43, (g) => {
        g.strokeStyle = iso.col(scl(C.copper, 0.78), UP);
        g.lineWidth = 0.05;
        g.beginPath();
        for (let x = 8.2; x < RW; x += 0.62) {
          g.moveTo(x, -6.6);
          g.lineTo(x, -1);
        }
        g.stroke();
      });
      iso.box(9.2, -5.6, 4.4, 12.4, -3.4, 5.0, C.steelDark);
      const lit = iso.m.lamp(0, t) * (iso.m.spill > 0 ? 1 : 0.25);
      iso.face([[9.5, -5.3, 5.02], [12.1, -5.3, 5.02], [12.1, -3.7, 5.02], [9.5, -3.7, 5.02]], css(mixc(iso.shade([0.3, 0.38, 0.5], UP), [1, 0.86, 0.58], lit)));
      iso.cyl(14, -5.4, 4.4, 5.5, 0.4, C.steel);
      iso.plane([RW + WT, -7, GZ], YP, UP, (g) => {
        g.fillStyle = iso.col(C.cut, XP);
        g.fillRect(0, 0, 6.4, 0.9);
        g.fillStyle = iso.col(C.steelDark, XP);
        g.fillRect(2.2, 0.9, 1.5, 2.6);
        g.fillStyle = iso.col(C.brass, XP);
        g.fillRect(3.4, 2.1, 0.12, 0.3);
      });
    },
    (g, ox, oy) => boxShadow(g, 7.2, -7, RW + WT, -WT, 4.9, ox, oy),
  );

  // trees: the park, the lane behind the left wall, the kerbs
  const trees: [number, number, number, number, RGB][] = [
    [-13, -5.5, 6.5, 2.1, C.leaf],
    [-13.5, 0.5, 7.4, 2.4, C.autumn],
    [-12.6, 6.5, 6.2, 2.0, C.leaf2],
    [-13.2, 11.8, 6.8, 2.2, C.leaf],
    [-18.5, -4, 7.6, 2.5, C.leaf2],
    [-19.5, 2.5, 6.4, 2.1, C.leaf],
    [-17.5, 10.5, 7.2, 2.3, C.autumn],
    [-24, -6, 7, 2.4, C.leaf],
    [-25.5, 0.5, 7.8, 2.6, C.leaf2],
    [-29, 9, 7, 2.3, C.leaf],
    [-31, -4, 7.4, 2.5, C.autumn],
    [-2, -4.5, 6.4, 1.9, C.leaf],
    [3.2, -4.2, 7.6, 2.2, C.leaf2],
    [-2.2, 12.8, 5.2, 1.7, C.autumn],
    [-7, 13.4, 5.4, 1.8, C.leaf],
    [17.4, -5, 5.2, 1.7, C.autumn],
    [-3, -17, 6, 2, C.leaf],
    [10.5, -16.6, 5.6, 1.8, C.leaf2],
    [29, 20.4, 5.2, 1.8, C.leaf],
    [2, 24.4, 5.4, 1.9, C.leaf2],
    [-13, 24.6, 6, 2.1, C.autumn],
    [21.5, 30, 6.5, 2.4, C.leaf],
  ];
  trees.forEach(([x, y, h, r, leaf], i) =>
    out(
      x,
      y,
      () => tree(iso, x, y, GZ, h, r, leaf, t, i + 1),
      (g, ox, oy) => treeShadow(g, x, y, h, r, ox, oy),
    ),
  );
}

/** What moves and stands on the streets: lamps, a tram, a van at the door, parked cars, passers-by. */
export function street(iso: Iso, t: number, out: Put, tramY = -17 + t * 3.6) {
  const m = iso.m;
  STREET_LAMPS.forEach(([x, y], i) =>
    out(
      x,
      y,
      () => lampPost(iso, x, y, GZ, m.street(i, t)),
      (g, ox, oy) => {
        g.lineWidth = 0.16;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ox * 4.4, y + oy * 4.4);
        g.stroke();
      },
    ),
  );
  const lights = m.street(0, 99);
  // the tram comes down the main street through the whole shot
  const ty = tramY;
  out(
    21.1,
    ty,
    () => tram(iso, 21.1, ty, GZ, Math.max(lights, m.windowLight * 0.4)),
    (g, ox, oy) => boxShadow(g, 19.85, ty - 6, 22.35, ty + 6, 3.2, ox, oy),
  );
  if (lights > 0.05) {
    // its headlamp on the road ahead
    out(21.1, ty + 5.9, () => iso.ground(GZ + 0.02, (g) => pool(g, 21.1, ty + 9.5, 2.2, 4.6, [1, 0.9, 0.66], 0.55 * lights)));
  }
  // the van at the kerb by the door: deposits arriving
  out(
    19.75,
    -2.6,
    () => van(iso, 19.75, -2.6, GZ, rgb('#34415F'), 0),
    (g, ox, oy) => boxShadow(g, 18.7, -5.2, 20.8, 0, 2.35, ox, oy),
  );
  const cars: [number, number, RGB, 'x' | 'y'][] = [
    [26.4, -4.5, rgb('#B8552B'), 'y'],
    [26.4, 9.6, rgb('#DBC8A6'), 'y'],
    [1.5, 15.6, rgb('#2F7377'), 'x'],
    [-8.5, 15.6, rgb('#7B3154'), 'x'],
    [-4.6, -3, rgb('#C99A2E'), 'y'],
    [6, -10.1, rgb('#5E6F93'), 'x'],
    [-3, 21.4, rgb('#912D2D'), 'x'],
  ];
  for (const [x, y, col, along] of cars)
    out(
      x,
      y,
      () => car(iso, x, y, GZ, col, along),
      (g, ox, oy) => boxShadow(g, x - (along === 'x' ? 2.1 : 0.9), y - (along === 'x' ? 0.9 : 2.1), x + (along === 'x' ? 2.1 : 0.9), y + (along === 'x' ? 0.9 : 2.1), 1.3, ox, oy),
    );

  // passers-by
  const walkers: Guy[] = [
    { x: 17.3, y: -7.5 + t * 0.85, coat: COATS[1], face: Math.PI / 2, walk: t * 6.2, seed: 61, long: true },
    { x: 16.9, y: 13.4 - t * 0.8, coat: COATS[3], face: -Math.PI / 2, walk: t * 6 + 1, seed: 62, hat: 'fedora' },
    { x: -1.5 + t * 0.9, y: 13.5, coat: COATS[4], face: 0, walk: t * 6.4 + 2, seed: 63 },
    { x: 9.5 - t * 0.75, y: 12.9, coat: COATS[9], face: Math.PI, walk: t * 5.8 + 3, seed: 64, long: true },
    { x: -10.4, y: 9 - t * 0.8, coat: COATS[0], face: -Math.PI / 2, walk: t * 6 + 4, seed: 65 },
    { x: 29.2, y: -3 + t * 0.9, coat: COATS[6], face: Math.PI / 2, walk: t * 6.3 + 5, seed: 66 },
    { x: 3 + t * 0.8, y: -15.9, coat: COATS[7], face: 0, walk: t * 6.1, seed: 67 },
    { x: -16 + t * 0.5, y: 2.2 + t * 0.2, coat: COATS[5], face: 0.4, walk: t * 5.2, seed: 68, long: true },
    { x: 12 - t * 0.7, y: 23.4, coat: COATS[2], face: Math.PI, walk: t * 6, seed: 69 },
  ];
  walkers.forEach((p, i) => {
    if (hash(i, 17) > m.crowd + 0.25) return;
    p.z = GZ;
    out(
      p.x,
      p.y,
      () => person(iso, p, t),
      (g, ox, oy) => personShadow(g, p, ox, oy),
    );
  });

  // the guard carrying a case from the van to the door (until he is on the steps; then he is the room's)
  const gp = courier(t);
  if (gp.x > RW + 0.5) {
    out(
      gp.x,
      gp.y,
      () => person(iso, gp, t),
      (g, ox, oy) => personShadow(g, gp, ox, oy),
    );
  }
}

/** The courier's walk: from the van, along the pavement, up the steps and in. */
export function courier(t: number): Guy {
  const pts: [number, number][] = [
    [18.2, -0.6],
    [17.5, 4.2],
    [16.6, 5.5],
    [13.2, 5.6],
  ];
  const u = clamp(t / 9.5) * 3;
  const i = Math.min(2, Math.floor(u));
  const f = u - i;
  const x = lerp(pts[i][0], pts[i + 1][0], f);
  const y = lerp(pts[i][1], pts[i + 1][1], f);
  const face = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
  // up the steps
  const z = x > 16.3 ? GZ : x > 15.9 ? -0.333 : x > 15.5 ? -0.167 : 0;
  return { x, y, z, coat: C.navy, face, walk: t * 6.3, seed: 90, hat: 'cap', hatCol: C.navy, carry: rgb('#8E97A8') };
}

// ------------------------------------------------------------------ the bank

function wallPath(g: Ctx, len: number, wins: Win[]) {
  g.beginPath();
  g.rect(0, 0, len, WH);
  for (const w of wins) archPath(g, w.a0, w.b0, w.a1, w.b1);
}

function bank(iso: Iso, t: number, int: Item[], lampLevel: number[]) {
  const g = iso.g;
  const m = iso.m;
  const ox = -m.key[0] / m.key[2];
  const oy = -m.key[1] / m.key[2];
  iso.inside = true;
  iso.fog = 0;
  const floorPath = () => iso.path([[0, 0, 0], [RW, 0, 0], [RW, RD, 0], [0, RD, 0]]);

  // ---- the two standing walls: tops and cut ends
  const cut = iso.col(C.cut, UP, 1);
  iso.inside = false;
  iso.face([[-WT, -WT, WH], [0, -WT, WH], [0, RD + WT, WH], [-WT, RD + WT, WH]], iso.col(C.stoneTrim, UP));
  iso.face([[-WT, -WT, WH], [RW + WT, -WT, WH], [RW + WT, 0, WH], [-WT, 0, WH]], iso.col(C.stoneTrim, UP));
  iso.face([[-WT, RD + WT, GZ], [0, RD + WT, GZ], [0, RD + WT, WH], [-WT, RD + WT, WH]], iso.col(C.cut, YP));
  iso.face([[RW + WT, -WT, GZ], [RW + WT, 0, GZ], [RW + WT, 0, WH], [RW + WT, -WT, WH]], iso.col(C.cut, XP));
  iso.inside = true;

  // ---- inner faces. The windows are real holes: the street shows through them.
  const wall = (o: V3, u: V3, n: V3, len: number, wins: Win[], which: 'A' | 'B') => {
    const lit = iso.shade(C.stone, n, 1);
    iso.plane(o, u, UP, (g) => {
      wallPath(g, len, wins);
      const gr = g.createLinearGradient(0, 0, 0, WH);
      gr.addColorStop(0, css(scl(lit, 0.8)));
      gr.addColorStop(0.2, css(lit));
      gr.addColorStop(1, css(scl(lit, 1.05)));
      g.fillStyle = gr;
      g.fill('evenodd');
      // stone: mottle, courses, a cornice with dentils, pilasters between the windows
      g.save();
      wallPath(g, len, wins);
      g.clip('evenodd');
      g.globalCompositeOperation = 'soft-light';
      g.globalAlpha = 0.6;
      g.fillStyle = texture(g, 'stone', 30);
      g.fillRect(0, 0, len, WH);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(40,20,30,0.09)';
      for (const b of [2.05, 2.95, 3.85, 4.75]) g.fillRect(0, b, len, 0.035);
      g.fillStyle = css(iso.shade(C.stoneTrim, n, 1), 0.55);
      g.fillRect(0, 5.62, len, 0.58);
      g.fillStyle = 'rgba(40,20,30,0.2)';
      g.fillRect(0, 5.56, len, 0.06);
      for (let a = 0.1; a < len; a += 0.42) g.fillRect(a, 5.62, 0.2, 0.16);
      g.fillStyle = css(iso.shade(C.stoneTrim, n, 1), 0.4);
      const piers = which === 'B' ? [0.55, 3.9, 7.1, 10.45] : [0.5, 3.2, 7.3, 14.25];
      for (const a of piers) {
        g.fillRect(a - 0.32, 1.2, 0.64, 4.36);
        g.fillRect(a - 0.42, 5.2, 0.84, 0.36);
      }
      // panelling below: wood, with a brass rail
      g.fillStyle = css(iso.shade(C.wood, n, 1));
      g.fillRect(0, 0, len, 1.2);
      g.fillStyle = css(iso.shade(C.woodDark, n, 1));
      for (let a = 0.25; a < len - 0.5; a += 1.05) g.fillRect(a, 0.22, 0.82, 0.74);
      g.fillStyle = css(iso.shade(C.wood, n, 1));
      for (let a = 0.25; a < len - 0.5; a += 1.05) g.fillRect(a + 0.07, 0.29, 0.68, 0.6);
      g.globalCompositeOperation = 'soft-light';
      g.globalAlpha = 0.7;
      g.fillStyle = texture(g, 'wood', 40);
      g.fillRect(0, 0, len, 1.2);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.fillStyle = css(iso.shade(C.brass, n, 1, [0.25, 0.2, 0.1]));
      g.fillRect(0, 1.17, len, 0.07);
      // window surrounds
      g.strokeStyle = css(iso.shade(C.stoneTrim, n, 1), 0.8);
      g.lineWidth = 0.2;
      for (const w of wins) {
        g.beginPath();
        archPath(g, w.a0, w.b0, w.a1, w.b1);
        g.stroke();
      }
      g.restore();
    });
  };
  wall([0, 0, 0], YP, XP, RD, WIN_B, 'B');
  wall([0, 0, 0], XP, YP, RW, WIN_A, 'A');

  // ---- one wall's shadow on the other: its outline and its windows, thrown by the key
  const wallClip = (o: V3, u: V3, len: number, wins: Win[]) => () => {
    iso.plane(o, u, UP, (g) => wallPath(g, len, wins));
    g.clip('evenodd');
  };
  const holes = (s: Ctx, wins: Win[]) => {
    s.fillStyle = '#fff';
    s.beginPath();
    for (const w of wins) archPath(s, w.a0, w.b0, w.a1, w.b1);
    s.fill();
  };
  if (m.key[1] > 0.02 && m.key[0] < -0.02) {
    // the right wall is lit, and the left wall stands between it and the sun
    const tint = css(iso.shadowTint(YP, m.shadow));
    soft(g, 'shadow-wall', Math.min(2, m.soft * 0.5), '#fff', (s) => iso.on(s, () => iso.cast([0, 0, 0], YP, UP, 'y', 0, (s) => {
      s.fillStyle = tint;
      s.fillRect(-WT, -1, RD + WT * 2, WH + 1);
      holes(s, WIN_B);
    })), 'multiply', 1, wallClip([0, 0, 0], XP, RW, WIN_A));
  }
  if (m.key[0] > 0.02 && m.key[1] < -0.02) {
    const tint = css(iso.shadowTint(XP, m.shadow));
    soft(g, 'shadow-wall', Math.min(2, m.soft * 0.5), '#fff', (s) => iso.on(s, () => iso.cast([0, 0, 0], XP, UP, 'x', 0, (s) => {
      s.fillStyle = tint;
      s.fillRect(-WT, -1, RW + WT * 2, WH + 1);
      holes(s, WIN_A);
    })), 'multiply', 1, wallClip([0, 0, 0], YP, RD, WIN_B));
  }

  // ---- lamp light on the walls
  for (const l of LAMPS) {
    const lv = lampLevel[l.i];
    if (l.kind !== 'sconce' || lv < 0.01) continue;
    const onB = l.x < 1;
    g.save();
    wallClip([0, 0, 0], onB ? YP : XP, onB ? RD : RW, onB ? WIN_B : WIN_A)();
    iso.plane([0, 0, 0], onB ? YP : XP, UP, (g) => pool(g, onB ? l.y : l.x, l.z + 0.2, 2.4, 2.8, m.lampCol, 0.32 * lv));
    g.restore();
  }

  // ---- the windows: what is outside, the depth of the wall, the glazing bars
  const windows = (wins: Win[], u: V3, back: V3) => {
    for (const w of wins) {
      iso.clipPlane([0, 0, 0], u, UP, (g) => archPath(g, w.a0, w.b0, w.a1, w.b1), () => {
        iso.plane([0, 0, 0], u, UP, (g) => {
          const gr = g.createLinearGradient(0, w.b1, 0, w.b0);
          const a = 0.34 + 0.56 * Math.max(m.outGlow, m.spill * 0.9);
          gr.addColorStop(0, css(m.out[0], a));
          gr.addColorStop(1, css(m.out[1], a));
          g.fillStyle = gr;
          g.fillRect(w.a0, w.b0, w.a1 - w.a0, w.b1 - w.b0);
          // a reflection sliding across the glass
          g.fillStyle = 'rgba(255,255,255,0.1)';
          g.beginPath();
          g.moveTo(w.a0 + 0.2, w.b0);
          g.lineTo(w.a0 + 0.75, w.b0);
          g.lineTo(w.a0 + 1.9, w.b1);
          g.lineTo(w.a0 + 1.35, w.b1);
          g.fill();
        });
        // glazing bars, set half-way into the wall
        iso.plane([back[0] * 0.5, back[1] * 0.5, 0], u, UP, (g) => {
          g.strokeStyle = css(iso.shade(C.woodDark, norm([1, 1, 0]), 0));
          g.lineWidth = 0.075;
          const c = (w.a0 + w.a1) / 2;
          const r = (w.a1 - w.a0) / 2;
          g.beginPath();
          g.moveTo(c, w.b0);
          g.lineTo(c, w.b1);
          for (const b of [2.45, 3.4]) {
            g.moveTo(w.a0, b);
            g.lineTo(w.a1, b);
          }
          g.moveTo(w.a0, w.b1 - r);
          g.lineTo(w.a1, w.b1 - r);
          for (const an of [0.25, 0.75]) {
            g.moveTo(c, w.b1 - r);
            g.lineTo(c + Math.cos(an * Math.PI) * r, w.b1 - r + Math.sin(an * Math.PI) * r);
          }
          g.stroke();
        });
        // the wall's thickness: the sill and the far jamb catch the outside light
        const sill = css(mixc(iso.shade(C.stoneTrim, UP, 0), m.out[1], 0.45 * Math.max(m.outGlow, 0.25)));
        const jamb = css(mixc(iso.shade(C.stone, u, 0), m.out[1], 0.3 * Math.max(m.outGlow, 0.2)));
        const at = (a: number, b: number, d: number): V3 => [u[0] * a + back[0] * d, u[1] * a + back[1] * d, b];
        iso.face([at(w.a0, w.b0, 0), at(w.a1, w.b0, 0), at(w.a1, w.b0, 1), at(w.a0, w.b0, 1)], sill);
        iso.face([at(w.a0, w.b0, 0), at(w.a0, w.b0, 1), at(w.a0, w.b1, 1), at(w.a0, w.b1, 0)], jamb);
      });
    }
  };
  windows(WIN_B, YP, [-WT, 0, 0]);
  windows(WIN_A, XP, [0, -WT, 0]);
  vault(iso, t);
  clock(iso, t);

  // ---- the floor
  floor(iso);
  // its light: the walls' shadows with their window holes, then everything standing on it
  {
    const tint = css(iso.shadowTint(UP, m.shadow));
    soft(
      g,
      'shadow-in',
      Math.min(2, m.soft * 0.5),
      '#fff',
      (s) =>
        iso.on(s, () => {
          if (m.key[0] < -0.02)
            iso.cast([0, 0, 0], YP, UP, 'z', 0, (s) => {
              s.fillStyle = tint;
              s.fillRect(-WT, -0.5, RD + WT * 2, WH + 0.5);
              holes(s, WIN_B);
            });
          if (m.key[1] < -0.02)
            iso.cast([0, 0, 0], XP, UP, 'z', 0, (s) => {
              s.fillStyle = tint;
              s.fillRect(-WT, -0.5, RW + WT * 2, WH + 0.5);
              holes(s, WIN_A);
            });
          iso.ground(0, (s) => {
            s.fillStyle = tint;
            s.strokeStyle = tint;
            s.lineCap = 'round';
            if (m.key[0] > 0.02) boxShadow(s, RW, -WT, RW + WT, RD + WT, PH, ox, oy);
            if (m.key[1] > 0.02) boxShadow(s, -WT, RD, RW + WT, RD + WT, PH, ox, oy);
            for (const it of int) it.sh?.(s, ox, oy);
          });
        }),
      'multiply',
      1,
      () => {
        floorPath();
        g.clip();
      },
    );
  }
  g.save();
  floorPath();
  g.clip();
  // where walls meet the floor, a little darkness gathers
  iso.ground(0, (g) => {
    for (const [x0, y0, x1, y1] of [[0, 0, 1.6, 0], [0, 0, 0, 1.6]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(20,10,35,0.34)');
      gr.addColorStop(1, 'rgba(20,10,35,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, x1 ? 1.6 : RW, y1 ? 1.6 : RD);
    }
  });
  // the polished floor mirrors the bright windows
  const shine = Math.max(m.outGlow, 0.2);
  soft(g, 'reflect', 5, null, (s) => iso.on(s, () => {
    for (const [wins, u] of [[WIN_B, YP], [WIN_A, XP]] as const)
      iso.plane([0, 0, 0], u, [0, 0, -1], (s) => {
        const gr = s.createLinearGradient(0, 0, 0, 5.5);
        gr.addColorStop(0, css(m.out[1], 0.9));
        gr.addColorStop(1, css(m.out[0], 0.25));
        s.fillStyle = gr;
        s.beginPath();
        for (const w of wins) archPath(s, w.a0, w.b0, w.a1, w.b1);
        s.fill();
      });
  }), 'screen', 0.34 * shine);
  // lamp pools
  iso.ground(0.01, (g) => {
    for (const l of LAMPS) {
      const lv = lampLevel[l.i];
      if (lv < 0.01 || l.kind === 'desk') continue;
      if (l.kind === 'torch') pool(g, l.x, l.y, l.r * 1.3, l.r * 1.3, m.lampCol, 0.34 * lv);
      else pool(g, l.x + (l.x < 1 ? 0.9 : 0), l.y + (l.y < 1 ? 0.9 : 0), 2.3, 2.3, m.lampCol, 0.16 * lv);
    }
    // the strongroom's own cold light, lying on the floor in front of its door
    pool(g, VAULT.a + 0.3, 1.5, 2.3, 2.6, [0.75, 0.9, 1], 0.42 * m.vault);
  });
  g.restore();

  // ---- everything standing in the room, far to near
  int.sort((a, b) => a.d - b.d);
  for (const it of int) it.draw();

  // ---- light in the air: shafts through the windows, dust turning in them
  if (m.shafts > 0.02) shafts(iso, t);

  // ---- the near walls, cut down to a parapet, and the way in
  iso.inside = false;
  const stoneX = iso.col(C.stone, XP);
  const stoneY = iso.col(C.stone, YP);
  iso.face([[RW + WT, -WT, GZ], [RW + WT, RD + WT, GZ], [RW + WT, RD + WT, PH], [RW + WT, -WT, PH]], stoneX);
  iso.face([[-WT, RD + WT, GZ], [RW + WT, RD + WT, GZ], [RW + WT, RD + WT, PH], [-WT, RD + WT, PH]], stoneY);
  // a plinth course and the stone's texture
  iso.plane([RW + WT, -WT, GZ], YP, UP, (g) => {
    g.fillStyle = iso.col(scl(C.stone, 0.8), XP);
    g.fillRect(0, 0, RD + WT * 2, 0.5);
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.6;
    g.fillStyle = texture(g, 'stone', 30);
    g.fillRect(0, 0, RD + WT * 2, PH - GZ);
  });
  iso.plane([-WT, RD + WT, GZ], XP, UP, (g) => {
    g.fillStyle = iso.col(scl(C.stone, 0.8), YP);
    g.fillRect(0, 0, RW + WT * 2, 0.5);
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.6;
    g.fillStyle = texture(g, 'stone', 30);
    g.fillRect(0, 0, RW + WT * 2, PH - GZ);
  });
  // the cut: one dark, warm colour wherever the model is sliced
  iso.face([[RW, 0, PH], [RW + WT, 0, PH], [RW + WT, RD + WT, PH], [RW, RD + WT, PH]], cut);
  iso.face([[0, RD, PH], [RW, RD, PH], [RW, RD + WT, PH], [0, RD + WT, PH]], cut);
  entrance(iso, t);
  iso.inside = false;
}

/** The marble floor: cream slabs, small dark squares where they meet, a dark border, the carpet. */
function floor(iso: Iso) {
  const m = iso.m;
  iso.ground(0, (g) => {
    g.fillStyle = iso.col(C.marble, UP);
    g.fillRect(0, 0, RW, RD);
    g.fillStyle = iso.col(C.marbleDark, UP);
    g.fillRect(0.45, 0.45, RW - 0.9, 0.3);
    g.fillRect(0.45, RD - 0.75, RW - 0.9, 0.3);
    g.fillRect(0.45, 0.45, 0.3, RD - 0.9);
    g.fillRect(RW - 0.75, 0.45, 0.3, RD - 0.9);
    g.strokeStyle = 'rgba(60,40,50,0.16)';
    g.lineWidth = 0.03;
    g.beginPath();
    for (let x = 1.5; x < RW - 1; x += 1.5) {
      g.moveTo(x, 0.75);
      g.lineTo(x, RD - 0.75);
    }
    for (let y = 1.25; y < RD - 1; y += 1.5) {
      g.moveTo(0.75, y);
      g.lineTo(RW - 0.75, y);
    }
    g.stroke();
    g.fillStyle = iso.col(C.marbleDark, UP);
    for (let x = 1.5; x < RW - 1; x += 1.5)
      for (let y = 1.25; y < RD - 1; y += 1.5) {
        g.save();
        g.translate(x, y);
        g.rotate(Math.PI / 4);
        g.fillRect(-0.17, -0.17, 0.34, 0.34);
        g.restore();
      }
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.75;
    g.fillStyle = texture(g, 'marble', 34);
    g.fillRect(0, 0, RW, RD);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    // the carpet: door to counter
    g.fillStyle = iso.col(C.carpet, UP);
    g.fillRect(4.6, 4.4, 10.1, 2.2);
    g.strokeStyle = iso.col(C.carpetEdge, UP);
    g.lineWidth = 0.07;
    g.strokeRect(4.78, 4.58, 9.74, 1.84);
    g.lineWidth = 0.03;
    g.strokeRect(4.92, 4.72, 9.46, 1.56);
    g.fillStyle = iso.col(mixc(C.carpet, C.carpetEdge, 0.5), UP);
    for (let x = 5.6; x < 14; x += 1.1) {
      g.save();
      g.translate(x, 5.5);
      g.rotate(Math.PI / 4);
      g.fillRect(-0.16, -0.16, 0.32, 0.32);
      g.restore();
    }
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.5;
    g.fillStyle = texture(g, 'speckle', 60);
    g.fillRect(4.6, 4.4, 10.1, 2.2);
  });
  void m;
}

/** The strongroom: a round steel door standing open, and what it guards glinting inside. */
function vault(iso: Iso, t: number) {
  const g = iso.g;
  const m = iso.m;
  const V = VAULT;
  const vis = sunVis(m, V.a, 0.05, V.b);
  // the collar set into the wall
  iso.plane([0, 0, 0], XP, UP, (g) => {
    const gr = g.createLinearGradient(V.a - V.r, V.b + V.r, V.a + V.r, V.b - V.r);
    gr.addColorStop(0, iso.col(C.steel, YP, vis, [0.25, 0.25, 0.25]));
    gr.addColorStop(0.5, iso.col(C.steelDark, YP, vis));
    gr.addColorStop(1, iso.col(C.steel, YP, vis));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(V.a, V.b, V.r + 0.42, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(20,20,40,0.35)';
    g.lineWidth = 0.05;
    g.beginPath();
    g.arc(V.a, V.b, V.r + 0.2, 0, TAU);
    g.stroke();
    g.fillStyle = iso.col(C.brass, YP, vis, [0.3, 0.25, 0.1]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.beginPath();
      g.arc(V.a + Math.cos(a) * (V.r + 0.3), V.b + Math.sin(a) * (V.r + 0.3), 0.05, 0, TAU);
      g.fill();
    }
  });
  // inside: lit by its own cold lamp, whatever the hour
  const own = (alb: RGB, k = 1) => css(mixc(scl(iso.shade(alb, UP, 0), 0.8), mulc(alb, [0.82, 0.92, 1.05]), 0.25 + 0.6 * m.vault * k));
  iso.clipPlane([0, 0, 0], XP, UP, (g) => g.arc(V.a, V.b, V.r, 0, TAU), () => {
    g.fillStyle = own(C.steelDark, 0.5);
    g.fillRect(0, 0, W, H);
    for (const d of [0.3, 0.6, 0.9])
      iso.plane([0, -d, 0], XP, UP, (g) => {
        g.strokeStyle = own(C.steel, 0.4 + d * 0.5);
        g.lineWidth = 0.09;
        g.beginPath();
        g.arc(V.a, V.b, V.r - 0.03, 0, TAU);
        g.stroke();
      });
    iso.clipPlane([0, -1.1, 0], XP, UP, (g) => g.arc(V.a, V.b, V.r - 0.06, 0, TAU), () => {
      // back wall: safe-deposit boxes
      iso.plane([0, -5.2, 0], XP, UP, (g) => {
        g.fillStyle = own(C.steelDark);
        g.fillRect(6, 0, 12, 7);
        g.fillStyle = own(C.steel);
        for (let a = 8.4; a < 16.5; a += 0.5) for (let b = 0.7; b < 5.4; b += 0.38) g.fillRect(a, b, 0.43, 0.31);
        g.fillStyle = own(C.brass, 1.2);
        for (let a = 8.4; a < 16.5; a += 0.5)
          for (let b = 0.7; b < 5.4; b += 0.38) {
            g.beginPath();
            g.arc(a + 0.33, b + 0.15, 0.035, 0, TAU);
            g.fill();
          }
      });
      // the floor of the strongroom
      iso.face([[7, -5.2, 0.4], [17, -5.2, 0.4], [17, -1.1, 0.4], [7, -1.1, 0.4]], own([0.3, 0.33, 0.4], 0.8));
      // shelves of gold along the side wall, and a table of it in the middle
      iso.plane([9.3, -5.2, 0], YP, UP, (g) => {
        g.fillStyle = own([0.22, 0.25, 0.33]);
        g.fillRect(0, 0.4, 4.2, 5);
        for (const b of [1.15, 1.95, 2.75, 3.55]) {
          g.fillStyle = own(C.steel, 0.7);
          g.fillRect(0, b - 0.08, 4.2, 0.08);
          g.fillStyle = own(C.gold, 1.5);
          for (let a = 0.2; a < 3.9; a += 0.4) {
            g.fillRect(a, b, 0.34, 0.15);
            if (hash(Math.round(a * 10), Math.round(b * 10)) < 0.7) g.fillRect(a + 0.1, b + 0.16, 0.34, 0.15);
          }
        }
      });
      iso.box(10.9, -4.2, 0.4, 13.2, -2.5, 1.15, { x: C.steelDark, y: C.steelDark, t: C.steel }, 0, [0.4, 0.45, 0.55]);
      const gold = own(C.gold, 1.6);
      const goldTop = own(mixc(C.gold, [1, 1, 0.8], 0.5), 1.8);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const x = 11.05 + i * 0.52;
          const y = -4.05 + j * 0.5;
          const h = 0.18 * (1 + ((i * 3 + j * 5) % 3));
          iso.face([[x + 0.42, y, 1.15], [x + 0.42, y + 0.36, 1.15], [x + 0.42, y + 0.36, 1.15 + h], [x + 0.42, y, 1.15 + h]], gold);
          iso.face([[x, y + 0.36, 1.15], [x + 0.42, y + 0.36, 1.15], [x + 0.42, y + 0.36, 1.15 + h], [x, y + 0.36, 1.15 + h]], gold);
          iso.face([[x, y, 1.15 + h], [x + 0.42, y, 1.15 + h], [x + 0.42, y + 0.36, 1.15 + h], [x, y + 0.36, 1.15 + h]], goldTop);
        }
      // gold catches the lamp
      const rand = prng(77);
      for (let i = 0; i < 9; i++) {
        const x = 11 + rand() * 2.2;
        const y = -4.1 + rand() * 1.6;
        const tw = Math.max(0, Math.sin(t * (1.1 + rand()) + rand() * 6)) ** 6;
        sparkle(g, iso.sx(x, y), iso.sy(x, y, 1.5 + rand() * 0.3), 14 + rand() * 12, [1, 0.93, 0.7], tw * (0.5 + 0.5 * m.vault));
      }
      glow(g, iso.sx(V.a + 0.6, -3), iso.sy(V.a + 0.6, -3, 3.6), 3.4 * iso.cam.zoom, [0.8, 0.92, 1], 0.5 * m.vault);
    });
  });
  // the edge of the opening catches the room's light
  iso.plane([0, 0, 0], XP, UP, (g) => {
    g.strokeStyle = iso.col(C.steel, UP, vis, [0.3, 0.3, 0.3]);
    g.lineWidth = 0.06;
    g.beginPath();
    g.arc(V.a, V.b, V.r, 0, TAU);
    g.stroke();
  });
}

/** The vault door, standing open into the room. It is furniture: it sorts with everything else. */
function vaultDoor(iso: Iso) {
  const m = iso.m;
  const V = VAULT;
  const ang = (99 * Math.PI) / 180;
  const u: V3 = [Math.cos(ang), Math.sin(ang), 0];
  const n: V3 = [Math.sin(ang), -Math.cos(ang), 0];
  const hinge: V3 = [V.a - V.r - 0.12, 0.12, 0];
  const cx = V.r + 0.3;
  const vis = sunVis(m, hinge[0] + 0.3, 1.9, V.b);
  const thick = 0.46;
  // the slab's edge: a stack of discs from the back face to the front
  for (let i = 0; i <= 10; i++) {
    const d = thick * (1 - i / 10);
    iso.plane([hinge[0] - n[0] * d, hinge[1] - n[1] * d, 0], u, UP, (g) => {
      g.fillStyle = iso.col(mixc(C.steelDark, C.steel, 0.25 + 0.5 * (i / 10)), norm([u[0] + n[0] * 0.3, u[1] + n[1] * 0.3, 0.75]), vis, [0.12, 0.12, 0.14]);
      g.beginPath();
      g.arc(cx, V.b, V.r + 0.16, 0, TAU);
      g.fill();
    });
  }
  iso.plane(hinge, u, UP, (g) => {
    const R = V.r + 0.16;
    const sheen = (c0: RGB, c1: RGB) => {
      const gr = g.createLinearGradient(cx - R, V.b + R, cx + R, V.b - R);
      gr.addColorStop(0, iso.col(c1, n, vis, [0.3, 0.3, 0.32]));
      gr.addColorStop(0.35, iso.col(c0, n, vis));
      gr.addColorStop(0.6, iso.col(c1, n, vis, [0.16, 0.16, 0.18]));
      gr.addColorStop(1, iso.col(c0, n, vis));
      return gr;
    };
    // hinge straps from the wall onto the slab
    g.fillStyle = iso.col(C.steelDark, n, vis, [0.1, 0.1, 0.12]);
    for (const b of [V.b - 0.95, V.b + 0.95]) {
      g.beginPath();
      g.roundRect(-0.12, b - 0.16, 0.95, 0.32, 0.08);
      g.fill();
    }
    g.fillStyle = sheen(C.steelDark, C.steel);
    g.beginPath();
    g.arc(cx, V.b, R, 0, TAU);
    g.fill();
    g.fillStyle = sheen(mixc(C.steelDark, [0.1, 0.12, 0.2], 0.4), C.steelDark);
    g.beginPath();
    g.arc(cx, V.b, R * 0.82, 0, TAU);
    g.fill();
    // the bolts that throw into the collar
    g.fillStyle = sheen(C.steel, [0.92, 0.94, 0.98]);
    for (let i = 0; i < 10; i++) {
      g.save();
      g.translate(cx, V.b);
      g.rotate((i / 10) * TAU + 0.16);
      g.beginPath();
      g.roundRect(R * 0.46, -0.075, R * 0.42, 0.15, 0.05);
      g.fill();
      g.restore();
    }
    const brass = iso.col(C.brass, n, vis, [0.3, 0.24, 0.1]);
    g.strokeStyle = brass;
    g.lineWidth = 0.1;
    g.beginPath();
    g.arc(cx, V.b, R * 0.46, 0, TAU);
    g.stroke();
    // the wheel
    g.lineWidth = 0.06;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      g.moveTo(cx, V.b);
      g.lineTo(cx + Math.cos(a) * R * 0.36, V.b + Math.sin(a) * R * 0.36);
    }
    g.stroke();
    g.beginPath();
    g.arc(cx, V.b, R * 0.3, 0, TAU);
    g.stroke();
    g.fillStyle = brass;
    g.beginPath();
    g.arc(cx, V.b, R * 0.11, 0, TAU);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      g.beginPath();
      g.arc(cx + Math.cos(a) * R * 0.36, V.b + Math.sin(a) * R * 0.36, 0.055, 0, TAU);
      g.fill();
    }
    g.fillStyle = iso.col(C.steel, n, vis, [0.3, 0.3, 0.3]);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      g.beginPath();
      g.arc(cx + Math.cos(a) * R * 0.91, V.b + Math.sin(a) * R * 0.91, 0.035, 0, TAU);
      g.fill();
    }
    // a bright edge where the slab turns to the light
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 0.035;
    g.beginPath();
    g.arc(cx, V.b, R - 0.03, 1.6, 3.5);
    g.stroke();
  });
}

function clock(iso: Iso, t: number) {
  const vis = sunVis(iso.m, 7.3, 0.05, 4.75);
  iso.plane([7.3, 0, 4.72], XP, UP, (g) => {
    g.fillStyle = iso.col(C.brass, YP, vis, [0.25, 0.2, 0.1]);
    g.beginPath();
    g.arc(0, 0, 0.56, 0, TAU);
    g.fill();
    g.fillStyle = iso.col([0.96, 0.93, 0.85], YP, vis, [0.1, 0.1, 0.1]);
    g.beginPath();
    g.arc(0, 0, 0.47, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(40,30,40,0.7)';
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate((i / 12) * TAU);
      g.fillRect(-0.012, 0.36, 0.024, 0.07);
      g.restore();
    }
    g.strokeStyle = 'rgba(30,22,34,0.9)';
    g.lineCap = 'round';
    g.lineWidth = 0.035;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-0.17, 0.14);
    g.stroke();
    g.lineWidth = 0.025;
    g.beginPath();
    const a = Math.PI / 2 - 1.1 - t * 0.012;
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36);
    g.stroke();
  });
}

/** Sun through the windows, seen in the air: a soft beam from each pane to its patch on the floor, and dust in it. */
function shafts(iso: Iso, t: number) {
  const g = iso.g;
  const m = iso.m;
  const k = m.key;
  const beams: { wins: Win[]; u: V3 }[] = [];
  if (k[0] < -0.02) beams.push({ wins: WIN_B, u: YP });
  if (k[1] < -0.02) beams.push({ wins: WIN_A, u: XP });
  const kc = m.keyCol;
  const kmax = Math.max(kc[0], kc[1], kc[2]);
  const col: RGB = [kc[0] / kmax, kc[1] / kmax, kc[2] / kmax];
  for (const { wins, u } of beams)
    for (const w of wins) {
      const at = (a: number, b: number): V3 => [u[0] * a, u[1] * a, b];
      const down = (p: V3): V3 => [p[0] - (k[0] * p[2]) / k[2], p[1] - (k[1] * p[2]) / k[2], 0];
      const top = at((w.a0 + w.a1) / 2, (w.b0 + w.b1) / 2);
      const end = down(top);
      const corners = [at(w.a0, w.b0), at(w.a1, w.b0), at(w.a1, w.b1), at(w.a0, w.b1)];
      const pts = [...corners, ...corners.map(down)].map((p) => [iso.sx(p[0], p[1]), iso.sy(p[0], p[1], p[2])]);
      const hull = convexHull(pts);
      const gr = g.createLinearGradient(iso.sx(top[0], top[1]), iso.sy(top[0], top[1], top[2]), iso.sx(end[0], end[1]), iso.sy(end[0], end[1], 0));
      gr.addColorStop(0, css(col, 0.3 * m.shafts));
      gr.addColorStop(0.55, css(col, 0.12 * m.shafts));
      gr.addColorStop(1, css(col, 0.02 * m.shafts));
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = gr;
      g.beginPath();
      hull.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
      g.restore();
      // dust: each mote rides the beam slowly and turns in and out of the light
      const rand = prng(Math.round(w.a0 * 100) + (u[0] ? 5 : 0));
      for (let i = 0; i < 16; i++) {
        const a = lerp(w.a0, w.a1, rand());
        const b = lerp(w.b0, w.b1, rand());
        const f = (rand() + t * (0.012 + rand() * 0.02)) % 1;
        const p = at(a, b);
        const q = down(p);
        const x = lerp(p[0], q[0], f) + Math.sin(t * 0.5 + i) * 0.05;
        const y = lerp(p[1], q[1], f);
        const z = lerp(p[2], 0, f) + Math.sin(t * 0.4 + i * 2) * 0.06;
        const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + rand() * 1.4) + rand() * 6);
        glow(g, iso.sx(x, y), iso.sy(x, y, z), 2.2 + rand() * 2.2, [1, 0.95, 0.8], 0.75 * tw * m.shafts);
      }
    }
}

function convexHull(pts: number[][]): number[][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: number[][] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: number[][] = [];
  for (const q of p.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** The way in: a stone portal in the cut wall, glazed brass doors standing open, steps to the street. */
export function entrance(iso: Iso, t: number) {
  const m = iso.m;
  const g = iso.g;
  const x0 = RW;
  const x1 = RW + WT;
  // steps
  iso.box(x1, 3.7, GZ, x1 + 0.45, 7.3, -0.167, C.stoneTrim);
  iso.box(x1 + 0.45, 3.7, GZ, x1 + 0.9, 7.3, -0.333, C.stoneTrim);
  // landing, where the doorway cuts through the parapet
  iso.face([[x0, 4.4, 0], [x1, 4.4, 0], [x1, 6.6, 0], [x0, 6.6, 0]], iso.col(C.marble, UP));
  // door leaves, open inwards against the jambs
  const lit = Math.max(m.spill, 0.2);
  for (const y of [4.42, 6.58]) {
    iso.plane([x0 - 1.05, y, 0], XP, UP, (g) => {
      g.fillStyle = css(mixc(iso.shade([0.5, 0.62, 0.7], YP), m.lampCol, 0.35 * lit), 0.4);
      g.fillRect(0, 0, 1.05, 2.9);
      g.strokeStyle = iso.col(C.brass, YP, 1, [0.3, 0.24, 0.1]);
      g.lineWidth = 0.09;
      g.strokeRect(0.045, 0.045, 0.96, 2.81);
      g.lineWidth = 0.05;
      g.beginPath();
      g.moveTo(0.05, 1.1);
      g.lineTo(1, 1.1);
      g.stroke();
    });
  }
  // the portal
  iso.box(x0, 3.9, GZ, x1, 4.4, 3.5, C.stone);
  iso.box(x0, 6.6, GZ, x1, 7.1, 3.5, C.stone);
  iso.box(x0 - 0.05, 3.8, 3.5, x1 + 0.1, 7.2, 4.15, { x: C.stoneTrim, y: C.stoneTrim, t: C.cut });
  iso.plane([x1 + 0.1, 3.8, 3.5], YP, UP, (g) => {
    g.fillStyle = iso.col(C.brass, XP, 1, [0.3, 0.24, 0.1]);
    g.fillRect(0.5, 0.2, 2.4, 0.26);
  });
  // a lantern each side of the door
  for (const y of [3.75, 7.25]) {
    const lv = m.street(1, t);
    iso.box(x1 + 0.02, y - 0.13, 2.2, x1 + 0.3, y + 0.13, 2.75, mixc([0.4, 0.42, 0.5], scl(m.lampCol, 1.4), lv));
    if (lv > 0.02) glow(g, iso.sx(x1 + 0.2, y), iso.sy(x1 + 0.2, y, 2.5), 1.7 * iso.cam.zoom, m.lampCol, 0.8 * lv);
  }
}

// ------------------------------------------------------------------ the room's furniture and people

function furnish(iso: Iso, t: number, ins: Put, lampLevel: number[], lampAt: (x: number, y: number, z?: number) => RGB) {
  const m = iso.m;
  const sv = (x: number, y: number, z = 0.6) => sunVis(m, x, y, z);
  const brassX: RGB = [0.3, 0.24, 0.1];

  // ---- the counter: four stations, wood below, marble on top, glass and brass above
  STATIONS.forEach((yc, i) => {
    const y0 = yc - 1.1;
    const y1 = yc + 1.1;
    ins(
      2.9,
      yc,
      () => {
        const g = iso.g;
        const v = sv(3.3, yc, 0.8);
        const ex = lampAt(3.4, yc, 0.8);
        iso.box(2.45, y0, 0, 3.25, y1, 1.05, { x: C.wood, y: C.wood }, v, ex);
        iso.plane([3.25, y0, 0], YP, UP, (g) => {
          g.fillStyle = iso.col(C.woodDark, XP, v, ex);
          g.fillRect(0.14, 0.2, 0.88, 0.7);
          g.fillRect(1.18, 0.2, 0.88, 0.7);
          g.fillStyle = iso.col(C.wood, XP, v, ex);
          g.fillRect(0.2, 0.26, 0.76, 0.58);
          g.fillRect(1.24, 0.26, 0.76, 0.58);
          g.fillStyle = iso.col(C.brass, XP, v, brassX);
          g.fillRect(0, 0, 2.2, 0.1);
          g.globalCompositeOperation = 'soft-light';
          g.globalAlpha = 0.7;
          g.fillStyle = texture(g, 'wood', 40);
          g.fillRect(0, 0, 2.2, 1.05);
        });
        iso.box(2.35, y0, 1.05, 3.37, y1, 1.15, C.marble, sv(2.9, yc, 1.15), scl(lampAt(2.9, yc, 1.2), 0.4));
        // the banker's lamp: brass stem, green glass, its little pool on the marble
        const lv = lampLevel[9 + i];
        const lx = 2.8;
        const ly = yc - 0.72;
        iso.ground(1.16, (g) => pool(g, lx + 0.15, ly + 0.2, 0.7, 0.7, [1, 0.86, 0.55], 0.3 * lv));
        iso.cyl(lx, ly, 1.15, 1.5, 0.025, C.brass, 1, brassX, null);
        iso.box(lx - 0.1, ly - 0.24, 1.48, lx + 0.1, ly + 0.24, 1.6, mixc(rgb('#1E7A4C'), [0.45, 1, 0.66], 0.25 + 0.75 * lv), 1, scl([0.3, 1, 0.55], 0.9 * lv));
        if (lv > 0.03) glow(g, iso.sx(lx, ly), iso.sy(lx, ly, 1.5), 0.8 * iso.cam.zoom, [0.62, 1, 0.56], 0.36 * lv);
        // the tray, and what is on it
        iso.cyl(3.22, yc, 1.15, 1.18, 0.2, C.brass, sv(3.2, yc, 1.2), brassX);
        // glass above the counter, in a brass frame, with an opening at the station
        iso.plane([3.3, y0, 1.15], YP, UP, (g) => {
          const gr = g.createLinearGradient(0, 0, 0.9, 0.95);
          gr.addColorStop(0, 'rgba(255,255,255,0.1)');
          gr.addColorStop(0.5, 'rgba(210,235,255,0.03)');
          gr.addColorStop(1, 'rgba(255,255,255,0.08)');
          g.fillStyle = gr;
          g.beginPath();
          g.rect(0, 0, 2.2, 0.95);
          archPath(g, 0.72, 0, 1.48, 0.62);
          g.fill('evenodd');
          g.fillStyle = 'rgba(255,255,255,0.1)';
          g.beginPath();
          g.moveTo(0.1, 0);
          g.lineTo(0.3, 0);
          g.lineTo(0.62, 0.95);
          g.lineTo(0.42, 0.95);
          g.fill();
          g.strokeStyle = iso.col(C.brass, XP, v, brassX);
          g.lineWidth = 0.055;
          g.strokeRect(0.03, 0, 2.14, 0.95);
          g.lineWidth = 0.04;
          g.beginPath();
          archPath(g, 0.72, 0, 1.48, 0.62);
          g.stroke();
        });
      },
      (g, ox, oy) => boxShadow(g, 2.35, y0, 3.37, y1, 1.15, ox, oy),
    );
    // the teller
    const teller: Guy = { x: 1.6, y: yc + 0.05, coat: C.uniform, face: 0, seed: 20 + i, reach: 0.35 + 0.3 * Math.sin(t * 0.9 + i * 2) };
    ins(teller.x, teller.y, () => person(iso, teller, t, sunOn(m, teller.x, teller.y), lampAt(teller.x, teller.y, 1.4)), (g, ox, oy) => personShadow(g, teller, ox, oy));
  });

  // ---- people. A fixed cast; the mood says how many of them are in today.
  const cast: (Guy & { always?: boolean })[] = [
    // at the counter
    { x: 4.15, y: 2.0, coat: COATS[0], face: Math.PI, seed: 1, reach: 0.5 + 0.4 * Math.sin(t * 0.8), long: true },
    { x: 4.15, y: 4.2, coat: COATS[2], face: Math.PI, seed: 2, reach: 0.4 + 0.4 * Math.sin(t * 0.7 + 2), hat: 'fedora', hatCol: [0.25, 0.16, 0.2], always: true },
    { x: 4.15, y: 8.6, coat: COATS[4], face: Math.PI, seed: 3, reach: 0.45 + 0.4 * Math.sin(t * 0.9 + 4) },
    // the queue on the carpet
    { x: 5.75, y: 5.55, coat: COATS[3], face: Math.PI, seed: 4, always: true },
    { x: 6.85, y: 5.38, coat: COATS[5], face: Math.PI + 0.2, seed: 5, long: true },
    { x: 7.95, y: 5.62, coat: COATS[1], face: Math.PI - 0.15, seed: 6, hat: 'fedora', hatCol: [0.3, 0.24, 0.2] },
    { x: 9.05, y: 5.45, coat: COATS[8], face: Math.PI, seed: 7, carry: rgb('#6B3A26') },
    // writing at the round table
    { x: 9.25, y: 9.62, coat: COATS[6], face: -Math.PI / 2, seed: 8, reach: 0.5, always: true },
    // two talking by the palm
    { x: 12.3, y: 8.95, coat: COATS[9], face: 0.5, seed: 9, long: true },
    { x: 13.0, y: 9.4, coat: COATS[7], face: Math.PI + 0.5, seed: 10 },
    // coming in along the carpet, and one leaving
    { x: 14.4 - t * 0.62, y: 4.95, coat: COATS[0], face: Math.PI, walk: t * 6.2, seed: 11, long: true, always: true },
    { x: 6.4 + t * 0.66, y: 7.3, coat: COATS[4], face: 0, walk: t * 6.4 + 1.5, seed: 12, hat: 'fedora' },
    { x: 7.2, y: 2.3 + t * 0.2, coat: COATS[2], face: Math.PI / 2, walk: t * 4.5, seed: 13, long: true },
  ];
  cast.forEach((p, i) => {
    if (!p.always && hash(i, 5) > m.crowd) return;
    ins(p.x, p.y, () => person(iso, p, t, sunOn(m, p.x, p.y), lampAt(p.x, p.y, 1.4)), (g, ox, oy) => personShadow(g, p, ox, oy));
  });
  // the guard by the strongroom
  const guard: Guy = { x: 14.0, y: 1.7, coat: C.navy, face: Math.PI / 2 + 0.4, seed: 30, hat: 'cap', hatCol: C.navy };
  ins(guard.x, guard.y, () => person(iso, guard, t, sunOn(m, guard.x, guard.y), lampAt(guard.x, guard.y, 1.4)), (g, ox, oy) => personShadow(g, guard, ox, oy));
  // the courier, once he is through the door
  const gp = courier(t);
  if (gp.x <= RW + 0.5) ins(Math.min(gp.x, RW - 0.2), gp.y, () => person(iso, gp, t, sunOn(m, gp.x, gp.y), lampAt(gp.x, gp.y, 1.4)), (g, ox, oy) => personShadow(g, gp, ox, oy));

  // ---- money on the move: coins over the counter, a trolley to the strongroom
  STATIONS.forEach((yc, i) => {
    if (i === 2) return;
    ins(3.6, yc + 0.01, () => {
      const g = iso.g;
      for (let k = 0; k < 3; k++) {
        const f = (t * 0.55 + k * 0.33 + i * 0.4) % 1;
        const x = lerp(3.95, 3.25, ease.io(clamp(f * 1.6)));
        const z = 1.22 + Math.sin(clamp(f * 1.6) * Math.PI) * 0.3;
        const a = seg(f, 0, 0.08) * (1 - seg(f, 0.62, 0.72));
        if (a <= 0) continue;
        coin(iso, x, yc + (k - 1) * 0.06, z, a, t + k);
      }
      // the little pile that has landed
      for (let k = 0; k < 3; k++) iso.cyl(3.2 + (k - 1) * 0.09, yc + (k % 2) * 0.08 - 0.04, 1.18, 1.2 + 0.025 * (1 + ((k + i) % 3)), 0.055, C.gold, sv(3.2, yc, 1.2), [0.35, 0.28, 0.1]);
      const tw = Math.max(0, Math.sin(t * 2.1 + i * 1.7)) ** 8;
      sparkle(g, iso.sx(3.2, yc), iso.sy(3.2, yc, 1.26), 16, [1, 0.94, 0.7], tw * 0.9);
    });
  });
  const tr = trolley(t);
  ins(
    tr.x,
    tr.y,
    () => {
      const g = iso.g;
      const v = sunOn(m, tr.x, tr.y, 1);
      const ex = lampAt(tr.x, tr.y, 0.8);
      iso.box(tr.x - 0.5, tr.y - 0.34, 0.12, tr.x + 0.5, tr.y + 0.34, 0.2, C.brass, v, brassX);
      for (const [dx, dy] of [[-0.45, -0.3], [0.45, -0.3], [0.45, 0.3], [-0.45, 0.3]]) iso.cyl(tr.x + dx, tr.y + dy, 0.2, 0.86, 0.02, C.brass, v, brassX, null);
      iso.box(tr.x - 0.5, tr.y - 0.34, 0.82, tr.x + 0.5, tr.y + 0.34, 0.9, C.brass, v, brassX);
      // sacks below, stacked coin above
      for (const [dx, dy] of [[-0.22, 0], [0.2, 0.02]]) iso.ball(tr.x + dx, tr.y + dy, 0.4, 0.21, [0.82, 0.74, 0.58], v, ex);
      for (let k = 0; k < 6; k++) iso.cyl(tr.x - 0.34 + (k % 3) * 0.3, tr.y - 0.14 + Math.floor(k / 3) * 0.26, 0.9, 1.0 + 0.05 * ((k * 5) % 4), 0.1, C.gold, v, addc(ex, [0.3, 0.24, 0.08]));
      const tw = Math.max(0, Math.sin(t * 1.7 + 1)) ** 6;
      sparkle(g, iso.sx(tr.x - 0.04, tr.y + 0.1), iso.sy(tr.x - 0.04, tr.y + 0.1, 1.16), 20, [1, 0.94, 0.7], tw);
    },
    (g, ox, oy) => boxShadow(g, tr.x - 0.5, tr.y - 0.34, tr.x + 0.5, tr.y + 0.34, 1, ox, oy),
  );
  const clerk: Guy = { x: tr.x - Math.cos(tr.face) * 0.85, y: tr.y - Math.sin(tr.face) * 0.85, coat: C.uniform, face: tr.face, walk: t * 5.6, seed: 31, reach: 0.9 };
  ins(clerk.x, clerk.y, () => person(iso, clerk, t, sunOn(m, clerk.x, clerk.y), lampAt(clerk.x, clerk.y, 1.4)), (g, ox, oy) => personShadow(g, clerk, ox, oy));

  // ---- the vault door
  ins(VAULT.a - VAULT.r - 0.3, 2.0, () => vaultDoor(iso), (g, ox, oy) => boxShadow(g, VAULT.a - VAULT.r - 0.8, 0.1, VAULT.a - VAULT.r - 0.1, 3.9, 4.1, ox, oy));

  // ---- standing lamps: brass, with a glass globe
  LAMPS.forEach((l) => {
    const lv = lampLevel[l.i];
    if (l.kind === 'torch') {
      ins(
        l.x,
        l.y,
        () => {
          const g = iso.g;
          const v = sv(l.x, l.y, 1.5);
          iso.cyl(l.x, l.y, 0, 0.12, 0.26, C.brass, v, brassX);
          iso.cyl(l.x, l.y, 0.12, l.z - 0.2, 0.04, C.brass, v, brassX, null);
          iso.cyl(l.x, l.y, l.z - 0.3, l.z - 0.2, 0.12, C.brass, v, brassX);
          globe(iso, l.x, l.y, l.z, 0.27, lv);
          // its reflection in the polish of the floor
          if (lv > 0.03) streak(g, iso.sx(l.x, l.y), iso.sy(l.x, l.y, 0) + 0.5 * iso.cam.zoom, 0.3 * iso.cam.zoom, 1.1 * iso.cam.zoom, m.lampCol, 0.3 * lv);
        },
        (g, ox, oy) => {
          g.lineWidth = 0.12;
          g.beginPath();
          g.moveTo(l.x, l.y);
          g.lineTo(l.x + ox * 2.6, l.y + oy * 2.6);
          g.stroke();
          g.beginPath();
          g.arc(l.x + ox * 2.8, l.y + oy * 2.8, 0.27, 0, TAU);
          g.fill();
        },
      );
    } else if (l.kind === 'sconce') {
      ins(l.x, l.y, () => {
        const onB = l.x < 1;
        iso.box(l.x - (onB ? 0.3 : 0.06), l.y - (onB ? 0.06 : 0.3), l.z - 0.32, l.x + (onB ? 0 : 0.06), l.y + (onB ? 0.06 : 0), l.z - 0.2, C.brass, 0, brassX);
        globe(iso, l.x, l.y, l.z, 0.2, lv);
      });
    }
  });

  // ---- rope and posts: the queue's lane
  const posts: [number, number][] = [
    [5.2, 4.65],
    [7.2, 4.65],
    [9.2, 4.65],
    [5.2, 6.35],
    [7.2, 6.35],
    [9.2, 6.35],
  ];
  posts.forEach(([x, y], i) => {
    ins(
      x,
      y,
      () => {
        const g = iso.g;
        const v = sv(x, y, 0.8);
        iso.cyl(x, y, 0, 0.06, 0.16, C.brass, v, brassX);
        iso.cyl(x, y, 0.06, 0.98, 0.035, C.brass, v, brassX, null);
        iso.ball(x, y, 1.02, 0.07, C.brass, v, brassX);
        if (i % 3 !== 2) {
          // velvet rope to the next post, sagging
          const [nx, ny] = posts[i + 1];
          g.strokeStyle = iso.col(rgb('#7E1F2B'), norm([0.5, 0.5, 0.7]), sv((x + nx) / 2, y, 0.8), lampAt((x + nx) / 2, y, 0.8));
          g.lineWidth = 0.065 * iso.cam.zoom;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(iso.sx(x, y), iso.sy(x, y, 0.93));
          g.quadraticCurveTo(iso.sx((x + nx) / 2, (y + ny) / 2), iso.sy((x + nx) / 2, (y + ny) / 2, 0.5), iso.sx(nx, ny), iso.sy(nx, ny, 0.93));
          g.stroke();
        }
      },
      (g, ox, oy) => {
        g.lineWidth = 0.1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ox, y + oy);
        g.stroke();
      },
    );
  });

  // ---- the round writing table, with its lamp
  ins(
    9.2,
    8.7,
    () => {
      const g = iso.g;
      const v = sv(9.2, 8.7, 1);
      const ex = lampAt(9.2, 8.7, 0.8);
      iso.cyl(9.2, 8.7, 0, 0.08, 0.42, C.woodDark, v, ex);
      iso.cyl(9.2, 8.7, 0.08, 0.98, 0.1, C.woodDark, v, ex, null);
      iso.cyl(9.2, 8.7, 0.98, 1.06, 0.82, C.wood, v, ex, mixc(C.wood, C.leather, 0.75));
      const lv = lampLevel[13];
      iso.ground(1.07, (g) => pool(g, 9.25, 8.75, 0.8, 0.8, [1, 0.86, 0.55], 0.32 * lv));
      iso.cyl(9.2, 8.7, 1.06, 1.42, 0.025, C.brass, 1, brassX, null);
      iso.cyl(9.2, 8.7, 1.4, 1.52, 0.2, mixc(rgb('#1E7A4C'), [0.45, 1, 0.66], 0.25 + 0.75 * lv), 1, scl([0.3, 1, 0.55], 0.9 * lv));
      if (lv > 0.03) glow(g, iso.sx(9.2, 8.7), iso.sy(9.2, 8.7, 1.45), 0.8 * iso.cam.zoom, [0.62, 1, 0.56], 0.36 * lv);
      // paper
      iso.face([[9.25, 9.0, 1.065], [9.55, 9.05, 1.065], [9.5, 9.3, 1.065], [9.2, 9.25, 1.065]], iso.col([0.96, 0.94, 0.88], UP, v, ex));
    },
    (g, ox, oy) => {
      g.beginPath();
      g.arc(9.2 + ox * 1.02, 8.7 + oy * 1.02, 0.82, 0, TAU);
      g.fill();
      g.lineWidth = 0.3;
      g.beginPath();
      g.moveTo(9.2, 8.7);
      g.lineTo(9.2 + ox, 8.7 + oy);
      g.stroke();
    },
  );

  // ---- a leather bench under the near wall, and palms in brass pots
  ins(
    12.4,
    10.2,
    () => {
      const v = sv(12.4, 10.2, 0.5);
      const ex = lampAt(12.4, 10.2, 0.5);
      iso.box(11.2, 9.9, 0, 13.6, 10.55, 0.16, C.woodDark, v, ex);
      iso.box(11.15, 9.85, 0.16, 13.65, 10.6, 0.48, C.leather, v, ex);
    },
    (g, ox, oy) => boxShadow(g, 11.15, 9.85, 13.65, 10.6, 0.48, ox, oy),
  );
  for (const [x, y, s] of [[14.2, 10.2, 1], [14.2, 0.85, 0.9], [4.2, 10.3, 0.85]] as const)
    ins(
      x,
      y,
      () => palm(iso, x, y, s, t, sunOn(m, x, y, 2), lampAt(x, y, 1.5)),
      (g, ox, oy) => {
        g.beginPath();
        g.arc(x + ox * 1.5 * s, y + oy * 1.5 * s, 0.85 * s, 0, TAU);
        g.fill();
        g.lineWidth = 0.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + ox * 0.9, y + oy * 0.9);
        g.stroke();
      },
    );
}

/** The trolley's road: from the counter's end, round the open vault door, into the strongroom. */
function trolley(t: number) {
  const pts: [number, number][] = [
    [5.6, 2.3],
    [8.6, 3.75],
    [11.3, 3.95],
    [11.75, 2.1],
  ];
  const u = clamp(0.08 + (t / 10) * 0.9) * 3;
  const i = Math.min(2, Math.floor(u));
  const f = u - i;
  // ease the corners a little
  const x = lerp(pts[i][0], pts[i + 1][0], f);
  const y = lerp(pts[i][1], pts[i + 1][1], f);
  const ang = (j: number) => Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]);
  // turn through the corners, not at them
  let face = ang(i);
  if (f > 0.75 && i < 2) face = lerp(ang(i), ang(i + 1), (f - 0.75) * 2);
  else if (f < 0.25 && i > 0) face = lerp(ang(i - 1), ang(i), 0.5 + f * 2);
  return { x, y, face };
}

/** A coin in the air: a bright edge-on disc that flashes as it turns. */
function coin(iso: Iso, x: number, y: number, z: number, a: number, t: number) {
  const g = iso.g;
  const sx = iso.sx(x, y);
  const sy = iso.sy(x, y, z);
  const r = 0.06 * iso.cam.zoom;
  const turn = Math.abs(Math.sin(t * 7));
  g.save();
  g.globalAlpha = a;
  g.fillStyle = iso.col(C.gold, UP, 1, [0.5, 0.4, 0.15]);
  g.beginPath();
  g.ellipse(sx, sy, r, r * (0.25 + 0.75 * turn), 0, 0, TAU);
  g.fill();
  g.restore();
  glow(g, sx, sy, r * 3.5, [1, 0.9, 0.6], 0.5 * a * turn);
}

/** A lamp's glass globe: milk glass when off, a small sun when on. */
function globe(iso: Iso, x: number, y: number, z: number, r: number, lv: number) {
  const g = iso.g;
  const m = iso.m;
  const sx = iso.sx(x, y);
  const sy = iso.sy(x, y, z);
  const R = r * iso.cam.zoom;
  iso.ball(x, y, z, r, [0.9, 0.88, 0.82], 1, scl(m.lampCol, 0.25));
  if (lv > 0.01) {
    const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R);
    gr.addColorStop(0, css([1, 0.98, 0.9], lv));
    gr.addColorStop(0.7, css(mixc(m.lampCol, [1, 1, 1], 0.45), lv));
    gr.addColorStop(1, css(m.lampCol, lv * 0.9));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(sx, sy, R, 0, TAU);
    g.fill();
    glow(g, sx, sy, R * 8, m.lampCol, 0.4 * lv);
    glow(g, sx, sy, R * 3, [1, 0.95, 0.8], 0.6 * lv);
  }
}

function palm(iso: Iso, x: number, y: number, s: number, t: number, vis: number, extra: RGB) {
  const g = iso.g;
  iso.cyl(x, y, 0, 0.55 * s, 0.3 * s, C.brass, vis, [0.3, 0.24, 0.1], rgb('#3A2A22'));
  const top = 0.55 * s;
  const sx = iso.sx(x, y);
  const sy = iso.sy(x, y, top);
  const Z = iso.cam.zoom;
  const rand = prng(Math.round(x * 13 + y * 7));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand() * 0.4;
    const sway = Math.sin(t * 0.6 + i) * 0.03;
    const reach = (0.75 + rand() * 0.45) * s;
    const rise = (1.3 + rand() * 0.7) * s;
    // a frond: up, out and over
    const ex = sx + Math.cos(a + sway) * reach * Z;
    const ey = sy - rise * iso.up * 0.62 + Math.sin(a) * reach * Z * 0.5;
    const cx = sx + Math.cos(a) * reach * Z * 0.35;
    const cy = sy - rise * iso.up;
    const lit = Math.cos(a) * iso.lx > 0 ? 1 : 0.55;
    g.strokeStyle = iso.col(mixc(C.leaf, C.leaf2, rand()), norm([Math.cos(a), Math.sin(a), 1]), vis * lit, extra);
    g.lineWidth = (0.13 + rand() * 0.06) * Z * s;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(sx, sy);
    g.quadraticCurveTo(cx, cy, ex, ey);
    g.stroke();
  }
}
