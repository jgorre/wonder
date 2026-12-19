/**
 * The chip among its towers of memory: the approved v1 motion test (docs/style-spike/v1, the
 * frame called 6.3 there), ported by copy. A thin plate of wiring seen from above and to one
 * side; the chip in the middle, dark; four towers that rise floor by floor beside it; then
 * data runs down the lanes from the towers and the chip lights.
 *
 * `diorama` paints the subject only, at a moment `t` of that test's own clock (T63), so 6.2
 * can play it and 6.3 and 6.4 can hold its last moment.
 */
import { circle, ease, prng, rgba, seg, H, W, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, put, sprite, streak, type Sprite } from '../../../../src/engine/house';
import { CHIP } from '../../look';

export type Pt = [number, number];
export function quad(c: Ctx, a: Pt, b: Pt, d: Pt, e: Pt, fill: string | CanvasGradient) {
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.lineTo(d[0], d[1]);
  c.lineTo(e[0], e[1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

export const T63 = {
  seconds: 11,
  cues: [0.2, 7.2],
  /** A floor takes this long to drop into place, and the next lands this much later. */
  fly: 0.32,
  each: 0.27,
  /** Data starts to leave the towers; the chip fills between these two moments. */
  flow: 4.7,
  fill: [5.5, 10],
  key: 11,
};

export const CX = 800;
export const CY = 418;
export const S = 88;
export const P = (x: number, y: number, z = 0): Pt => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S];
/** A box seen from the diorama angle: its top, its +y face (screen left) and its +x face (screen right). */
type Fill = string | CanvasGradient;
export const box = (g: Ctx, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: Fill, left: Fill, right: Fill) => {
  quad(g, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), left);
  quad(g, P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), right);
  quad(g, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), top);
};
const CZ = 0.26;
export const [hx, hy] = P(0, 0, CZ);

/** Four towers, none quite like the next: how many floors, which floors are busy, when it starts to rise. */
interface Tower {
  x: number;
  y: number;
  side: 'x' | 'y';
  floors: number;
  busy: number[];
  start: number;
}
const TOWERS: Tower[] = [
  { x: -0.78, y: -2.75, side: 'y', floors: 13, busy: [2, 9], start: 0.7 },
  { x: 0.78, y: -2.75, side: 'y', floors: 9, busy: [5], start: 1.3 },
  { x: -2.75, y: -0.78, side: 'x', floors: 11, busy: [1, 6], start: 1.0 },
  { x: -2.75, y: 0.78, side: 'x', floors: 8, busy: [3], start: 1.6 },
];
const HALF = 0.37; // half a tower's footprint
const PLINTH = HALF + 0.07;
const Z0 = 0.06; // the plinth's height
const FLOOR = 0.105;
const GAP = 0.05;
const floorZ = (f: number) => Z0 + f * (FLOOR + GAP);
const LANES = [-0.24, -0.08, 0.08, 0.24];
/** A point on a tower's lane, u = 0 at the tower and 1 at the chip's edge. */
const lane = (t: Tower, j: number, u: number): Pt => {
  const from = -2.75 + HALF;
  const along = from + (-1 - from) * u;
  return t.side === 'y' ? P(t.x + LANES[j], along) : P(along, t.y + LANES[j]);
};

