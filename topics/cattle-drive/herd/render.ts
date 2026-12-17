/**
 * The herd, painted: the land, the sun, every animal and rider and the shadow each one throws,
 * through the crane camera (./camera.ts). One painter for every view of the herd, from side-on
 * against the sun to straight overhead, so a shot is a camera and a moment.
 *
 * How a figure is built, so that it holds together at any elevation:
 *  - its side view stands on the ground as an upright card (the dark flank we see against the
 *    sun);
 *  - its back, seen from above, lies level on top of it (the sunlit hide);
 *  - its side view again, laid flat on the ground away from the sun, is its shadow.
 * From low down the upright card is all there is. As the camera rises it closes like a book
 * while the shadow opens out and the back comes into view: the silhouettes lie down and become
 * the shadows.
 */
import type { Frame } from '../../../src/engine/canvas';
import { TAU, clamp, lerp, offscreen, prng, type Ctx } from '../../../src/engine/draw';
import { AIR, atmosphere, bloom } from '../../../src/engine/atmosphere';
import { glow, haze } from '../../../src/engine/house';
import { CATTLE } from '../look';
import { outlined, shaded, steerSide, steerSideRim, type SidePose } from './anatomy';
import { groundRow, horizon, see, type Lens, type Seen } from './camera';
import { place, type Beast, type Herd, type Placed } from './herd';
import { COATS, FINE, HIDES, NEAR, drawBack, drawHat, drawHead, drawHorse, drawPuff, drawSide, drawSteerFar, drawStill, drawTail, drawWagonSide, drawWagonTop, isRehearsing, rehearse } from './sprites';

const DEG = Math.PI / 180;
const smooth = (x: number, a: number, b: number) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** The light. */
export interface Sun {
  /** The way to the sun along the ground, radians (π/2 is straight away from the low camera). */
  bearing: number;
  /** How long a shadow is for each unit of height. */
  stretch: number;
  /** Where the sun stands in the low view: stage units to the right of the target, and above the horizon. */
  across: number;
  above: number;
}

/** What a view shows of each layer, 0..1. They follow from the camera's elevation unless a shot says otherwise. */
export interface Weights {
  /** The sky, the dark land under it and the lit dust: the view against the sun. */
  low: number;
  /** The ground as it is from above: grass in low sun. */
  lit: number;
  /** The upright side of each animal. */
  side: number;
  /** Its back. */
  top: number;
  /** The edges the sun catches. */
  rim: number;
}
export function weights(L: Lens): Weights {
  const e = L.elev / DEG;
  return { low: 1 - smooth(e, 7, 30), lit: smooth(e, 9, 44), side: 1 - smooth(e, 54, 78), top: smooth(e, 15, 38), rim: 1 - smooth(e, 9, 26) };
}

/** A cloud of lit dust in the world. */
export interface Puff {
  x: number;
  z: number;
  h: number;
  r: number;
  a: number;
}

export interface View {
  sun: Sun;
  /** The herd's own clock, seconds: what the walk, the dust and the idle motion run on. */
  time: number;
  /** The camera's focal length (S / k) the sky was composed for: at any other, the sky is that much larger. */
  f0: number;
  weights?: Partial<Weights>;
  puffs?: Puff[];
  /** How strong the dust is, 0..1. */
  dust?: number;
  /** Where the frame's light is centred when seen from above (stage). The rest falls to dark. */
  focus?: [number, number];
  /** How dark the shadows are on lit ground. */
  shadow?: number;
  /**
   * The herd is seen from very high, a mile of it across the picture: smaller pictures are
   * used, an animal only a few pixels long is drawn as one picture, the land has a broader
   * grain, and a rider's light is a point that can be counted.
   */
  far?: boolean;
  /** Dust hanging over the herd, seen from above. */
  cloud?: Billow[];
  /**
   * The shadows alone, thrown another way and another length than the sun's own (the sun going
   * down through a day): the way to the light along the ground, and the length for each unit of
   * height. The land and the light on the backs stay as the sun has them.
   */
  cast?: { bearing: number; stretch: number };
  /** How far each steer's head is down in the grass, 0..1 (seen from above: in its shadow, and in how its head swings). */
  graze?: (b: Beast) => number;
  /** Grass on the land, seen from above (see `Meadow`). */
  meadow?: Meadow;
  /** Something that lies on the land under the herd and its shadows (a river): painted once the ground is, in stage units. */
  under?: (c: Ctx, L: Lens) => void;
  /** The land in another light than the low sun's (lightning): see `Light`. */
  light?: Light;
  /**
   * Things that stand on the land and are no animal (a town, a fence, a train). Each is painted
   * by the shot, in stage units through the lens it is given, at its own moment of the frame:
   *  - `beyond`: once the land is painted, before any shadow: what stands far behind the herd;
   *  - `casts`: into the shadows, with the herd's own (so two shadows that cross are no darker):
   *    whatever it paints, only its shape counts;
   *  - `over`: once the herd is painted, before the light falls off round the frame: roofs.
   */
  beyond?: (c: Ctx, L: Lens) => void;
  casts?: (c: Ctx, L: Lens) => void;
  over?: (c: Ctx, L: Lens) => void;
}

/** Another light on the land than the sun's gold: the ground's three colours from the lit side to the far one, the colour of a shadow, and the colour the light adds from its own side. */
export interface Light {
  wash: [string, string, string];
  shadow: string;
  /** As "r,g,b". */
  warm: string;
}

/**
 * Good grass, where a herd is put to graze: bunches of it standing in the low sun, each lit on
 * the sun's side and throwing its own small shadow, as everything in this film does. `worn` is
 * where a herd has been over it: a line on the ground (x, z) and how far to each side of it the
 * grass is eaten down and trodden, so the herd leaves its way behind it on the land.
 */
export interface Meadow {
  /** How much of it there is, 0..1. */
  a: number;
  worn?: { line: [number, number][]; half: number; a: number };
}

/** How much of a leader's light is on a steer, 0..1 and a little over: all of it on one marked as a leader, else whatever a shot has put on it. */
const ledBy = (b: Beast) => (b.kind !== 'steer' ? 0 : b.lead ? 1 : b.light);

/** One billow of a dust cloud seen from above: where, how large, how thick (0..1), which shape. */
export interface Billow {
  x: number;
  z: number;
  r: number;
  a: number;
  v: number;
}

// ------------------------------------------------------------------ the sky and the land

