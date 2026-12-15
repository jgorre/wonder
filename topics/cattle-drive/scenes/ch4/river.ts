/**
 * The river: deep, brown and fast, lying across the herd's way. Chapter 4's first four shots
 * all happen at this one crossing, seen from above like the rest of the drive.
 *
 * The ground is the herd's own plane (x, z). The herd comes out of the west (from -x) and the
 * river runs across its way, flowing down the picture (towards -z): its west bank is near
 * x = 0, its east bank near x = WIDTH. The place the trail meets the water is (0, 0).
 *
 * In this film's look the low sun draws every animal twice, as a lit hide and as a long shadow.
 * The water takes the shadow away: an animal that swims is a head, a pair of horns and the dim
 * shape of its back under the brown, and nothing else. That is what makes the river dangerous
 * to look at.
 */
import { TAU, clamp, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { see, type Lens, type Seen } from '../../herd/camera';

/** How wide the river is, bank to bank, in the herd's units (a steer is about 100 long). */
export const WIDTH = 1700;
/** How fast the water goes by, units a second: several times the herd's walk. */
export const FLOW = 250;

/** The banks: where each is (x) at a place along the river (z). They wander a little, as banks do. */
export const west = (z: number) => 90 * Math.sin(z / 1500 + 0.5) - 90 * Math.sin(0.5) + 40 * Math.sin(z / 640 + 2) - 40 * Math.sin(2);
export const east = (z: number) => WIDTH + 70 * Math.sin(z / 1700 + 2.1) + 36 * Math.sin(z / 700);
/** How deep in the water a place is, 0..1: 0 on the bank and at the water's edge, 1 where an animal must swim. */
export function depth(x: number, z: number): number {
  const d = Math.min(x - west(z), east(z) - x);
  const u = clamp((d - 25) / 150);
  return u * u * (3 - 2 * u);
}

// ------------------------------------------------------------------ what the water is made of

interface Tile {
  cv: HTMLCanvasElement;
  /** World units the tile covers, and the pixels it is painted at for each. */
  size: number;
  q: number;
  pattern: CanvasPattern | null;
}
let tiles: { streaks: Tile; foam: Tile; glints: Tile } | null = null;

/** Draw something at (x, y) on a tile of `size`, and again wherever it crosses the tile's edge. */
const wrapped = (size: number, x: number, y: number, rx: number, ry: number, draw: (x: number, y: number) => void) => {
  for (const ox of [0, x < rx ? size : x > size - rx ? -size : null]) for (const oy of [0, y < ry ? size : y > size - ry ? -size : null]) if (ox !== null && oy !== null) draw(x + ox, y + oy);
};

function make(): NonNullable<typeof tiles> {
  // the body of the water: long soft streaks drawn out by the current, lighter and darker brown
  const streaks: Tile = { cv: null!, size: 1280, q: 0.4, pattern: null };
  {
    const [cv, g] = offscreen(streaks.size * streaks.q, streaks.size * streaks.q);
    g.scale(streaks.q, streaks.q);
    const rand = prng(61);
    for (let i = 0; i < 230; i++) {
      const x = rand() * streaks.size;
      const y = rand() * streaks.size;
      const ry = 120 + rand() * 300;
      const rx = 16 + rand() * 54;
      const pale = rand() < 0.5;
      const a = 0.07 + rand() * 0.13;
      const lean = (rand() - 0.5) * 0.16;
      wrapped(streaks.size, x, y, rx + 60, ry, (px, py) => {
        g.save();
        g.translate(px, py);
        g.rotate(lean);
        g.scale(rx / 100, ry / 100);
        const rg = g.createRadialGradient(0, 0, 0, 0, 0, 100);
        const rgb = pale ? '236,178,112' : '58,24,22';
        rg.addColorStop(0, `rgba(${rgb},${a})`);
        rg.addColorStop(0.6, `rgba(${rgb},${a * 0.4})`);
        rg.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = rg;
        g.fillRect(-100, -100, 200, 200);
        g.restore();
      });
    }
    streaks.cv = cv;
  }
  // what rides on it: lines of foam pulled long, and flecks
  const foam: Tile = { cv: null!, size: 896, q: 0.75, pattern: null };
  {
    const [cv, g] = offscreen(foam.size * foam.q, foam.size * foam.q);
    g.scale(foam.q, foam.q);
    const rand = prng(67);
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = rand() * foam.size;
      const y = rand() * foam.size;
      const l = 60 + rand() ** 2 * 260;
      const w = 1.6 + rand() * 3.4;
      const a = 0.05 + rand() * 0.13;
      const bend = (rand() - 0.5) * 26;
      wrapped(foam.size, x, y, 40, l, (px, py) => {
        g.strokeStyle = `rgba(255,232,196,${a})`;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(px, py - l / 2);
        g.quadraticCurveTo(px + bend, py, px + bend * 0.3, py + l / 2);
        g.stroke();
      });
    }
    for (let i = 0; i < 90; i++) {
      const x = rand() * foam.size;
      const y = rand() * foam.size;
      const r = 1.4 + rand() * 3;
      const a = 0.1 + rand() * 0.22;
      wrapped(foam.size, x, y, 8, 12, (px, py) => {
        g.fillStyle = `rgba(255,236,204,${a})`;
        g.beginPath();
        g.ellipse(px, py, r, r * (1.4 + rand()), 0, 0, TAU);
        g.fill();
      });
    }
    foam.cv = cv;
  }
  // the sun on it: short bright dashes lying across the current, where a ripple's face turns to the light
  const glints: Tile = { cv: null!, size: 720, q: 0.75, pattern: null };
  {
    const [cv, g] = offscreen(glints.size * glints.q, glints.size * glints.q);
    g.scale(glints.q, glints.q);
    const rand = prng(71);
    g.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = rand() * glints.size;
      const y = rand() * glints.size;
      const l = 6 + rand() ** 2 * 30;
      const a = 0.14 + rand() ** 2 * 0.55;
      const w = 1.1 + rand() * 1.5;
      const tilt = (rand() - 0.5) * 0.5;
      wrapped(glints.size, x, y, 40, 12, (px, py) => {
        g.strokeStyle = `rgba(255,226,160,${a})`;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(px - (l / 2) * Math.cos(tilt), py - (l / 2) * Math.sin(tilt));
        g.lineTo(px + (l / 2) * Math.cos(tilt), py + (l / 2) * Math.sin(tilt));
        g.stroke();
      });
    }
    glints.cv = cv;
  }
  return { streaks, foam, glints };
}