/** The thin silicon plate with the bridge's wiring, fading into darkness: painted once. */
const plate = (k: number) =>
  sprite('v1-plate', k, [0, 0, W, H], (g) => {
    const R = 3.9;
    box(g, -R, -R, R, R, -0.07, 0, '#15154A', '#0A0A2A', '#0E0E36');
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = rgba(CHIP.line, 0.11);
    g.beginPath();
    for (let i = -R + 0.3; i < R; i += 0.3) {
      g.moveTo(...P(i, -R));
      g.lineTo(...P(i, R));
      g.moveTo(...P(-R, i));
      g.lineTo(...P(R, i));
    }
    g.stroke();
    g.strokeStyle = rgba(CHIP.line, 0.5);
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(...P(-R, R));
    g.lineTo(...P(R, R));
    g.lineTo(...P(R, -R));
    g.stroke();
    // the lanes that will carry data from each tower to the chip: dark until it flows
    g.strokeStyle = rgba(CHIP.pale, 0.16);
    g.lineWidth = 1.3;
    g.beginPath();
    for (const t of TOWERS)
      for (let j = 0; j < LANES.length; j++) {
        g.moveTo(...lane(t, j, 0));
        g.lineTo(...lane(t, j, 1));
      }
    g.stroke();
    g.restore();
    // the plate fades into darkness: no edge of the world, only where the light stops
    g.globalCompositeOperation = 'destination-in';
    g.translate(CX, CY + 10);
    g.scale(1, 0.58);
    const mask = g.createRadialGradient(0, 0, 0, 0, 0, 640);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.3, 'rgba(0,0,0,0.92)');
    mask.addColorStop(0.62, 'rgba(0,0,0,0.42)');
    mask.addColorStop(0.86, 'rgba(0,0,0,0.08)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(-900, -900, 1800, 1800);
  });

/** One whole memory tower: thin floors on a plinth, with light in every gap between them. Painted once. */
const towerSprite = (t: Tower, n: number, k: number) => {
  const [bx, by] = P(t.x, t.y);
  const topZ = floorZ(t.floors) - GAP;
  return sprite(`v1-tower-${n}`, k, [bx - 130, by - topZ * S - 70, 260, topZ * S + 140], (g) => {
    const rand = prng(630 + n);
    // the plinth: a little wider than the tower, its near edges catching the light
    box(g, t.x - PLINTH, t.y - PLINTH, t.x + PLINTH, t.y + PLINTH, 0, Z0, '#34328F', '#1A1958', '#141347');
    g.strokeStyle = rgba(CHIP.pale, 0.5);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(...P(t.x - PLINTH, t.y + PLINTH, Z0));
    g.lineTo(...P(t.x + PLINTH, t.y + PLINTH, Z0));
    g.lineTo(...P(t.x + PLINTH, t.y - PLINTH, Z0));
    g.stroke();
    // the lit core seen through the gaps: hottest low down, where the data leaves
    const i = 0.04;
    const core = g.createLinearGradient(0, by - topZ * S, 0, by + 30);
    core.addColorStop(0, '#5F58D6');
    core.addColorStop(0.55, '#8480F0');
    core.addColorStop(1, '#C4C8FF');
    box(g, t.x - HALF + i, t.y - HALF + i, t.x + HALF - i, t.y + HALF - i, Z0, topZ - 0.02, core, core, core);
    for (let f = 0; f < t.floors; f++) {
      const z = floorZ(f);
      const last = f === t.floors - 1;
      // no two floors take the light quite alike
      const v = 0.82 + rand() * 0.3;
      // the face turned to the chip takes its light, more of it lower down; the other stays in shadow
      const lit = g.createLinearGradient(0, by - (z + FLOOR) * S, 0, by - z * S + 40);
      lit.addColorStop(0, rgba('#5049BE', v));
      lit.addColorStop(1, rgba('#2F2C8C', v));
      const shade = f / (t.floors - 1) > 0.5 ? '#0E0D30' : '#12113A';
      const top = last ? '#3F3CA4' : '#9A9CF0';
      // (the lit face sits over a dark one, so `v` dims it and does not let the core through)
      box(g, t.x - HALF, t.y - HALF, t.x + HALF, t.y + HALF, z, z + FLOOR, top, '#15143F', '#15143F');
      box(g, t.x - HALF, t.y - HALF, t.x + HALF, t.y + HALF, z, z + FLOOR, top, t.side === 'y' ? lit : shade, t.side === 'x' ? lit : shade);
      // a hairline of light along each floor's upper edge
      g.strokeStyle = rgba(CHIP.pale, last ? 0.75 : 0.34);
      g.lineWidth = last ? 1.3 : 0.8;
      g.beginPath();
      g.moveTo(...P(t.x - HALF, t.y + HALF, z + FLOOR));
      g.lineTo(...P(t.x + HALF, t.y + HALF, z + FLOOR));
      g.lineTo(...P(t.x + HALF, t.y - HALF, z + FLOOR));
      g.stroke();
    }
    // the lid: a darker cap with a small inset mark
    const m = HALF * 0.5;
    g.strokeStyle = rgba(CHIP.pale, 0.3);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(...P(t.x - m, t.y - m, topZ));
    g.lineTo(...P(t.x + m, t.y - m, topZ));
    g.lineTo(...P(t.x + m, t.y + m, topZ));
    g.lineTo(...P(t.x - m, t.y + m, topZ));
    g.closePath();
    g.stroke();
    // busy floors: the gap above them burns brighter, along the face turned to the chip
    for (const f of t.busy) {
      const z = floorZ(f) + FLOOR + GAP / 2;
      const [ax, ay] = t.side === 'y' ? P(t.x - HALF, t.y + HALF, z) : P(t.x + HALF, t.y - HALF, z);
      const [ex, ey] = P(t.x + HALF, t.y + HALF, z);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba('#FFFFFF', 0.7);
      g.lineWidth = GAP * S * 0.9;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ex, ey);
      g.stroke();
      g.restore();
      streak(g, (ax + ex) / 2, (ay + ey) / 2, 52, 10, CHIP.pale, 0.4, Math.atan2(ey - ay, ex - ax));
    }
    // the glow of the gaps, over the tower
    const [mx, my] = P(t.x, t.y, topZ / 2);
    haze(g, mx, my, 120, 60 + topZ * S * 0.6, CHIP.violet, 0.06);
  });
};

