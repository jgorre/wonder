/**
 * The drive, seen from above: the herd on the trail and everyone who travels with it. Chapter 2
 * is this one picture looked at from different heights; the later chapters come back to it.
 *
 *  - The cattle: a mile of them, strung out along a trail that winds like a river.
 *  - The twelve hands, each in their place: two point riders by the leaders, two swing and two
 *    flank riders down the sides, three drag riders behind, the trail boss out ahead, the cook
 *    on the chuck wagon, the wrangler with the spare horses.
 *  - The dust the herd lifts, which hangs where it was made: there is more of it the further
 *    back you are, and the tail walks in all of it.
 *
 * A shot is a place to look from (`Seat`), a moment, and how much of each hand is there and
 * lit. Everything moves at the herd's own pace, and where everything is follows from the time
 * alone, so the picture is the same herd from one shot to the next.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { SANS } from '../../../../src/engine/house';
import { lens, see, type Cam, type Lens } from '../../herd/camera';
import { along, bunch, edgeAt, horse, placeEach, rider, strungOut, trailBeside, trailThrough, type Beast, type Herd, type Placed, type Trail } from '../../herd/herd';
import { finish, paintHerd, rehearseHerd, type Billow } from '../../herd/render';
import { CATTLE } from '../../look';
import { PACE } from '../ch1/s11';
import { TRAIL_SUN } from '../ch1/s17';

/** How long the herd is, leaders to stragglers, in the herd's own units (a steer is about 100 long). On screen this is the mile. */
export const MILE = 14000;
const HALF = 250;
/** Where the leaders are on the trail when the film's clock is at zero. */
export const FRONT0 = 24000;

export type Role = 'point' | 'swing' | 'flank' | 'drag' | 'boss' | 'cook' | 'wrangler';
export interface Hand {
  role: Role;
  beast: Beast;
  /** Which side of the herd it rides on, as the picture has it: 1 above, -1 below. Its name is set on that side. */
  side: 1 | -1;
  /** Where it is in the array of everything placed. */
  index: number;
}

interface Drive {
  trail: Trail;
  herds: Herd[];
  hands: Hand[];
  /** The wagon's team and the spare horses: they are there when the shot says so. */
  team: Beast[];
  spares: Beast[];
  /** The few the rest follow. Chapter 3 lights them. */
  leaders: Beast[];
}

let drive: Drive | null = null;
const placed: Placed[] = [];