/** Lay a tile over whatever is clipped, where the camera has the land: carried `gone` further down the river. */
function lay(c: Ctx, L: Lens, t: Tile, gone: number, a: number) {
  t.pattern ??= c.createPattern(t.cv, 'repeat');
  const m = L.S / t.q;
  t.pattern!.setTransform(new DOMMatrix([m, 0, 0, m, L.px - L.S * L.tx, L.py + L.S * L.tz + L.S * (gone % t.size)]));
  c.globalAlpha = a;
  c.fillStyle = t.pattern!;
  c.fillRect(0, 0, 1600, 900);
}

let wakePic: HTMLCanvasElement | null = null;
/** What a swimming animal leaves in the water: a pale V opening away behind it. Drawn about its point, opening towards -x. */
function wake(): HTMLCanvasElement {
  if (wakePic) return wakePic;
  const [cv, g] = offscreen(192, 96);
  g.translate(176, 48);
  g.lineCap = 'round';
  for (const [spread, a, w] of [
    [0.34, 0.5, 2.6],
    [0.2, 0.3, 4.5],
    [0.07, 0.2, 7],
  ])
    for (const s of [-1, 1]) {
      const grad = g.createLinearGradient(0, 0, -168, 0);
      grad.addColorStop(0, `rgba(255,240,214,${a})`);
      grad.addColorStop(0.5, `rgba(255,232,196,${a * 0.5})`);
      grad.addColorStop(1, 'rgba(255,232,196,0)');
      g.strokeStyle = grad;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(-2, s * 3);
      g.quadraticCurveTo(-60, s * (3 + 60 * spread * 0.7), -168, s * (3 + 168 * spread * 0.62));
      g.stroke();
    }
  wakePic = cv;
  return cv;
}

// ------------------------------------------------------------------ one frame of it