const CHIP_BOX: Sprite['box'] = [CX - 210, CY - 140, 420, 290];
const C1 = 1;
const D = 0.8;
const dieGrid = (g: Ctx, a: number) => {
  g.strokeStyle = rgba('#1B1766', a);
  g.lineWidth = 1;
  g.beginPath();
  for (let n = 1; n < 8; n++) {
    const v = -D + (n * 2 * D) / 8;
    g.moveTo(...P(v, -D, CZ));
    g.lineTo(...P(v, D, CZ));
    g.moveTo(...P(-D, v, CZ));
    g.lineTo(...P(D, v, CZ));
  }
  g.stroke();
};
/** The chip: a low slab, its face dark. */
export const chipDark = (k: number) =>
  sprite('v1-chip', k, CHIP_BOX, (g) => {
    const [px, py] = P(0, 0);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, 'rgba(2,2,14,0.62)');
    shadow.addColorStop(0.7, 'rgba(2,2,14,0.4)');
    shadow.addColorStop(1, 'rgba(2,2,14,0)');
    g.save();
    g.translate(px, py + 10);
    g.scale(205, 118);
    g.fillStyle = shadow;
    circle(g, 0, 0, 1);
    g.fill();
    g.restore();
    box(g, -C1, -C1, C1, C1, 0, CZ, '#2D2B86', '#141446', '#1C1B5C');
    quad(g, P(-D, -D, CZ), P(D, -D, CZ), P(D, D, CZ), P(-D, D, CZ), '#252277');
    dieGrid(g, 0.55);
    g.strokeStyle = rgba(CHIP.pale, 0.4);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(...P(-C1, C1, CZ));
    g.lineTo(...P(C1, C1, CZ));
    g.lineTo(...P(C1, -C1, CZ));
    g.stroke();
  });