function build(): Drive {
  // the trail winds like a river, and climbs the picture a little as it goes
  const pts: [number, number][] = [];
  for (let x = -6000; x <= 262000; x += 1300) pts.push([x, 0.11 * x + 520 * Math.sin((x / 9400) * Math.PI * 2) + 150 * Math.sin((x / 4700) * Math.PI * 2 + 1.3)]);
  const trail = trailThrough(pts, 12);
  const cattle = strungOut({
    trail,
    speed: PACE,
    front: FRONT0,
    length: MILE,
    half: HALF,
    count: 640,
    gapAlong: 122,
    gapAcross: 64,
    leaders: 5,
    seed: 21,
    // it bunches and thins along its length, as a river widens and narrows
    swell: (u) => 0.84 + 0.26 * Math.sin(u * 17 + 0.6) + 0.1 * Math.sin(u * 41 + 2),
  });
  // the few at the very front: the one out ahead, and the four at the head of the rest
  const leaders = [...cattle.beasts].sort((a, b) => b.s0 - a.s0).slice(0, 5);
  // (nobody has been shown who leads yet)
  cattle.beasts.forEach((b) => (b.lead = false));
  const rand = prng(33);
  const hands: Omit<Hand, 'index'>[] = [];
  const beside = (role: Role, back: number, side: 1 | -1, out: number, coat: number) => {
    const s = FRONT0 - back;
    const e = edgeAt(cattle, s, 420);
    const beast = rider(rand, s, side > 0 ? e.left + out : e.right - out, { coat });
    cattle.beasts.push(beast);
    hands.push({ role, beast, side });
  };
  beside('point', 60, 1, 150, 0);
  beside('point', 150, -1, 160, 1);
  beside('swing', MILE * 0.33, 1, 170, 2);
  beside('swing', MILE * 0.345, -1, 175, 3);
  beside('flank', MILE * 0.665, 1, 175, 1);
  beside('flank', MILE * 0.65, -1, 185, 4);
  for (const [back, off, coat, side] of [
    [70, 300, 3, 1],
    [150, -10, 0, -1],
    [50, -310, 2, -1],
  ] as const) {
    const beast = rider(rand, FRONT0 - MILE - back, off, { coat });
    cattle.beasts.push(beast);
    hands.push({ role: 'drag', beast, side });
  }
  // the trail boss, out ahead
  const boss = rider(rand, FRONT0 + 1500, -40, { coat: 1, drift: [6, 0.09, 1] });
  cattle.beasts.push(boss);
  hands.push({ role: 'boss', beast: boss, side: 1 });

  // the chuck wagon, ahead and off to the sun's side, behind its team of four
  const road = trailBeside(trail, 860);
  const sway: [number, number, number] = [6, 0.05, 2];
  const still: [number, number, number] = [0, 0, 0];
  const wagon: Beast = { ...rider(rand, FRONT0 + 560, 0, { drift: still, sway }), kind: 'wagon' };
  const team = [
    [124, 19],
    [124, -19],
    [240, 19],
    [240, -19],
  ].map(([ahead, off], i) => horse(rand, FRONT0 + 560 + ahead, off, { drift: still, sway, scale: 1, coat: [0, 3, 4, 0][i] }));
  hands.push({ role: 'cook', beast: wagon, side: 1 });

  // the spare horses, off to the sun's side, out of the dust: about eight for each hand
  const beyond = trailBeside(trail, 2400);
  const spare = bunch({ trail: beyond, speed: PACE, at: FRONT0 - 3500, along: 900, across: 390, count: 96, gapAlong: 122, gapAcross: 58, seed: 52 });
  const spares = [...spare.beasts];
  const wrangler = rider(rand, FRONT0 - 3500 - 1010, -120, { coat: 2 });
  spare.beasts.push(wrangler);
  hands.push({ role: 'wrangler', beast: wrangler, side: 1 });

  const herds = [cattle, { trail: road, beasts: [wagon, ...team], speed: PACE }, spare];
  const all = herds.flatMap((h) => h.beasts);
  return { trail, herds, hands: hands.map((h) => ({ ...h, index: all.indexOf(h.beast) })), team, spares, leaders };
}

export function theDrive(): Drive {
  return (drive ??= build());
}

// ------------------------------------------------------------------ where the camera sits

/** A place to look from, in the herd's own terms: so it travels with the herd. */
export interface Seat {
  /** How far behind the leaders the camera looks, along the trail (negative: ahead of them). */
  back: number;
  /** And how far to the sun's side of the trail (up the picture). */
  side: number;
  /** Stage units for each of the herd's. */
  S: number;
  /** Where that point sits on the stage (default: the middle, above the words). */
  py?: number;
}
const PY = 338;

/**
 * How the camera moves (process/README.md, motion rule 6: the calm camera). It is a patient
 * narrator: every move is slow and eased at both ends (`calm`: never faster than half as fast
 * again as its average), and set by the words, so it takes as long as they do. It never
 * travels far and fast. Where the next thing to look at is a long way off (the tail of the
 * herd, the trail boss, the spare horses) the picture changes by a soft cut instead: between
 * shots the player's own dissolve, inside a shot `paintDriveCut`.
 */
export const calm = ease.sine;

/** Between two seats. The size changes evenly to the eye (by ratio). */
export function between(a: Seat, b: Seat, u: number): Seat {
  return {
    back: lerp(a.back, b.back, u),
    side: lerp(a.side, b.side, u),
    S: Math.exp(lerp(Math.log(a.S), Math.log(b.S), u)),
    py: lerp(a.py ?? PY, b.py ?? PY, u),
  };
}