/** Something in the water that leaves a wake: where, which way it is going over the ground, how fast, and how much of it is in the water (0..1). */
export interface Swimmer {
  x: number;
  z: number;
  a: number;
  speed: number;
  swim: number;
}
/** A ring spreading on the water where something went under: where, and how long ago (seconds). */
export interface Ring {
  x: number;
  z: number;
  age: number;
}

export interface RiverFrame {
  /** The river's own clock, seconds. */
  time: number;
  swimmers?: Swimmer[];
  rings?: Ring[];
  /** How much sun is on the water, 0..1. */
  sun?: number;
  /** Trees going down on the flood (not where anything is swimming). */
  drift?: boolean;
}

const P: Seen = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };
const bankW: [number, number][] = [];
const bankE: [number, number][] = [];

/** Trees the flood has taken, going down on the current: how far across (0..1), how long, where each starts. */
const DRIFT: { u: number; len: number; z0: number; turn: number; spin: number }[] = [
  { u: 0.3, len: 150, z0: 500, turn: 0.4, spin: 0.05 },
  { u: 0.62, len: 210, z0: 2900, turn: -0.7, spin: -0.035 },
  { u: 0.45, len: 110, z0: 4700, turn: 1.3, spin: 0.06 },
  { u: 0.78, len: 170, z0: 6600, turn: 0.1, spin: 0.03 },
  { u: 0.17, len: 130, z0: 8100, turn: -0.3, spin: -0.05 },
];
/** How far apart the same tree comes round again. */
const DRIFT_SPAN = 9600;