/** The same face, alight: laid over the dark one as it fills. */
const chipLit = (k: number) =>
  sprite('v1-chip-lit', k, CHIP_BOX, (g) => {
    const die = g.createRadialGradient(hx, hy, 0, hx, hy, 150);
    die.addColorStop(0, '#D6D2FF');
    die.addColorStop(0.3, '#8E84FF');
    die.addColorStop(1, '#4038B4');
    quad(g, P(-D, -D, CZ), P(D, -D, CZ), P(D, D, CZ), P(-D, D, CZ), die);
    dieGrid(g, 0.4);
    g.strokeStyle = rgba(CHIP.hot, 0.7);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(...P(-C1, C1, CZ));
    g.lineTo(...P(C1, C1, CZ));
    g.lineTo(...P(C1, -C1, CZ));
    g.stroke();
  });

/** The streams: three particles a lane, each with its own place in the queue. */
const STREAM = (() => {
  const rand = prng(63);
  return TOWERS.map(() => LANES.map(() => [0, 1, 2].map((n) => (n + 0.1 + rand() * 0.8) / 3)));
})();
const STREAM_EVERY = 1.3;


/** A circle on the ground is this ellipse on screen: the air's guide rings. */
export const GROUND_RINGS = [4.75, 6.4].map((rho) => ({ ring: [CX, CY, rho * S * 1.2247] as [number, number, number], squash: 0.5774 }));
/** How far the chip has filled with data at moment `t`. */
export const filled = (t: number) => seg(t, T63.fill[0], T63.fill[1], ease.sine);