function camOf(seat: Seat, time: number): Cam {
  const at = along(theDrive().trail, FRONT0 + PACE * time - seat.back);
  return { tx: at.x, tz: at.z + seat.side, elev: Math.PI / 2, S: seat.S, k: 1 / 9000, px: 800, py: seat.py ?? PY };
}

// ------------------------------------------------------------------ the dust

const CELL = 84;
/** How much dust hangs at `d` behind the leaders: almost none at the front, all of it at the tail, settling behind. */
const dustAt = (d: number) => (d < 0 ? 0 : d <= MILE ? 0.02 + 0.98 * (d / MILE) ** 3.6 : Math.exp(-(d - MILE) / 1250));

const billows: Billow[] = [];
/** The dust at this moment: billows that hang where the herd made them, each swelling and stirring a little. */
function dust(time: number, amount: number, S: number): Billow[] {
  return dustOver(theDrive().trail, FRONT0 + PACE * time, time, amount, S);
}
/** The same dust, for a herd whose leaders are `front` along some course of its own (Chapter 3). */
export function dustOver(trail: Trail, front: number, time: number, amount: number, S: number): Billow[] {
  // (from very high a billow is a few pixels across: half as many are drawn, each larger and thicker)
  const few = S < 0.14;
  let n = 0;
  if (amount > 0.003)
    for (let i = Math.floor((front - MILE - 4200) / CELL); i * CELL < front; i++) {
      for (let j = 0; j < (few ? 1 : 2); j++) {
        const r = prng(i * 7919 + j * 104729 + 11);
        const s = (i + r()) * CELL;
        const d = front - s;
        const thick = dustAt(d) * (0.55 + 0.45 * r());
        const off = (r() * 2 - 1) * (HALF + 130);
        const size = 170 + 210 * r();
        const stir = r() * 40;
        const v = Math.floor(r() * 4);
        if (thick < (few ? 0.05 : 0.03)) continue;
        const p = along(trail, s);
        const b = (billows[n++] ??= { x: 0, z: 0, r: 0, a: 0, v: 0 });
        b.x = p.x - Math.sin(p.a) * off + 28 * Math.sin(time * 0.19 + stir);
        b.z = p.z + Math.cos(p.a) * off + 22 * Math.sin(time * 0.15 + stir * 1.7);
        // (behind the herd it spreads as it settles)
        const spread = 1 + Math.max(0, d - MILE) / 2600;
        b.r = size * (few ? 1.3 : 1) * spread * (0.8 + 0.4 * clamp(d / MILE)) * (1 + 0.07 * Math.sin(time * 0.45 + stir * 2.3));
        b.a = Math.min(1, ((few ? 0.6 : 0.4) * thick * amount) / spread);
        b.v = v;
      }
    }
  billows.length = n;
  return billows;
}

// ------------------------------------------------------------------ one frame of it

export interface DriveFrame {
  /** The herd's clock, seconds. */
  time: number;
  seat: Seat;
  /** How much of each hand is there, and how much light is on it: [there, lit], each 0..1. Not given: nobody. */
  cast?: (h: Hand) => [number, number];
  /** The wagon and its team, 0..1; the spare horses, 0..1. */
  wagon?: number;
  spares?: number;
  /** The dust, 0..1. */
  dust?: number;
  /** Paint only these of everything placed, [from, to): for rehearsing the herd a few animals at a time. */
  only?: [number, number];
  /** A herd that is being held (2.5), while its shot waits: every steer shifting a little where it stands, 0..1. */
  restless?: number;
}