/** Paint the river on the land, from straight above. Call it once the ground is painted and before the herd's shadows are. */
export function paintRiver(c: Ctx, L: Lens, o: RiverFrame) {
  tiles ??= make();
  const { S } = L;
  const top = L.tz + L.py / S + 200;
  const bottom = L.tz - (900 - L.py) / S - 200;
  // is any of it in the picture?
  const left = L.tx - L.px / S;
  const right = L.tx + (1600 - L.px) / S;
  if (right < -400 || left > WIDTH + 400) return;
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const z = lerp(top, bottom, i / n);
    const w = see(L, west(z), 0, z, P);
    (bankW[i] ??= [0, 0])[0] = w.x;
    bankW[i][1] = w.y;
    const e = see(L, east(z), 0, z, P);
    (bankE[i] ??= [0, 0])[0] = e.x;
    bankE[i][1] = e.y;
  }
  const line = (pts: [number, number][], back = false) => {
    for (let i = 0; i <= n; i++) {
      const p = pts[back ? n - i : i];
      if (i === 0 && !back) c.moveTo(p[0], p[1]);
      else c.lineTo(p[0], p[1]);
    }
  };
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // the banks: wet, dark earth where the water has been over it (the water covers the half that is in the river)
  for (const [w, a] of [
    [150, 0.16],
    [84, 0.26],
    [34, 0.3],
  ]) {
    c.strokeStyle = `rgba(86,40,34,${a})`;
    c.lineWidth = w * S;
    c.beginPath();
    line(bankW);
    c.stroke();
    c.beginPath();
    line(bankE);
    c.stroke();
  }
  // the water itself: brown, paler towards the sun
  c.beginPath();
  line(bankW);
  line(bankE, true);
  c.closePath();
  c.clip();
  const body = c.createLinearGradient(0, 0, 0, 900);
  body.addColorStop(0, '#b97f48');
  body.addColorStop(0.42, '#96603a');
  body.addColorStop(1, '#623626');
  c.fillStyle = body;
  c.fillRect(0, 0, 1600, 900);
  // deep in the middle: the channel is darker than the shallows
  const mid = (bankW[n >> 1][0] + bankE[n >> 1][0]) / 2;
  const half = (bankE[n >> 1][0] - bankW[n >> 1][0]) / 2;
  const deep = c.createLinearGradient(mid - half, 0, mid + half, 0);
  deep.addColorStop(0, 'rgba(70,28,30,0)');
  deep.addColorStop(0.3, 'rgba(70,28,30,0.3)');
  deep.addColorStop(0.7, 'rgba(70,28,30,0.3)');
  deep.addColorStop(1, 'rgba(70,28,30,0)');
  c.fillStyle = deep;
  c.fillRect(0, 0, 1600, 900);
  // the current: three things going by at their own speeds
  const sun = o.sun ?? 1;
  lay(c, L, tiles.streaks, FLOW * 0.8 * o.time, 1);
  lay(c, L, tiles.foam, FLOW * o.time, 0.62);
  c.globalCompositeOperation = 'lighter';
  lay(c, L, tiles.glints, FLOW * 0.92 * o.time, 0.5 * sun);
  lay(c, L, tiles.glints, FLOW * 1.12 * o.time + 300, 0.3 * sun);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  // the shallows along each bank, paler; and the line of foam where the water meets the land
  for (const pts of [bankW, bankE]) {
    c.strokeStyle = 'rgba(236,184,116,0.16)';
    c.lineWidth = 170 * S;
    c.beginPath();
    line(pts);
    c.stroke();
    c.strokeStyle = 'rgba(244,200,136,0.16)';
    c.lineWidth = 70 * S;
    c.stroke();
    c.strokeStyle = 'rgba(255,238,206,0.3)';
    c.lineWidth = Math.max(1, 7 * S);
    c.stroke();
  }
  // trees going down on the flood
  for (const d of o.drift ? DRIFT : []) {
    const z = top - ((((top - d.z0 + FLOW * o.time) % DRIFT_SPAN) + DRIFT_SPAN) % DRIFT_SPAN) + 400;
    if (z < bottom - 300) continue;
    const s = see(L, lerp(west(z), east(z), d.u), 0, z, P);
    c.save();
    c.translate(s.x, s.y);
    c.rotate(d.turn + d.spin * o.time);
    c.scale(S, S);
    c.strokeStyle = '#2c121c';
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(-d.len / 2, 0);
    c.lineTo(d.len / 2, 0);
    c.stroke();
    c.lineWidth = 7;
    c.beginPath();
    for (const [at, reach, lean] of [
      [0.2, 44, 0.9],
      [0.42, 60, -1.0],
      [0.34, 36, 1.2],
      [-0.5, 30, 2.2],
      [-0.5, 26, -2.4],
    ]) {
      c.moveTo(at * d.len, 0);
      c.lineTo(at * d.len + Math.cos(lean) * reach, Math.sin(lean) * reach);
    }
    c.stroke();
    // (the water piles a little against it)
    c.strokeStyle = 'rgba(255,236,204,0.4)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-d.len / 2, -11);
    c.lineTo(d.len / 2, -11);
    c.stroke();
    c.restore();
  }
  // rings where something went under
  for (const r of o.rings ?? []) {
    if (r.age <= 0 || r.age > 3.2) continue;
    const u = r.age / 3.2;
    const s = see(L, r.x, 0, r.z - FLOW * 0.5 * r.age, P);
    c.strokeStyle = `rgba(255,236,204,${0.5 * (1 - u) ** 1.5})`;
    for (const k of [1, 0.55]) {
      c.lineWidth = Math.max(1, 5 * S);
      c.beginPath();
      c.ellipse(s.x, s.y, (30 + 190 * u * k) * S, (30 + 190 * u * k) * S * 1.15, 0, 0, TAU);
      c.stroke();
    }
  }
  // each swimmer's wake: it trails the way the water is going past the animal, so a hard current drags it downstream
  const pic = wake();
  for (const w of o.swimmers ?? []) {
    if (w.swim <= 0.02) continue;
    const vx = Math.cos(w.a) * w.speed;
    const vz = Math.sin(w.a) * w.speed + FLOW * 0.2;
    const through = Math.hypot(vx, vz);
    const s = see(L, w.x + Math.cos(w.a) * 26, 0, w.z + Math.sin(w.a) * 26, P);
    if (s.x < -200 || s.x > 1800 || s.y < -200 || s.y > 1100) continue;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(-Math.atan2(vz, vx));
    const size = S * (0.5 + through / 380);
    c.scale(size, size * 0.6);
    c.globalAlpha = Math.min(1, w.swim * (0.42 + 0.16 * Math.sin(o.time * 3.1 + w.x * 0.05)));
    c.drawImage(pic, -176, -48);
    c.restore();
  }
  c.restore();
}