/** The subject at moment `t` of the test's clock. `k` is the canvas's pixels per stage unit; `life` drifts the light. */
export function diorama(c: Ctx, k: number, t: number, life: number, under?: () => void) {
  const fill = filled(t);
  const arrive = seg(t, 0, 0.9, ease.out);
  c.save();
  c.globalAlpha = arrive;
  put(c, plate(k));
  c.restore();
  under?.();

  // The towers rise: a plinth, then floor after floor dropping into place, each lighting as it lands.
  const order = TOWERS.map((tw, n) => [tw, n] as const).sort(([a], [b]) => a.x + a.y - (b.x + b.y));
  for (const [tw, n] of order) {
    const base = seg(t, tw.start - 0.5, tw.start, ease.out);
    if (base <= 0) continue;
    const first = tw.start + T63.fly; // when floor 0 lands
    const landed = t < first ? 0 : Math.min(tw.floors, Math.floor((t - first) / T63.each) + 1);
    const sp = towerSprite(tw, n, k);
    const [bx, by] = P(tw.x, tw.y);
    // its shadow on the plate grows with it
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, rgba('#02020E', 0.5 * base * (0.4 + (0.6 * landed) / tw.floors)));
    shadow.addColorStop(1, rgba('#02020E', 0));
    c.save();
    c.translate(bx, by + 4);
    c.scale(96, 52);
    c.fillStyle = shadow;
    circle(c, 0, 0, 1);
    c.fill();
    c.restore();

    c.save();
    c.globalAlpha = base;
    if (landed === tw.floors) put(c, sp);
    else {
      // what has landed so far: the finished tower, cut off along the top edge of its highest floor
      const h = landed ? HALF : PLINTH;
      const zt = landed ? floorZ(landed) - GAP : Z0;
      const a = P(tw.x - h, tw.y + h, zt);
      const b = P(tw.x + h, tw.y + h, zt);
      const d = P(tw.x + h, tw.y - h, zt);
      const [sx, sy, sw, sh] = sp.box;
      c.save();
      c.beginPath();
      c.moveTo(sx, a[1]);
      c.lineTo(...a);
      c.lineTo(...b);
      c.lineTo(...d);
      c.lineTo(sx + sw, d[1]);
      c.lineTo(sx + sw, sy + sh);
      c.lineTo(sx, sy + sh);
      c.closePath();
      c.clip();
      put(c, sp);
      c.restore();
      quad(c, P(tw.x - h, tw.y - h, zt), P(tw.x + h, tw.y - h, zt), b, a, landed ? '#3F3CA4' : '#34328F');
      c.strokeStyle = rgba(CHIP.pale, 0.6);
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.lineTo(...d);
      c.stroke();
      // the floor on its way down: it falls, and is solid by the time it arrives
      const u = (t - (first + landed * T63.each - T63.fly)) / T63.fly;
      if (u > 0) {
        const z = floorZ(landed) + (1 - ease.quadIn(u)) * 0.46;
        c.globalAlpha = base * seg(u, 0, 0.4);
        const lit = '#4A44B4';
        box(c, tw.x - HALF, tw.y - HALF, tw.x + HALF, tw.y + HALF, z, z + FLOOR, '#3F3CA4', tw.side === 'y' ? lit : '#12113A', tw.side === 'x' ? lit : '#12113A');
      }
    }
    c.restore();
    // a floor that has just landed lights the gap under it, and the light settles
    for (let f = Math.max(0, landed - 3); f < landed; f++) {
      const flash = 1 - seg(t - (first + f * T63.each), 0, 0.5, ease.out);
      if (flash <= 0) continue;
      const z = floorZ(f) - GAP / 2;
      const a = P(tw.x - HALF, tw.y + HALF, z);
      const b = P(tw.x + HALF, tw.y + HALF, z);
      const d = P(tw.x + HALF, tw.y - HALF, z);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba('#FFFFFF', 0.6 * flash);
      c.lineWidth = GAP * S;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.lineTo(...d);
      c.stroke();
      c.restore();
      glow(c, b[0], b[1], 60, CHIP.pale, 0.32 * flash);
    }
  }

  // The chip: dark at first, with only a pilot light in its core.
  c.save();
  c.globalAlpha = arrive;
  put(c, chipDark(k));
  c.globalAlpha = arrive * (0.1 + 0.9 * fill);
  put(c, chipLit(k));
  c.restore();
  const core = arrive * (0.07 + 0.93 * fill) * (1 + 0.025 * Math.sin(life * 2.1));
  haze(c, hx, hy, 480, 270, CHIP.violet, 0.14 * core);
  haze(c, hx, hy, 230, 132, CHIP.blue, 0.26 * core);
  streak(c, hx, hy, 110, 62, CHIP.hot, 0.5 * core);
  streak(c, hx, hy, 46, 26, '#FFFFFF', 0.9 * core);
  streak(c, hx, hy, 180 + 340 * fill, 6, CHIP.pale, 0.36 * core);

  // Data: the lanes light from the towers to the chip, then particles stream down them.
  const open = seg(t, T63.flow, T63.flow + 0.7, ease.io);
  if (open > 0) {
    c.save();
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(CHIP.pale, 0.3);
    c.lineWidth = 1.3;
    c.beginPath();
    for (const tw of TOWERS)
      for (let j = 0; j < LANES.length; j++) {
        c.moveTo(...lane(tw, j, 0));
        c.lineTo(...lane(tw, j, open));
      }
    c.stroke();
    TOWERS.forEach((tw, n) =>
      LANES.forEach((_, j) => {
        for (const wait of STREAM[n][j]) {
          const raw = (t - T63.flow - 0.35) / STREAM_EVERY - wait;
          if (raw < 0) continue;
          const u0 = raw % 1;
          // pulled in: slow off the tower, fast into the chip
          const u = u0 ** 1.5;
          const a = seg(u0, 0, 0.14) * (1 - seg(u0, 0.9, 1));
          const [x, y] = lane(tw, j, u * 0.985);
          const [tx, ty] = lane(tw, j, Math.max(0, u - 0.1 - 0.22 * u));
          const tail = c.createLinearGradient(tx, ty, x, y);
          tail.addColorStop(0, rgba(CHIP.pale, 0));
          tail.addColorStop(1, rgba(CHIP.hot, 0.9 * a));
          c.strokeStyle = tail;
          c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(tx, ty);
          c.lineTo(x, y);
          c.stroke();
          glow(c, x, y, 20, CHIP.pale, 0.9 * a);
          c.fillStyle = rgba('#FFFFFF', a);
          circle(c, x, y, 2.4);
          c.fill();
        }
      }),
    );
    c.restore();
  }
}