/** Paint the drive. Returns the lens it was seen through, for whatever the shot sets over it; call `finish` after that. */
export function paintDrive(c: Ctx, f: Frame, o: DriveFrame): Lens {
  const d = theDrive();
  for (const h of d.hands) {
    const [show, light] = o.cast?.(h) ?? [0, 0];
    h.beast.show = h.role === 'cook' ? (o.wagon ?? 0) : show;
    h.beast.light = h.role === 'cook' ? show * light : light;
  }
  for (const b of d.team) b.show = o.wagon ?? 0;
  for (const b of d.spares) b.show = o.spares ?? 0;
  placeEach(d.herds, o.time, placed);
  if (o.restless)
    for (const p of placed) {
      if (p.b.kind !== 'steer') continue;
      // (each in its own time, on the film's clock: the herd's own is stopped)
      p.x += o.restless * 16 * Math.sin(f.film * 0.9 + p.b.r * 47);
      p.z += o.restless * 13 * Math.sin(f.film * 0.7 + p.b.r * 83);
      p.a += o.restless * 0.2 * Math.sin(f.film * 0.8 + p.b.r * 131);
    }
  const L = lens(camOf(o.seat, o.time));
  paintHerd(c, f, L, o.only ? placed.slice(o.only[0], o.only[1]) : placed, { sun: TRAIL_SUN, time: o.time, f0: 1040, far: true, focus: [800, 330], cloud: dust(o.time, o.dust ?? 1, o.seat.S) });
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
  return L;
}
export { finish };

let other: [HTMLCanvasElement, Ctx] | null = null;
/**
 * A soft cut inside a shot: the drive from one seat dissolving into the same drive, at the same
 * moment, from another (`mix` 0..1). Both are painted whole while it lasts, so the herd goes on
 * walking in each. `over` is whatever the shot sets on the picture (names, rings): it is called
 * for each seat's picture, with `there` 0 for the old one and 1 for the new. Returns the lens
 * of the picture that is (mostly) showing; call `finish` after.
 */
export function paintDriveCut(c: Ctx, f: Frame, o: DriveFrame, to: Seat, mix: number, over: (c: Ctx, L: Lens, there: 0 | 1) => void): Lens {
  if (mix <= 0.003 || mix >= 0.997) {
    const there = mix > 0.5 ? 1 : 0;
    const L = paintDrive(c, f, there ? { ...o, seat: to } : o);
    over(c, L, there);
    return L;
  }
  const La = paintDrive(c, f, o);
  over(c, La, 0);
  other ??= offscreen(c.canvas.width, c.canvas.height);
  const [cv, g] = other;
  if (cv.width !== c.canvas.width || cv.height !== c.canvas.height) {
    cv.width = c.canvas.width;
    cv.height = c.canvas.height;
  }
  g.setTransform(f.k, 0, 0, f.k, 0, 0);
  g.globalAlpha = 1;
  const Lb = paintDrive(g, f, { ...o, seat: to });
  over(g, Lb, 1);
  g.globalAlpha = 1;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = mix;
  c.drawImage(cv, 0, 0);
  c.restore();
  return mix > 0.5 ? Lb : La;
}

/** Where a hand is on the stage (the rider's hat; the cook's seat on the wagon). */
export function spot(L: Lens, h: Hand): [number, number] {
  const p = placed[h.index];
  const at = h.role === 'cook' ? 61 : 0;
  const s = see(L, p.x + Math.cos(p.a) * at, 118, p.z + Math.sin(p.a) * at);
  return [s.x, s.y];
}

/** A point of the trail on the stage: `back` behind the leaders, `side` to the sun's side of it. */
export function onTrail(L: Lens, time: number, back: number, side = 0): [number, number] {
  const p = along(theDrive().trail, FRONT0 + PACE * time - back);
  const s = see(L, p.x, 0, p.z + side);
  return [s.x, s.y];
}

/**
 * Rehearsing the chapter: every picture it will need is painted once, on a scrap of canvas,
 * before it plays (see `rehearseHerd`): the herd from high enough to see all of it, at moments
 * spread round one whole wind of the trail, so every way an animal can face has been met.
 * It is a fifth of a second's work, so it is done a little at a time, well beforehand
 * (`warmDrive`, called from Chapter 1); a shot of this chapter only has to finish what is left.
 */