const SKY_W = 2400;
const SKY_H = 720;
/** One sky for each height of the sun the film asks for (there are two), at the size of the window it was last seen in. */
const skyPics = new Map<number, { cv: HTMLCanvasElement; q: number }>();
/** The sky at dusk with the sun on the horizon, painted once: the sun at the middle of its bottom edge. */
function sky(k: number, above: number): HTMLCanvasElement {
  const q = Math.max(0.5, Math.round(k * 0.6 * 20) / 20);
  const had = skyPics.get(above);
  if (had?.q === q) return had.cv;
  const [cv, g] = offscreen(SKY_W * q, SKY_H * q);
  g.scale(q, q);
  const HZ = SKY_H;
  const sx = SKY_W / 2;
  const sy = HZ - above;
  const grad = g.createLinearGradient(0, HZ - 532, 0, HZ);
  grad.addColorStop(0, '#140a24');
  grad.addColorStop(0.3, '#32133a');
  grad.addColorStop(0.58, '#7a2740');
  grad.addColorStop(0.8, '#cf5a31');
  grad.addColorStop(0.94, '#f6943c');
  grad.addColorStop(1, '#ffb65c');
  g.fillStyle = '#140a24';
  g.fillRect(0, 0, SKY_W, HZ);
  g.fillStyle = grad;
  g.fillRect(0, HZ - 532, SKY_W, 532);
  const top = g.createLinearGradient(0, 0, 0, HZ - 532);
  top.addColorStop(0, CATTLE.bg0);
  top.addColorStop(1, '#140a24');
  g.fillStyle = top;
  g.fillRect(0, 0, SKY_W, HZ - 531);
  const light = (x: number, y: number, r: number, rgb: string, a: number) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${rgb},${a})`);
    rg.addColorStop(0.5, `rgba(${rgb},${a * 0.32})`);
    rg.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  g.globalCompositeOperation = 'lighter';
  light(sx, sy, 900, '255,150,70', 0.5);
  light(sx, sy, 420, '255,200,110', 0.55);
  g.globalCompositeOperation = 'source-over';
  const disc = g.createRadialGradient(sx, sy, 0, sx, sy, 132);
  disc.addColorStop(0, '#fffbe6');
  disc.addColorStop(0.7, '#fff0c0');
  disc.addColorStop(0.96, '#ffdf96');
  disc.addColorStop(1, 'rgba(255,214,140,0)');
  g.fillStyle = disc;
  g.beginPath();
  g.arc(sx, sy, 132, 0, TAU);
  g.fill();
  // thin bars of cloud across it
  for (const [dy, x0, x1, a] of [
    [-94, -390, 300, 0.5],
    [-68, -210, 470, 0.34],
    [-128, -100, 220, 0.3],
    [-154, -610, -130, 0.16],
  ]) {
    const bar = g.createLinearGradient(sx + x0, 0, sx + x1, 0);
    bar.addColorStop(0, 'rgba(92,28,52,0)');
    bar.addColorStop(0.3, `rgba(110,34,50,${a})`);
    bar.addColorStop(0.7, `rgba(110,34,50,${a})`);
    bar.addColorStop(1, 'rgba(92,28,52,0)');
    g.fillStyle = bar;
    g.beginPath();
    g.ellipse(sx + (x0 + x1) / 2, HZ + dy, (x1 - x0) / 2, 3.2, 0, 0, TAU);
    g.fill();
  }
  g.globalCompositeOperation = 'lighter';
  light(sx, sy, 250, '255,236,190', 0.3);
  skyPics.set(above, { cv, q });
  return cv;
}

/** World units one tile of ground covers, and the pixels it is painted at for each of them. */
const TILE = 1536;
const TILE_Q = 0.75;
type Tile = { cv: HTMLCanvasElement; key: string; pattern: CanvasPattern | null };
/** (one tile for each light the land has been seen in: the day's, the moon's) */
const grassPics = new Map<string, Tile>();
/** Grass from above, a tile that repeats: short blades, each lit on one side and throwing a speck of shade away from the sun. */
function grass(bearing: number): Tile {
  const key = bearing.toFixed(3);
  const had = grassPics.get(key);
  if (had) return had;
  const n = Math.round(TILE * TILE_Q);
  const [cv, g] = offscreen(n, n);
  g.scale(TILE_Q, TILE_Q);
  const rand = prng(12);
  // (the tile's own v runs the other way from the world's z: see `ground`)
  const ax = -Math.cos(bearing);
  const ay = Math.sin(bearing);
  /** Draw something at (x, y) and again wherever it crosses the tile's edge. */
  const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
    for (const ox of [0, x < reach ? TILE : x > TILE - reach ? -TILE : null])
      for (const oy of [0, y < reach ? TILE : y > TILE - reach ? -TILE : null]) if (ox !== null && oy !== null) draw(x + ox, y + oy);
  };
  // broad mottle: the land is not one colour
  for (let i = 0; i < 26; i++) {
    const x = rand() * TILE;
    const y = rand() * TILE;
    const r = 150 + rand() * 330;
    const lightPatch = rand() < 0.5;
    const sq = 0.5 + rand() * 0.4;
    wrapped(x, y, r, (px, py) => {
      g.save();
      g.translate(px, py);
      g.scale(1, sq);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
      const rgb = lightPatch ? '255,206,120' : '110,40,30';
      const a = lightPatch ? 0.08 : 0.1;
      rg.addColorStop(0, `rgba(${rgb},${a})`);
      rg.addColorStop(0.5, `rgba(${rgb},${a * 0.32})`);
      rg.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = rg;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    });
  }
  g.lineCap = 'round';
  for (let i = 0; i < 3700; i++) {
    // tufts gather in drifts, as grass does
    const cx = rand() * TILE;
    const cy = rand() * TILE;
    const count = 1 + Math.floor(rand() * 4);
    for (let j = 0; j < count; j++) {
      const x = cx + (rand() - 0.5) * 28;
      const y = cy + (rand() - 0.5) * 20;
      const l = 4 + rand() * 10;
      const wob = (rand() - 0.5) * 0.4;
      const dx = (ax * Math.cos(wob) - ay * Math.sin(wob)) * l;
      const dy = (ax * Math.sin(wob) + ay * Math.cos(wob)) * l;
      const shade = `rgba(110,44,40,${0.06 + rand() * 0.11})`;
      const w = 1.6 + rand();
      const spark = `rgba(255,232,160,${0.07 + rand() * 0.13})`;
      wrapped(x, y, 16, (px, py) => {
        g.strokeStyle = shade;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + dx, py + dy);
        g.stroke();
        g.fillStyle = spark;
        g.fillRect(px - 2.4, py - 1.2, 3, 2.4);
      });
    }
  }
  const made: Tile = { cv, key, pattern: null };
  grassPics.set(key, made);
  return made;
}

/** The grass tile at half its size, and half again: for views too high to use it whole without it glittering. */
const mips = new Map<string, { cv: HTMLCanvasElement; q: number; pattern: CanvasPattern | null }[]>();
function grassAt(bearing: number, need: number) {
  const full = grass(bearing);
  let list = mips.get(full.key);
  if (!list) {
    list = [{ cv: full.cv, q: TILE_Q, pattern: null }];
    for (let i = 0; i < 3; i++) {
      const from = list[list.length - 1];
      const [cv, g] = offscreen(from.cv.width / 2, from.cv.height / 2);
      g.drawImage(from.cv, 0, 0, cv.width, cv.height);
      list.push({ cv, q: from.q / 2, pattern: null });
    }
    mips.set(full.key, list);
  }
  return list.find((_, i) => i === list!.length - 1 || list![i + 1].q < need * 0.9)!;
}

/** World units one tile of the far land covers, and the pixels it is painted at for each. */
const PLAIN = 16384;
const PLAIN_Q = 1 / 16;
const plainPics = new Map<string, Tile>();
/**
 * The plain from very high, a tile that repeats: no blade of grass can be seen from here, only
 * that the land is not one colour, and the scrub that dots it, each bush with its speck of shade.
 */
function plain(bearing: number): Tile {
  const key = bearing.toFixed(3);
  const had = plainPics.get(key);
  if (had) return had;
  const n = PLAIN * PLAIN_Q;
  const [cv, g] = offscreen(n, n);
  g.scale(PLAIN_Q, PLAIN_Q);
  const rand = prng(77);
  const ax = -Math.cos(bearing);
  const ay = Math.sin(bearing);
  const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
    for (const ox of [0, x < reach ? PLAIN : x > PLAIN - reach ? -PLAIN : null])
      for (const oy of [0, y < reach ? PLAIN : y > PLAIN - reach ? -PLAIN : null]) if (ox !== null && oy !== null) draw(x + ox, y + oy);
  };
  const blot = (count: number, r0: number, r1: number, a: number) => {
    for (let i = 0; i < count; i++) {
      const x = rand() * PLAIN;
      const y = rand() * PLAIN;
      const r = r0 + rand() * (r1 - r0);
      const pale = rand() < 0.5;
      const sq = 0.45 + rand() * 0.45;
      const turn = rand() * Math.PI;
      const rgb = pale ? '255,212,130' : '112,42,32';
      const al = a * (pale ? 0.85 : 1) * (0.6 + 0.4 * rand());
      wrapped(x, y, r, (px, py) => {
        g.save();
        g.translate(px, py);
        g.rotate(turn);
        g.scale(1, sq);
        const rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
        rg.addColorStop(0, `rgba(${rgb},${al})`);
        rg.addColorStop(0.5, `rgba(${rgb},${al * 0.34})`);
        rg.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = rg;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.restore();
      });
    }
  };
  blot(46, 1300, 3600, 0.11);
  blot(520, 160, 620, 0.075);
  // scrub: specks of it, each a dark bush with the sun on one side and a little shade on the other
  for (let i = 0; i < 1100; i++) {
    const x = rand() * PLAIN;
    const y = rand() * PLAIN;
    const r = 7 + rand() ** 2 * 15;
    const a = 0.1 + rand() * 0.16;
    wrapped(x, y, 80, (px, py) => {
      g.fillStyle = `rgba(88,34,44,${a * 0.7})`;
      g.beginPath();
      g.ellipse(px + ax * r * 1.3, py + ay * r * 1.3, r * 1.5, r * 0.8, Math.atan2(ay, ax), 0, TAU);
      g.fill();
      g.fillStyle = `rgba(104,58,34,${a})`;
      g.beginPath();
      g.arc(px, py, r, 0, TAU);
      g.fill();
      g.fillStyle = `rgba(255,226,160,${a * 0.6})`;
      g.beginPath();
      g.arc(px - ax * r * 0.4, py - ay * r * 0.4, r * 0.5, 0, TAU);
      g.fill();
    });
  }
  const made: Tile = { cv, key, pattern: null };
  plainPics.set(key, made);
  return made;
}

/** World units one tile of meadow covers (not the grain's: the two never repeat together), and the pixels it is painted at for each. */
const MEADOW = 2176;
const MEADOW_Q = 0.75;
const meadows = new Map<string, { cv: HTMLCanvasElement; q: number; pattern: CanvasPattern | null }[]>();
/**
 * A meadow from above, a tile that repeats, at its full size and at half and a quarter of it:
 * bunch grass in drifts, thick in some places and thin in others. Each bunch is a few blades
 * fanned out from one root, olive in its own shade, straw-gold where the sun is on it, with a
 * short plum shadow lying away from the sun.
 */
function meadowAt(bearing: number, need: number) {
  const key = bearing.toFixed(3);
  let list = meadows.get(key);
  if (!list) {
    const n = Math.round(MEADOW * MEADOW_Q);
    const [cv, g] = offscreen(n, n);
    g.scale(MEADOW_Q, MEADOW_Q);
    const rand = prng(29);
    // away from the sun, on the tile (its v runs the other way from the world's z)
    const ax = -Math.cos(bearing);
    const ay = Math.sin(bearing);
    const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
      for (const ox of [0, x < reach ? MEADOW : x > MEADOW - reach ? -MEADOW : null])
        for (const oy of [0, y < reach ? MEADOW : y > MEADOW - reach ? -MEADOW : null]) if (ox !== null && oy !== null) draw(x + ox, y + oy);
    };
    // the turf itself: where grass grows the ground is greener and a little darker than bare earth
    g.fillStyle = 'rgba(134,122,40,0.24)';
    g.fillRect(0, 0, MEADOW, MEADOW);
    // how thick the grass is at a place: a few broad swells, so it lies in drifts
    const swells: [number, number, number, number][] = [];
    for (let i = 0; i < 7; i++) swells.push([rand() * TAU, rand() * TAU, 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 3)]);
    const thick = (x: number, y: number) => {
      let v = 0;
      for (const [p, q, kx, ky] of swells) v += Math.sin((x / MEADOW) * TAU * kx + p) * Math.cos((y / MEADOW) * TAU * ky + q);
      return clamp(0.56 + v * 0.17);
    };
    for (let i = 0; i < 60; i++) {
      const x = rand() * MEADOW;
      const y = rand() * MEADOW;
      const r = 130 + rand() * 300;
      const lush = thick(x, y) > 0.5;
      wrapped(x, y, r, (px, py) => {
        const rg = g.createRadialGradient(px, py, 0, px, py, r);
        const rgb = lush ? '96,112,34' : '236,190,104';
        rg.addColorStop(0, `rgba(${rgb},${lush ? 0.2 : 0.16})`);
        rg.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = rg;
        g.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    g.lineCap = 'round';
    // the shadows first, all of them, so that no bunch's shadow lies over another bunch
    const bunches: { x: number; y: number; r: number; n: number; turn: number; tone: number }[] = [];
    for (let i = 0; i < 13000; i++) {
      const x = rand() * MEADOW;
      const y = rand() * MEADOW;
      const keep = rand();
      const r = 6 + rand() ** 1.6 * 10;
      const b = { x, y, r, n: 4 + Math.floor(rand() * 4), turn: rand() * TAU, tone: rand() };
      if (keep < thick(x, y) ** 1.5) bunches.push(b);
    }
    for (const b of bunches)
      wrapped(b.x, b.y, 40, (px, py) => {
        g.fillStyle = `rgba(74,30,52,${0.15 + 0.1 * b.tone})`;
        g.beginPath();
        g.ellipse(px + ax * b.r * 1.25, py + ay * b.r * 1.25, b.r * 1.5, b.r * 0.62, Math.atan2(ay, ax), 0, TAU);
        g.fill();
      });
    for (const b of bunches)
      wrapped(b.x, b.y, 40, (px, py) => {
        // the bunch in its own shade, then the blades the sun is on
        g.fillStyle = `rgba(${Math.round(104 + 26 * b.tone)},${Math.round(98 + 20 * b.tone)},40,0.5)`;
        g.beginPath();
        g.ellipse(px, py, b.r * 0.72, b.r * 0.6, b.turn, 0, TAU);
        g.fill();
        for (let j = 0; j < b.n; j++) {
          const a = b.turn + (j / b.n) * TAU + Math.sin(j * 12.9 + b.tone * 40) * 0.5;
          const l = b.r * (0.75 + 0.45 * Math.abs(Math.sin(j * 7.3 + b.tone * 90)));
          const dx = Math.cos(a);
          const dy = Math.sin(a);
          // how far this blade leans towards the sun, -1..1
          const sunward = -(dx * ax + dy * ay);
          const lit = 0.5 + 0.5 * sunward;
          g.strokeStyle = `rgba(${Math.round(lerp(128, 246, lit))},${Math.round(lerp(112, 212, lit))},${Math.round(lerp(44, 118, lit))},${0.4 + 0.34 * lit})`;
          g.lineWidth = 1.5 + 0.9 * lit;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + dx * l, py + dy * l);
          g.stroke();
        }
      });
    list = [{ cv, q: MEADOW_Q, pattern: null }];
    for (let i = 0; i < 2; i++) {
      const from = list[list.length - 1];
      const [half, hg] = offscreen(from.cv.width / 2, from.cv.height / 2);
      hg.drawImage(from.cv, 0, 0, half.width, half.height);
      list.push({ cv: half, q: from.q / 2, pattern: null });
    }
    meadows.set(key, list);
  }
  return list.find((_, i) => i === list!.length - 1 || list![i + 1].q < need * 0.9)!;
}

/** Lay the meadow on the land, from straight above, and wear it down where a herd has been over it. */
function meadow(c: Ctx, L: Lens, K: number, sun: Sun, m: Meadow) {
  if (m.a <= 0.003) return;
  const tile = meadowAt(sun.bearing, L.S * K);
  tile.pattern ??= c.createPattern(tile.cv, 'repeat');
  tile.pattern!.setTransform(new DOMMatrix([L.S / tile.q, 0, 0, L.S / tile.q, L.px - L.S * L.tx, L.py + L.S * L.tz]));
  c.globalAlpha = m.a;
  c.fillStyle = tile.pattern!;
  c.fillRect(0, 0, 1600, 900);
  const w = m.worn;
  if (w && w.a > 0.003 && w.line.length > 1) {
    // the bare ground comes back through it: widest and faintest first, so the way has soft edges
    const dirx = Math.cos(sun.bearing);
    const diry = -Math.sin(sun.bearing);
    const wash = c.createLinearGradient(800 + dirx * 760, 400 + diry * 520, 800 - dirx * 760, 400 - diry * 520);
    wash.addColorStop(0, WASH[0]);
    wash.addColorStop(0.45, WASH[1]);
    wash.addColorStop(1, WASH[2]);
    c.strokeStyle = wash;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < w.line.length; i++) {
      const s = see(L, w.line[i][0], 0, w.line[i][1], P1);
      if (i) c.lineTo(s.x, s.y);
      else c.moveTo(s.x, s.y);
    }
    for (const [wide, a] of [
      [1.36, 0.16],
      [1.12, 0.2],
      [0.86, 0.24],
      [0.56, 0.2],
    ]) {
      c.globalAlpha = m.a * w.a * a;
      c.lineWidth = 2 * w.half * wide * L.S;
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

/** The lit land's own colours: from the sun's side of the picture to the far one. */
const WASH: Light['wash'] = ['#e8b25c', '#d08f44', '#9c5a30'];

/** The ground from above, where the camera has it: laid in bands across the stage, each at its own distance. */
function ground(c: Ctx, L: Lens, K: number, top: number, sun: Sun, a: number, far = false, colours: Light['wash'] = WASH) {
  // grass in low sun: brightest towards the sun
  const dirx = Math.cos(sun.bearing);
  const diry = -Math.sin(sun.bearing);
  const wash = c.createLinearGradient(800 + dirx * 760, 400 + diry * 520, 800 - dirx * 760, 400 - diry * 520);
  wash.addColorStop(0, colours[0]);
  wash.addColorStop(0.45, colours[1]);
  wash.addColorStop(1, colours[2]);
  c.globalAlpha = 1;
  c.fillStyle = wash;
  c.fillRect(0, top, 1600, 900 - top);
  let tileQ = TILE_Q;
  let pattern: CanvasPattern;
  if (far) {
    // from high up: the broad land first (it is the whole picture's ground, so it is laid flat), then the grass as far as it can still be seen
    const land = plain(sun.bearing);
    land.pattern ??= c.createPattern(land.cv, 'repeat');
    land.pattern!.setTransform(new DOMMatrix([L.S / PLAIN_Q, 0, 0, L.S / PLAIN_Q, L.px - L.S * L.tx, L.py + L.S * L.tz]));
    c.fillStyle = land.pattern!;
    c.globalAlpha = a * (1 - smooth(L.S, 0.2, 0.4));
    c.fillRect(0, top, 1600, 900 - top);
    a *= smooth(L.S, 0.085, 0.2);
    if (a <= 0.003) {
      c.globalAlpha = 1;
      return;
    }
    const mip = grassAt(sun.bearing, L.S * K);
    mip.pattern ??= c.createPattern(mip.cv, 'repeat');
    pattern = mip.pattern!;
    tileQ = mip.q;
  } else {
    const tile = grass(sun.bearing);
    tile.pattern ??= c.createPattern(tile.cv, 'repeat');
    pattern = tile.pattern!;
  }
  c.fillStyle = pattern;
  c.globalAlpha = a;
  const snap = (y: number) => Math.round(y * K) / K;
  let y0 = snap(top);
  let guard = 0;
  while (y0 < 900 && guard++ < 400) {
    const r0 = groundRow(L, y0 + 0.01);
    if (!r0 || r0.s < 0.05) {
      y0 = snap(y0 + 2);
      continue;
    }
    // a band is as tall as the ground's scale stays the same across it, to about a hundredth
    const probe = groundRow(L, y0 + 6) ?? r0;
    const rel = Math.abs(probe.s - r0.s) / r0.s / 6;
    const y1 = Math.min(900, snap(y0 + clamp(0.012 / Math.max(rel, 1e-6), 2, 900)));
    const r1 = groundRow(L, y1) ?? r0;
    const mid = (r0.s + r1.s) / 2;
    // world (x, z) to stage, within this band: x across at the band's scale, z down it
    const m = (y1 - y0) / Math.max(1e-6, r0.z - r1.z);
    pattern.setTransform(new DOMMatrix([mid / tileQ, 0, 0, m / tileQ, L.px - mid * L.tx, y0 + r0.z * m]));
    c.fillRect(0, y0, 1600, y1 - y0);
    y0 = y1;
  }
  c.globalAlpha = 1;
}

/** The sky, the sun and the land under them. Returns where the sun is on the stage. */
function backdrop(c: Ctx, L: Lens, K: number, W: Weights, view: View): [number, number] {
  const hz = horizon(L);
  const sunX = L.px + view.sun.across;
  const m = hz === null ? 1 : L.S / L.k / view.f0;
  const top = hz === null ? 0 : clamp(hz, 0, 900);
  if (hz !== null && hz > 0) {
    const cv = sky(K, view.sun.above);
    c.fillStyle = CATTLE.bg0;
    c.fillRect(0, 0, 1600, Math.max(0, hz - SKY_H * m + 1));
    c.drawImage(cv, sunX - (SKY_W / 2) * m, hz - SKY_H * m, SKY_W * m, SKY_H * m);
  }
  if (W.lit > 0.003) ground(c, L, K, top, view.sun, 1, view.far, view.light?.wash);
  // (grass is only ever seen from straight above)
  if (view.meadow && L.ce < 0.02) meadow(c, L, K, view.sun, view.meadow);
  if (view.under) {
    c.setTransform(K, 0, 0, K, 0, 0);
    view.under(c, L);
    c.setTransform(K, 0, 0, K, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  if (W.lit < 0.997 && hz !== null) {
    // the land against the sun: lit dust at the horizon, falling to dark towards us
    c.globalAlpha = 1 - W.lit;
    const land = c.createLinearGradient(0, hz, 0, hz + 368);
    land.addColorStop(0, '#8a3328');
    land.addColorStop(0.1, '#5f2129');
    land.addColorStop(0.42, '#2c1020');
    land.addColorStop(1, '#0d0613');
    c.fillStyle = land;
    c.fillRect(0, top, 1600, 900 - top);
    c.globalAlpha = 1;
    const a = W.low;
    haze(c, sunX, hz + 6, 620, 62, '#FF8C3C', 0.62 * a); // the sun lying on the ground
    haze(c, sunX, hz + 40, 820, 246, '#E66034', 0.4 * a);
    haze(c, sunX - 380, hz + 60, 700, 210, '#C85038', 0.2 * a);
  }
  return [sunX, hz === null ? -9999 : hz - view.sun.above * m];
}

// ------------------------------------------------------------------ dust

/** Dust the herd lifts: each cloud is born at some animal's feet, hangs where it was made, swells and thins. */
export function dustOf(h: Herd, t: number, count: number, seed = 5): Puff[] {
  const out: Puff[] = [];
  const rand = prng(seed);
  const tmp: Placed = { b: h.beasts[0], x: 0, z: 0, a: 0, phase: 0 };
  for (let i = 0; i < count; i++) {
    const life = 5 + rand() * 6;
    const at = t + rand() * life;
    const turn = Math.floor(at / life);
    const age = at - turn * life;
    // which animal, this time round
    const pick = prng(i * 7919 + turn * 104729 + seed);
    const b = h.beasts[Math.floor(pick() * h.beasts.length)];
    place(h, b, t - age, tmp);
    const u = age / life;
    out.push({
      x: tmp.x - Math.cos(tmp.a) * 30 + (pick() - 0.5) * 60,
      z: tmp.z - Math.sin(tmp.a) * 30 + (pick() - 0.5) * 60 - age * 3,
      h: 12 + 34 * u + pick() * 14,
      r: (70 + pick() * 110) * (0.55 + 0.75 * u),
      a: Math.sin(Math.PI * u) ** 0.8 * (0.5 + 0.5 * pick()),
    });
  }
  return out;
}

let dot: HTMLCanvasElement | null = null;
/** Specks of dust that catch the light, hanging in the air in front of everything. */
function specks(c: Ctx, time: number, sx: number, sy: number, a: number) {
  if (a <= 0.003) return;
  if (!dot) {
    const [cv, g] = offscreen(32, 32);
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,220,160,1)');
    rg.addColorStop(0.25, 'rgba(255,214,150,0.55)');
    rg.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
    dot = cv;
  }
  const rand = prng(41);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 130; i++) {
    const x0 = rand() * 1700;
    const y0 = 240 + rand() ** 0.7 * 420;
    const speed = 3 + rand() * 9;
    const r = 1.6 + rand() * 3.4;
    const tw = rand();
    const wob = rand() * TAU;
    const x = ((x0 - time * speed) % 1700 + 1700) % 1700 - 50;
    const y = y0 + Math.sin(time * 0.3 + wob) * 7;
    const near = clamp(1 - Math.hypot(x - sx, (y - sy) * 1.6) / 760);
    // (it fades at the frame's edges, so none is seen arriving or leaving)
    const edge = clamp(x / 60) * clamp((1600 - x) / 60);
    c.globalAlpha = a * (0.1 + 0.6 * near) * (0.35 + 0.65 * tw) * edge;
    c.drawImage(dot, x - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

// ------------------------------------------------------------------ the herd

/** How large an animal must be (pixels for each of its own units) before its head and tail are drawn apart from its back: below the first it is one picture, above the second it is three. */
const WHOLE: [number, number] = [0.2, 0.28];

let scratch: HTMLCanvasElement | null = null;
const seen: Seen[] = [];
const order: { y: number; i: number; puff: boolean }[] = [];
const P1: Seen = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };

/** Paint one frame of the herd and its land. The camera, the animals and the light are all given; nothing is kept from the frame before. */
export function paintHerd(c: Ctx, f: Frame, L: Lens, placed: Placed[], view: View) {
  const K = f.k;
  const W = { ...weights(L), ...view.weights };
  const { sun, time } = view;
  const [sunX, sunY] = backdrop(c, L, K, W, view);
  if (view.beyond) {
    c.setTransform(K, 0, 0, K, 0, 0);
    view.beyond(c, L);
    c.setTransform(K, 0, 0, K, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  const toSunX = Math.cos(sun.bearing);
  const toSunZ = Math.sin(sun.bearing);
  const { S, k: kap, se, ce } = L;

  // every animal on the stage
  let count = 0;
  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    if (p.b.show <= 0.003) continue;
    const s = (seen[i] = see(L, p.x, 0, p.z, seen[i]));
    const reach = (p.b.kind === 'wagon' ? 340 : 260) * S * s.w * p.b.scale;
    const on = s.x > -reach && s.x < 1600 + reach && s.y > -reach && s.y < 900 + reach * 1.6;
    if (!on) continue;
    const o = (order[count] ??= { y: 0, i: 0, puff: false });
    o.y = s.y;
    o.i = i;
    o.puff = false;
    count++;
  }
  const puffs = view.puffs ?? [];
  const dustA = (view.dust ?? 1) * lerp(0.3, 1, W.low);
  if (dustA > 0.003)
    for (let i = 0; i < puffs.length; i++) {
      const q = puffs[i];
      const s = see(L, q.x, 0, q.z, P1);
      if (s.x < -400 || s.x > 2000 || s.y < -200 || s.y > 1100) continue;
      const o = (order[count] ??= { y: 0, i: 0, puff: false });
      o.y = s.y + 1;
      o.i = i;
      o.puff = true;
      count++;
    }
  order.length = count;
  order.sort((a, b) => a.y - b.y);

  /** Set the canvas so that a figure's own coordinates land on the stage: `u` along it, `v` its other axis, in the world. */
  const card = (g: Ctx, s: Seen, ua: number, ub: number, uc: number, va: number, vb: number, vc: number, flipV: boolean) => {
    const q = S * s.w * s.w * kap;
    const du = uc * ce - ub * se;
    const dv = vc * ce - vb * se;
    const ux = S * s.w * ua - q * du * s.dx;
    const uy = -S * s.w * (ub * ce + uc * se) + q * du * s.yc;
    let vx = S * s.w * va - q * dv * s.dx;
    let vy = -S * s.w * (vb * ce + vc * se) + q * dv * s.yc;
    if (flipV) {
      vx = -vx;
      vy = -vy;
    }
    g.setTransform(K * ux, K * uy, K * vx, K * vy, K * s.x, K * s.y);
    return Math.hypot(ux, uy);
  };

  const floor = view.far ? FINE : NEAR;
  // every shadow, as one layer: where two overlap, the ground is no darker
  const shadowA = lerp(0.5, view.shadow ?? 0.62, W.lit);
  {
    const cv = (scratch ??= document.createElement('canvas'));
    if (cv.width !== c.canvas.width || cv.height !== c.canvas.height) {
      cv.width = c.canvas.width;
      cv.height = c.canvas.height;
    }
    const g = cv.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, cv.width, cv.height);
    const fall = view.cast?.stretch ?? sun.stretch;
    const castX = view.cast ? Math.cos(view.cast.bearing) : toSunX;
    const castZ = view.cast ? Math.sin(view.cast.bearing) : toSunZ;
    for (let n = 0; n < count; n++) {
      const o = order[n];
      if (o.puff) continue;
      const p = placed[o.i];
      const sc = p.b.scale;
      const ca = Math.cos(p.a) * sc;
      const sa = Math.sin(p.a) * sc;
      // the side view, laid on the ground away from the sun: its height runs along the light
      const len = card(g, seen[o.i], ca, 0, sa, -castX * fall * sc, 0, -castZ * fall * sc, true);
      // (an animal swimming throws no shadow: the water takes it)
      const A = p.b.show * (1 - (p.swim ?? 0));
      if (A <= 0.003) continue;
      const need = Math.min(1.3, len * K);
      g.globalAlpha = A;
      if (p.b.kind === 'wagon') drawWagonSide(g, need, floor);
      else if (p.b.kind === 'steer') {
        // what it is doing is in its shadow: lying, standing, running, grazing, walking. One shadow gives way to another.
        const lie = p.lie ?? 0;
        const still = (1 - lie) * (p.still ?? 0);
        const run = (1 - lie - still) * (p.run ?? 0);
        const walk = 1 - lie - still - run;
        const gz = walk > 0.003 && view.graze ? view.graze(p.b) : 0;
        const each = (a: number, draw: () => void) => {
          if (a <= 0.003) return;
          g.globalAlpha = A * a;
          draw();
        };
        each(lie, () => drawStill(g, p.asleep ? 'asleep' : 'lying', 0, need, floor));
        each(still, () => drawStill(g, 'standing', p.b.variant, need, floor));
        each(run, () => drawSide(g, 'runner', 0, p.phase, need, false, floor));
        each(walk * (1 - gz), () => drawSide(g, 'steer', p.b.variant, p.phase, need, false, floor));
        each(walk * gz, () => drawSide(g, 'grazer', 0, p.phase, need, false, floor));
      } else {
        const still = p.still ?? 0;
        const run = (1 - still) * (p.run ?? 0);
        const rider = p.b.kind === 'rider';
        if (still > 0.003) {
          g.globalAlpha = A * still;
          drawStill(g, rider ? 'mounted' : 'empty', 0, need, floor);
        }
        if (run > 0.003 && rider) {
          g.globalAlpha = A * run;
          drawSide(g, 'racer', 0, p.phase, need, false, floor);
        }
        const walk = 1 - still - (rider ? run : 0);
        if (walk > 0.003) {
          g.globalAlpha = A * walk;
          drawSide(g, rider ? 'rider' : p.saddled ? 'saddled' : 'horse', 0, p.phase, need, false, floor);
        }
      }
    }
    g.globalAlpha = 1;
    if (view.casts) {
      g.setTransform(K, 0, 0, K, 0, 0);
      view.casts(g, L);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = view.light?.shadow ?? CATTLE.shadow;
    g.fillRect(0, 0, cv.width, cv.height);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = shadowA;
    c.drawImage(cv, 0, 0);
    c.restore();
  }

  // the leaders are lit: a pool of light on the ground under them
  if (W.top > 0.003)
    for (let n = 0; n < count; n++) {
      const o = order[n];
      if (o.puff) continue;
      const p = placed[o.i];
      const gold = p.b.kind === 'steer';
      const light = gold ? ledBy(p.b) : p.b.light * p.b.show;
      if (light <= 0.003) continue;
      const s = seen[o.i];
      // (from very high a pool of light would be a speck: it keeps a size that can be seen)
      const r = Math.max((gold ? 116 : 92) * S * s.w, view.far ? (gold ? 17 : 24) : 0);
      glow(c, s.x, s.y, r, gold ? '#FFCE78' : '#FFECC8', Math.min(1, (gold ? 0.42 : 0.3) * W.top * light));
    }

  // far to near
  const base = () => c.setTransform(K, 0, 0, K, 0, 0);
  /** (a rehearsal paints an animal both ways it can be drawn from above) */
  const both = isRehearsing() && !!view.far;
  for (let n = 0; n < count; n++) {
    const o = order[n];
    if (o.puff) {
      const q = puffs[o.i];
      const s = see(L, q.x, q.h, q.z, P1);
      const near = clamp(1 - Math.abs(s.x - sunX) / 800);
      const r = q.r * S * s.w;
      base();
      haze(c, s.x, s.y, r, r * lerp(0.42, 0.8, W.lit), '#FF8C46', q.a * dustA * lerp(0.05 + 0.2 * near, 0.09, W.lit));
      continue;
    }
    const p = placed[o.i];
    const b = p.b;
    const s = seen[o.i];
    const sc = b.scale;
    const ua = Math.cos(p.a);
    const uc = Math.sin(p.a);
    if (W.side > 0.003) {
      // against the sun, the dust between us and a far animal veils it: it is paler, and its edges catch less
      const far = W.low * (1 - clamp((S * s.w - 0.13) / 0.62)) ** 1.4;
      const sideA = W.side * (1 - 0.62 * far) * b.show;
      c.globalAlpha = sideA;
      const len = card(c, s, ua * sc, 0, uc * sc, 0, sc, 0, true);
      const lit = W.rim * clamp(1 - Math.abs(s.x - sunX) / 620) * (1 - 0.7 * far);
      if (b.kind === 'wagon') drawWagonSide(c, Math.min(1.3, len * K));
      else if (b.kind !== 'steer') drawSide(c, b.kind, 0, p.phase, Math.min(1.3, len * K));
      else if (b.near) {
        // near the camera: drawn fresh, with its own carriage and a tail of its own
        const pose = {
          phase: p.phase,
          horn: b.horn,
          head: clamp(b.head + 0.07 * Math.sin(time * 0.37 + b.r * 40)),
          tail: Math.sin(time * 1.3 + b.r * 30) ** 5,
        };
        c.fillStyle = CATTLE.silhouette;
        steerSide(c, pose);
        c.lineCap = 'round';
        c.lineWidth = 1.5 / Math.sqrt(len);
        c.strokeStyle = `rgba(255,228,174,${(0.34 + 0.56 * lit) * W.rim + 0.34 * (1 - W.rim)})`;
        steerSideRim(c, pose, { back: false });
        if (lit > 0.02) {
          c.lineWidth = 1.1 / Math.sqrt(len);
          c.strokeStyle = `rgba(255,190,110,${0.72 * lit})`;
          steerSideRim(c, pose, { horns: false });
        }
      } else {
        const need = Math.min(1.3, len * K);
        drawSide(c, 'steer', b.variant, p.phase, need);
        if (lit > 0.02) {
          c.globalAlpha = sideA * lit;
          drawSide(c, 'steer', b.variant, p.phase, need, true);
        }
      }
    }
    if (W.top > 0.003) {
      const topA = W.top * b.show;
      c.globalAlpha = topA;
      // the way to the sun, in the animal's own frame
      const turn = Math.atan2(toSunX * uc - toSunZ * ua, toSunX * ua + toSunZ * uc);
      const swing = Math.sin(TAU * p.phase);
      if (b.kind === 'steer') {
        const t = see(L, p.x, 58 * sc, p.z, P1);
        const len = card(c, t, ua * sc, 0, uc * sc, uc * sc, 0, -ua * sc, false);
        const need = len * K;
        // from very high it is one picture; nearer, its head and tail come to life (the one is laid over the other in between)
        const swim = p.swim ?? 0;
        // (in the water it is always drawn in its parts: its back goes under, its head and horns do not)
        const whole = view.far && swim <= 0.003 ? 1 - smooth(need, WHOLE[0], WHOLE[1]) : 0;
        // a leader's light: all of it, and the lit picture is the only one; some of it, and the lit one is laid over the plain
        const led = Math.min(1, ledBy(b));
        const lit = led >= 0.997;
        const part = led > 0.003 && !lit;
        if (whole > 0 || both) {
          drawSteerFar(c, b.hide, b.horn, turn, lit, need);
          if (part) {
            c.globalAlpha = topA * led;
            drawSteerFar(c, b.hide, b.horn, turn, true, need);
          }
        }
        if (whole < 1 || both) {
          const headA = topA * (1 - whole);
          // (swimming, the back is a shape under brown water, and the tail is not seen)
          const partA = headA * (1 - 0.74 * swim);
          const H = HIDES[b.hide % HIDES.length];
          const gz = view.graze ? view.graze(b) : 0;
          // (running, the back gathers and reaches with the stride)
          const reach = (p.run ?? 0) * 0.05 * Math.sin(TAU * p.phase);
          if (swim < 0.997) {
            c.globalAlpha = partA * (1 - swim);
            c.rotate(swing * 0.02);
            c.translate(-43, 0);
            c.rotate(Math.sin(TAU * p.phase + 2) * 0.3 + 0.25 * Math.sin(time * 1.1 + b.r * 30) ** 3);
            drawTail(c, H.base, need);
            card(c, t, ua * sc, 0, uc * sc, uc * sc, 0, -ua * sc, false);
          }
          c.globalAlpha = partA;
          c.rotate(swing * 0.02);
          if (reach) c.scale(1 + reach, 1);
          // (lying down, its barrel spreads on the ground: broader from above, and a little shorter)
          if (p.lie) c.scale(1 - 0.05 * p.lie, 1 + 0.16 * p.lie);
          drawBack(c, b.hide, turn, lit, need);
          if (part) {
            c.globalAlpha = partA * led;
            drawBack(c, b.hide, turn, true, need);
          }
          if (p.lie) c.scale(1 / (1 - 0.05 * p.lie), 1 / (1 + 0.16 * p.lie));
          c.globalAlpha = headA;
          c.translate(34, 0);
          // (grazing, the head is down and reaching: shorter from above, and it swings slowly from side to side as it crops)
          c.rotate((b.r - 0.5) * 0.3 - swing * 0.05 + 0.12 * Math.sin(time * 0.31 + b.r * 50) + gz * 0.42 * Math.sin(time * 0.74 + b.r * 70));
          // (asleep, the head is laid round on the flank)
          if (p.asleep && p.lie) c.rotate((b.r < 0.5 ? -1 : 1) * 1.15 * p.lie);
          if (gz > 0.003) c.scale(1 - 0.2 * gz, 1);
          drawHead(c, b.hide, b.horn, lit, need);
          if (part) {
            c.globalAlpha = headA * led;
            drawHead(c, b.hide, b.horn, true, need);
          }
        }
      } else if (b.kind === 'wagon') {
        const t = see(L, p.x, 96, p.z, P1);
        const len = card(c, t, ua, 0, uc, uc, 0, -ua, false);
        drawWagonTop(c, turn, len * K, floor);
        // the cook, on the seat
        const hat = see(L, p.x + ua * 61, 116, p.z + uc * 61, P1);
        card(c, hat, ua, 0, uc, uc, 0, -ua, false);
        drawHat(c, len * K, floor);
      } else {
        const t = see(L, p.x, 76 * sc, p.z, P1);
        const len = card(c, t, ua * sc, 0, uc * sc, uc * sc, 0, -ua * sc, false);
        const need = len * K;
        const swim = p.swim ?? 0;
        // (a swimming horse is a head and a neck, and the shape of the rest under the water)
        c.globalAlpha = topA * (1 - 0.6 * swim);
        if ((need > 0.16 || both) && swim < 0.5) {
          c.rotate(swing * 0.016);
          c.translate(-45, 0);
          c.rotate(Math.sin(TAU * p.phase + 2) * 0.26 + (b.kind === 'horse' ? 0.3 * Math.sin(time * 0.9 + b.r * 30) ** 3 : 0));
          drawTail(c, COATS[b.coat % COATS.length], need, 23, floor);
          card(c, t, ua * sc, 0, uc * sc, uc * sc, 0, -ua * sc, false);
        }
        c.rotate(swing * 0.016);
        drawHorse(c, b.coat, turn, need, floor);
        c.globalAlpha = topA;
        if (p.saddled) {
          // the saddle, from above, and nobody in it
          c.fillStyle = '#2b1620';
          c.beginPath();
          c.roundRect(-13, -9.5, 20, 19, 6);
          c.fill();
          c.fillStyle = 'rgba(214,150,96,0.55)';
          c.beginPath();
          c.ellipse(-4, 0, 6.5, 4.2, 0, 0, TAU);
          c.fill();
          c.fillStyle = '#2b1620';
          c.beginPath();
          c.arc(5.5, 0, 2.2, 0, TAU);
          c.fill();
        }
        if (b.kind === 'rider') {
          // the rider sits higher than the horse's back
          const hat = see(L, p.x, 118, p.z, P1);
          card(c, hat, ua, 0, uc, uc, 0, -ua, false);
          drawHat(c, need, floor);
        }
      }
    }
  }
  c.globalAlpha = 1;
  base();

  // the leaders' light spills on their horns
  if (W.top > 0.003)
    for (let n = 0; n < count; n++) {
      const p = placed[order[n].i];
      if (order[n].puff) continue;
      const led = ledBy(p.b);
      if (led <= 0.003) continue;
      const t = see(L, p.x + Math.cos(p.a) * 32, 58, p.z + Math.sin(p.a) * 32, P1);
      glow(c, t.x, t.y, 52 * S * t.w, '#FFE6AA', Math.min(1, 0.28 * W.top * led));
    }

  // the dust that hangs over the herd, from above: it hides what is under it
  if (view.cloud && W.top > 0.003) {
    for (const q of view.cloud) {
      const s = see(L, q.x, 30, q.z, P1);
      const r = q.r * S * s.w;
      if (s.x < -r || s.x > 1600 + r || s.y < -r || s.y > 900 + r) continue;
      c.globalAlpha = q.a * W.top;
      drawPuff(c, q.v, s.x, s.y, r, sun.bearing);
    }
    c.globalAlpha = 1;
  }
  // a rider's own light: it carries through the dust, and from very high it is a point that can be counted
  if (view.far && W.top > 0.003)
    for (let n = 0; n < count; n++) {
      const p = placed[order[n].i];
      if (order[n].puff || p.b.kind === 'steer') continue;
      const light = p.b.light * p.b.show * W.top;
      if (light <= 0.003) continue;
      const at = p.b.kind === 'wagon' ? 61 : 0;
      const t = see(L, p.x + Math.cos(p.a) * at, 118, p.z + Math.sin(p.a) * at, P1);
      const point = 1 - smooth(S * t.w, 0.12, 0.26);
      glow(c, t.x, t.y, Math.max(40 * S * t.w, 15), '#FFE2B0', Math.min(1, (0.22 + 0.5 * point) * light));
      if (point > 0.003) glow(c, t.x, t.y, 6.5, CATTLE.hot, Math.min(1, point * light));
    }

  if (view.over) {
    base();
    view.over(c, L);
    base();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  specks(c, time, sunX, sunY, W.low);

  // the light from above: warm from the sun's side, and the frame falls to dark around the herd
  if (W.lit > 0.003) {
    const dirx = toSunX;
    const diry = -toSunZ;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = W.lit;
    const warm = c.createLinearGradient(800 + dirx * 800, 450 + diry * 450, 800 + dirx * 100, 450 + diry * 100);
    const tint = view.light?.warm ?? '255,190,100';
    warm.addColorStop(0, `rgba(${tint},0.2)`);
    warm.addColorStop(1, `rgba(${tint},0)`);
    c.fillStyle = warm;
    c.fillRect(0, 0, 1600, 900);
    c.globalCompositeOperation = 'source-over';
    const [fx, fy] = view.focus ?? [L.px, L.py];
    const vg = c.createRadialGradient(fx, fy, 330, fx, fy, 1180);
    vg.addColorStop(0, 'rgba(22,8,26,0)');
    vg.addColorStop(0.5, 'rgba(22,8,26,0.36)');
    vg.addColorStop(1, 'rgba(16,6,20,0.95)');
    c.fillStyle = vg;
    c.fillRect(0, 0, 1600, 900);
    c.globalAlpha = 1;
  }
  if (W.low > 0.003) {
    c.globalAlpha = W.low;
    const vg = c.createRadialGradient(sunX - 120, 470, 380, sunX - 120, 470, 1150);
    vg.addColorStop(0, 'rgba(10,4,16,0)');
    vg.addColorStop(1, 'rgba(10,4,16,0.6)');
    c.fillStyle = vg;
    c.fillRect(0, 0, 1600, 900);
    c.globalAlpha = 1;
  }
}

/**
 * Rehearse a shot before it plays: run `paint` (the shot's call to `paintHerd`) at each of
 * `moments` on a scrap of canvas, so every picture of the herd the shot will ask for has been
 * painted, at every size, before its first frame. Without this the first time a view appears
 * (the backs, as the camera rises) one frame stops to paint a hundred small pictures.
 */
export function rehearseHerd(moments: number[], paint: (c: Ctx, f: Frame) => void, fine = false) {
  const cv = document.createElement('canvas');
  cv.width = 96;
  cv.height = 54;
  const c = cv.getContext('2d')!;
  const keep = scratch;
  scratch = null;
  rehearse(
    () => {
      for (const t of moments) paint(c, { t, duration: t, life: t, film: t, k: 1.6, scale: 1, reduced: false, live: false });
    },
    fine ? FINE : NEAR,
  );
  scratch = keep;
}

const film = atmosphere(AIR.cattle, { seed: 7, light: [1030, 492] });
/** The lens: what is bright bleeds into the air around it (most against the sun), and the film's grain. Call it last. */
export function finish(c: Ctx, f: Frame, L: Lens) {
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  bloom(c, lerp(0.1, 0.07, weights(L).low));
  film.grain(c, { k: f.k });
}

/**
 * A steer standing side-on against the light, for the shots that hold one up to look at
 * (hooves on y = 0, facing +x): the same dark body the herd has against the sun, and the
 * edges the light catches. `light` 0..1 is how much light is behind it: almost none, and it is
 * a plain dark shape with a thread of light on its horns; a great deal, and its back and
 * horns burn, and the light reaches the body itself: a line of it all round, the ground's glow up its legs and belly. The light itself (the glow behind it, on the ground) is the shot's to paint.
 */
export function steerAgainstLight(c: Ctx, light: number, pose: SidePose) {
  // what the light does to the body itself, once there is a good deal of it: it comes up off
  // the burning ground onto the legs and the belly, wraps the whole outline, and warms the hide
  const lit = clamp((light - 0.4) / 0.6);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (lit > 0.003) {
    // the line of light all round it (under the fill, so only its outer half is left):
    // brightest low down, where the ground burns, and along the top, where the sun is behind
    const edge = (a: number) => {
      const g = c.createLinearGradient(0, 4, 0, -100);
      g.addColorStop(0, `rgba(255,236,196,${a * lit})`);
      g.addColorStop(0.3, `rgba(255,176,104,${0.62 * a * lit})`);
      g.addColorStop(0.55, `rgba(255,160,92,${0.4 * a * lit})`);
      g.addColorStop(0.8, `rgba(255,208,140,${0.8 * a * lit})`);
      g.addColorStop(1, `rgba(255,226,170,${0.9 * a * lit})`);
      return g;
    };
    c.lineWidth = 4.4;
    c.strokeStyle = edge(0.3);
    outlined(c, () => steerSide(c, pose));
    c.lineWidth = 1.5;
    c.strokeStyle = edge(0.95);
    outlined(c, () => steerSide(c, pose));
  }
  // the hide. Unlit it is the dark shape the herd is against the sun. Lit, the ground's light
  // comes up its legs and under its belly, and the sun's comes over its back.
  // (one opaque fill: where a leg crosses the body, neither shows through the other)
  if (lit > 0.003) {
    const hide = (k: number) => {
      const g = c.createLinearGradient(0, 2, 0, -98);
      const stop = (at: number, r: number, gr: number, b: number, a: number) =>
        g.addColorStop(at, `rgb(${Math.round(lerp(26, r, a * k * lit))},${Math.round(lerp(9, gr, a * k * lit))},${Math.round(lerp(24, b, a * k * lit))})`);
      stop(0, 244, 166, 100, 0.95);
      stop(0.1, 234, 138, 80, 0.92);
      stop(0.24, 198, 100, 60, 0.85);
      stop(0.42, 126, 56, 42, 0.78);
      stop(0.56, 104, 44, 40, 0.76);
      stop(0.68, 138, 64, 44, 0.78);
      stop(0.8, 206, 114, 66, 0.84);
      stop(1, 240, 158, 92, 0.88);
      return g;
    };
    // (the legs on its far side are a shade darker: they are further from us, and in its own shade)
    c.fillStyle = hide(0.7);
    shaded(c, () => steerSide(c, pose, { far: true }));
    c.fillStyle = hide(1);
    shaded(c, () => steerSide(c, pose, { body: true, horns: true, near: true }));
  } else {
    c.fillStyle = CATTLE.silhouette;
    steerSide(c, pose);
  }
  // the wide, soft edge first, then the bright thread inside it
  c.lineWidth = 1.1 + 1.5 * light;
  c.strokeStyle = `rgba(255,170,90,${0.5 * light})`;
  steerSideRim(c, pose);
  c.lineWidth = 0.9 + 0.5 * light;
  c.strokeStyle = `rgba(255,214,150,${0.2 + 0.75 * light})`;
  steerSideRim(c, pose, { back: false });
  c.strokeStyle = `rgba(255,214,150,${0.1 + 0.85 * light})`;
  steerSideRim(c, pose, { horns: false });
  if (light > 0.35) {
    c.lineWidth = 0.55;
    c.strokeStyle = `rgba(255,246,222,${0.95 * ((light - 0.35) / 0.65)})`;
    steerSideRim(c, pose);
  }
}