let jobs: (() => void)[] | null = null;
function rehearsal(): (() => void)[] {
  if (jobs) return jobs;
  const list: (() => void)[] = (jobs = []);
  const everyone = (): [number, number] => [1, 1];
  const at = (t: number, only?: [number, number]) => () =>
    rehearseHerd([t], (c, f) => paintDrive(c, f, { time: f.t, seat: { back: MILE * 0.45, side: 400, S: 0.06, py: 450 }, cast: everyone, wagon: 1, spares: 1, dust: 0, only }), true);
  // first the herd is stood on its trail; then the land alone; then the first moment, which
  // meets every animal for the first time, twenty-five of them at a go; then the other moments
  list.push(() => {
    const all = theDrive().herds.reduce((n, h) => n + h.beasts.length, 0);
    list.push(at(0, [0, 0]));
    for (let i = 0; i < all; i += 25) list.push(at(0, [i, i + 25]));
    for (let t = 30; t < 330; t += 30) list.push(at(t));
    list.push(...later);
  });
  return list;
}
const later: (() => void)[] = [];
/** More to rehearse once the drive itself has been: the later chapters' own views of this herd. Call it as the film loads. */
export function rehearseAlso(...more: (() => void)[]) {
  later.push(...more);
}
/** Finish the rehearsal now. */
export function rehearseDrive() {
  const list = rehearsal();
  while (list.length) list.shift()!();
}
let warming = false;
/** Rehearse a little at a time, between frames. */
export function warmDrive() {
  if (warming) return;
  warming = true;
  const list = rehearsal();
  const step = () => {
    const until = performance.now() + 4;
    while (list.length && performance.now() < until) list.shift()!();
    if (list.length) setTimeout(step, 40);
  };
  // (once the guess's own picture has arrived)
  setTimeout(step, 1300);
}

// ------------------------------------------------------------------ the herd's clock

/**
 * The herd runs on the film's clock, so it is the same herd, further on, from one shot to the
 * next. One shot stops it to be looked at (2.5): the time it was held is remembered here, and
 * every shot's herd is that much behind the film from then on.
 */
export const hold = { held: 0 };
export const driveTime = (f: Frame, more = 0) => f.film - (f.live ? hold.held : 0) - more;

// ------------------------------------------------------------------ lettering over the land

const INK = CATTLE.ink;
const UNDER = 'rgba(22,7,26,0.5)';

const words = new Map<string, { cv: HTMLCanvasElement; w: number; h: number; pad: number }>();
/**
 * A hairline label over the lit land: small capitals in the sans, as the map's are, with a
 * soft dark of its own behind it so it reads on gold ground. Painted once and kept. (x, y) is
 * the left or right end of its baseline.
 */
export function word(c: Ctx, f: Frame, str: string, x: number, y: number, a = 1, align: 'left' | 'right' | 'center' = 'left', size = 14, color = INK) {
  if (a <= 0.003) return;
  const key = `${str}-${size}-${color}-${f.k}`;
  let w = words.get(key);
  if (!w) {
    const text = str.toUpperCase();
    const font = `600 ${size}px ${SANS}`;
    const gap = size * 0.22;
    const [m, mg] = offscreen(4, 4);
    void m;
    mg.font = font;
    mg.letterSpacing = `${gap}px`;
    const width = mg.measureText(text).width - gap;
    const pad = 14;
    const [cv, g] = offscreen((width + pad * 2) * f.k, (size + pad * 2) * f.k);
    g.scale(f.k, f.k);
    g.font = font;
    g.letterSpacing = `${gap}px`;
    g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(18,5,22,0.95)';
    g.shadowBlur = 7 * f.k;
    g.fillStyle = color;
    // (twice: the first lays the dark, the second sets the letters clean on it)
    g.fillText(text, pad, pad + size * 0.86);
    g.fillText(text, pad, pad + size * 0.86);
    g.shadowColor = 'transparent';
    g.fillText(text, pad, pad + size * 0.86);
    w = { cv, w: width, h: size, pad };
    words.set(key, w);
  }
  const left = align === 'left' ? x : align === 'right' ? x - w.w : x - w.w / 2;
  c.save();
  c.globalAlpha *= clamp(a);
  c.drawImage(w.cv, left - w.pad, y - w.h * 0.86 - w.pad, w.w + w.pad * 2, w.h + w.pad * 2);
  c.restore();
  return w.w;
}

/** A hairline over the lit land: a soft dark under it, the pale line on top. Call with a path already made. */
export function hairline(c: Ctx, a = 1, width = 1.25, color = INK) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.globalAlpha *= clamp(a);
  c.strokeStyle = UNDER;
  c.lineWidth = width + 2.6;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.restore();
}

export type Corner = 'ne' | 'nw' | 'se' | 'sw';
/**
 * A hand's name, set the way a map names a place: a ring round the rider, a hairline out from
 * it to one corner, and the name at its end. `a` 0..1 draws it on: the ring, the line, the name.
 * `ring` alone (no name) marks someone who can be pointed at.
 */
export function nameTag(c: Ctx, f: Frame, x: number, y: number, name: string, a: number, corner: Corner, o: { r?: number; reach?: number; hot?: number } = {}) {
  if (a <= 0.003) return;
  const r = o.r ?? 19;
  const ux = corner[1] === 'e' ? 1 : -1;
  const uy = corner[0] === 'n' ? -1 : 1;
  const ringA = clamp(a / 0.4);
  const color = o.hot ? CATTLE.hot : INK;
  c.beginPath();
  // (the ring is drawn on from the side its line will leave by)
  const from = Math.atan2(uy, ux);
  if (ringA >= 1) c.arc(x, y, r, 0, Math.PI * 2);
  else c.arc(x, y, r, from, from + Math.PI * 2 * ringA);
  hairline(c, 0.9, 1.25 + 0.6 * (o.hot ?? 0), color);
  const line = clamp((a - 0.3) / 0.4);
  if (line > 0 && name) {
    const reach = o.reach ?? 20;
    const run = 22;
    const [x0, y0] = [x + ux * r * 0.7071, y + uy * r * 0.7071];
    const [x1, y1] = [x0 + ux * reach, y0 + uy * reach];
    const d = line * (reach * 1.4142 + run);
    const k1 = Math.min(1, d / (reach * 1.4142));
    const k2 = clamp((d - reach * 1.4142) / run);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(lerp(x0, x1, k1), lerp(y0, y1, k1));
    if (k2 > 0) c.lineTo(x1 + ux * run * k2, y1);
    hairline(c, 0.9, 1.1, color);
    word(c, f, name, x1 + ux * (run + 8), y1 + 5, clamp((a - 0.62) / 0.38), ux > 0 ? 'left' : 'right', 14, color);
  }
}

/** A ring alone, for a hand that is only marked. */
export function ring(c: Ctx, x: number, y: number, a: number, r = 19, hot = 0) {
  if (a <= 0.003) return;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  hairline(c, a, 1.25 + 0.6 * hot, hot ? CATTLE.hot : INK);
}

/**
 * The measure of the herd: a hairline laid beside it from its stragglers to its leaders, with
 * what that length is lettered at its middle. `a` 0..1 draws it out from the middle.
 */
export function mileBar(c: Ctx, f: Frame, L: Lens, time: number, a: number, str: string) {
  if (a <= 0.003) return;
  const [tx, ty] = onTrail(L, time, MILE, -1250);
  const [hx, hy] = onTrail(L, time, 0, -1250);
  const len = Math.hypot(hx - tx, hy - ty);
  const [mx, my] = [(tx + hx) / 2, (ty + hy) / 2];
  c.save();
  c.translate(mx, my);
  c.rotate(Math.atan2(hy - ty, hx - tx));
  const half = (len / 2) * clamp(a / 0.8);
  const gap = 58;
  const ticks = clamp((a - 0.72) / 0.28);
  c.beginPath();
  for (const s of [-1, 1]) {
    if (half > gap) {
      c.moveTo(s * gap, 0);
      c.lineTo(s * half, 0);
    }
    if (ticks > 0) {
      c.moveTo(s * half, -9 * ticks);
      c.lineTo(s * half, 9 * ticks);
    }
  }
  hairline(c, 0.8, 1.2);
  word(c, f, str, 0, 5, clamp(a / 0.35), 'center', 14);
  c.restore();
}
