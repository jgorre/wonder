/**
 * The herd's figures, painted once and reused: what lets a few hundred animals walk at 60
 * frames a second.
 *
 *  - Side-on, a walking figure is kept as a sheet of its whole stride, 48 moments of it. At
 *    the sizes these are used, one moment to the next moves a hoof by about half a pixel, so
 *    the walk is continuous to the eye. (The few animals nearest the camera are too large
 *    for that to hold, and are drawn fresh every frame from the same anatomy: see render.ts.)
 *    The same sheet, laid on the ground, is each animal's shadow.
 *  - From above nothing is a sheet: a back, a head and a tail are three small pictures, and
 *    they turn against each other continuously.
 *
 * Every picture is kept at a few sizes, and the one used is never much larger than it is
 * drawn, so nothing shimmers as the camera moves.
 */
import { TAU, offscreen, prng, type Ctx } from '../../../src/engine/draw';
import { CATTLE } from '../look';
import { horseTopBody, riderSide, steerLying, steerSide, steerSideRim, steerTopBody, steerTopHead, steerTopHorns, topTail, wagonSide, wagonTop } from './anatomy';

/**
 * Pixels per world unit a picture may be kept at. The two smallest are for the herd seen from
 * very high (a mile of it across the picture): a caller asks for them by passing `floor`.
 */
const TIERS = [0.1, 0.2, 0.4, 0.8, 1.3, 2.1];
/** The smallest size the nearer views use. */
export const NEAR = 0.4;
export const FINE = 0.1;
const tierFor = (need: number, floor = NEAR) => TIERS.find((q) => q >= floor && q >= need * 0.86) ?? TIERS[TIERS.length - 1];

/**
 * Rehearsing: while `fn` runs, every picture asked for is painted at every size it could be
 * wanted at, not only the one asked for. A shot runs its painter through this once, on a
 * scrap of canvas, before it plays, so that no frame of the film has to stop and paint a
 * picture it is meeting for the first time (see `rehearseHerd` in render.ts).
 */
let rehearsing = false;
/** The sizes a rehearsal paints: all the herd is ever drawn at (`floor`: the smallest of them). */
let REHEARSED: number[] = [];
export function rehearse(fn: () => void, floor = NEAR) {
  rehearsing = true;
  REHEARSED = TIERS.filter((q) => q >= floor && q <= 1.3);
  try {
    fn();
  } finally {
    rehearsing = false;
  }
}
export const isRehearsing = () => rehearsing;

// ------------------------------------------------------------------ side-on: a stride as a sheet

export const PHASES = 48;
const COLS = 12;
const PAD = 2;

/** What a walking figure can be: a steer, a horse with its rider, a horse alone; and a steer with its head down in the grass (only ever as a shadow). */
export type Kind = 'steer' | 'rider' | 'horse' | 'grazer' | 'runner' | 'racer' | 'saddled';
/** How a grazing steer carries itself. */
const GRAZING = { horn: 1.04, head: 0.94 };
/** The builds of steer the sheets hold: horn length and how the head is carried. The first two are longhorns; the third is the hornless beef animal of today (made for a shot since cut; unused). */
export const SIDE_VARIANTS = [
  { horn: 0.92, head: 0.03 },
  { horn: 1.2, head: 0.15 },
  { horn: 0, head: 0.2 },
];
const SIDE = {
  steer: { x: -56, y: -110, w: 152, h: 118, variants: SIDE_VARIANTS.length },
  rider: { x: -60, y: -142, w: 138, h: 150, variants: 1 },
  horse: { x: -60, y: -112, w: 138, h: 120, variants: 1 },
  grazer: { x: -56, y: -110, w: 152, h: 118, variants: 1 },
  /** A steer at the gallop; a rider at the gallop; a saddled horse with nobody on it, walking (only ever as shadows). */
  runner: { x: -78, y: -112, w: 176, h: 120, variants: 1 },
  racer: { x: -84, y: -150, w: 170, h: 158, variants: 1 },
  saddled: { x: -60, y: -112, w: 138, h: 120, variants: 1 },
};

interface Sheet {
  plain: HTMLCanvasElement;
  /** The edges the sun catches, alone: laid over `plain` as strongly as the animal is lit. */
  rim: HTMLCanvasElement | null;
  q: number;
  cw: number;
  ch: number;
}
const sheets = new Map<string, Sheet>();

function sheet(kind: Kind, q: number): Sheet {
  if (rehearsing) for (const other of REHEARSED) if (!sheets.has(`${kind}-${other}`)) paintSheet(kind, other);
  return sheets.get(`${kind}-${q}`) ?? paintSheet(kind, q);
}
function paintSheet(kind: Kind, q: number): Sheet {
  const key = `${kind}-${q}`;
  let s: Sheet;
  const box = SIDE[kind];
  const cw = Math.ceil(box.w * q) + PAD * 2;
  const ch = Math.ceil(box.h * q) + PAD * 2;
  const rows = (PHASES / COLS) * box.variants;
  const [plain, g] = offscreen(cw * COLS, ch * rows);
  const [rimCv, r] = kind === 'steer' ? offscreen(cw * COLS, ch * rows) : [null, null];
  // a line this wide in the sheet is about a pixel and a half on the stage
  const hair = 1.5 / Math.sqrt(Math.max(0.12, q / 1.6));
  for (let v = 0; v < box.variants; v++) {
    for (let p = 0; p < PHASES; p++) {
      const ox = (p % COLS) * cw + PAD - box.x * q;
      const oy = (v * (PHASES / COLS) + Math.floor(p / COLS)) * ch + PAD - box.y * q;
      const pose =
        kind === 'steer'
          ? { phase: p / PHASES, ...SIDE_VARIANTS[v] }
          : kind === 'grazer'
            ? { phase: p / PHASES, ...GRAZING }
            : kind === 'runner'
              ? { phase: p / PHASES, horn: 1.05, head: 0.2, run: true }
              : { phase: p / PHASES, run: kind === 'racer' };
      g.setTransform(q, 0, 0, q, ox, oy);
      g.fillStyle = CATTLE.silhouette;
      if (kind === 'steer' || kind === 'grazer' || kind === 'runner') steerSide(g, pose);
      else riderSide(g, pose, kind === 'rider' || kind === 'racer', kind === 'saddled');
      if (r) {
        // the horns always catch a little light
        g.lineCap = 'round';
        g.strokeStyle = `rgba(255,226,170,${q < 0.5 ? 0.16 : q < 1 ? 0.26 : 0.34})`;
        g.lineWidth = hair;
        steerSideRim(g, pose, { back: false });
        r.setTransform(q, 0, 0, q, ox, oy);
        r.lineCap = 'round';
        r.strokeStyle = 'rgba(255,230,178,0.9)';
        r.lineWidth = hair;
        steerSideRim(r, pose, { back: false });
        r.strokeStyle = 'rgba(255,190,110,0.72)';
        r.lineWidth = hair * 0.75;
        steerSideRim(r, pose, { horns: false });
      }
    }
  }
  s = { plain, rim: rimCv, q, cw, ch };
  sheets.set(key, s);
  return s;
}

/**
 * Draw a walking figure from its sheet, in the figure's own coordinates (hooves on y = 0,
 * facing +x): the caller has set the transform. `need` is how many pixels a world unit will
 * cover, so the right size of sheet is used. `rim` draws only the lit edges.
 */
export function drawSide(c: Ctx, kind: Kind, variant: number, phase: number, need: number, rim = false, floor = NEAR) {
  const s = sheet(kind, tierFor(need, floor));
  const cv = rim ? s.rim : s.plain;
  if (!cv) return;
  const box = SIDE[kind];
  const p = Math.floor((phase - Math.floor(phase)) * PHASES + 0.5) % PHASES;
  const row = (variant % box.variants) * (PHASES / COLS) + Math.floor(p / COLS);
  c.drawImage(cv, (p % COLS) * s.cw, row * s.ch, s.cw, s.ch, box.x - PAD / s.q, box.y - PAD / s.q, s.cw / s.q, s.ch / s.q);
}

/** A figure that is not walking: standing still, or lying down. Only ever a shadow. */
export type Still = 'standing' | 'lying' | 'asleep' | 'mounted' | 'empty';
const STILL: Record<Still, [number, number, number, number]> = {
  standing: [-56, -110, 152, 112],
  lying: [-58, -84, 150, 86],
  asleep: [-58, -62, 150, 64],
  mounted: [-60, -142, 138, 144],
  empty: [-60, -112, 138, 114],
};
/**
 * Draw a still figure's side view, in its own coordinates (on y = 0, facing +x): a steer
 * standing (`variant` its build) or lying, head up or asleep; a rider sitting a standing horse;
 * a saddled horse standing with nobody on it, its head down.
 */
export function drawStill(c: Ctx, what: Still, variant: number, need: number, floor = NEAR) {
  const v = what === 'standing' ? variant % SIDE_VARIANTS.length : 0;
  put(
    c,
    pic(`still-${what}-${v}`, tierFor(need, floor), STILL[what], (g) => {
      g.fillStyle = CATTLE.silhouette;
      if (what === 'standing') steerSide(g, { phase: 0.1, amp: 0, ...SIDE_VARIANTS[v] });
      else if (what === 'lying') steerLying(g, { head: 0.1, horn: 1.05 });
      else if (what === 'asleep') steerLying(g, { head: 1, horn: 1.05 });
      else if (what === 'mounted') riderSide(g, { phase: 0.1, amp: 0 });
      else riderSide(g, { phase: 0.1, amp: 0, head: 0.75 }, false, true);
    }, floor),
  );
}

/** Paint the sheets a shot will need before its first frame, so no frame waits for them. */
export function warmSide(kinds: Kind[], needs: number[]) {
  for (const kind of kinds) for (const need of needs) sheet(kind, tierFor(need));
}

// ------------------------------------------------------------------ from above: small pictures

/** Texas longhorns came in every colour: reds, duns, brindles, creams, blacks, and patched. */
export const HIDES: { base: string; patch?: string; seed?: number }[] = [
  { base: '#7b351c' },
  { base: '#8f4322' },
  { base: '#4e2416' },
  { base: '#9a5226' },
  { base: '#d6b98c' },
  { base: '#2e1a16' },
  { base: '#a5562a' },
  { base: '#efe0c2' },
  { base: '#6a2c1a' },
  { base: '#3d2018' },
  { base: '#84391d' },
  { base: '#b98350' },
  { base: '#7b351c', patch: '#f1e4cb', seed: 11 },
  { base: '#8f4322', patch: '#f1e4cb', seed: 23 },
  { base: '#efe0c2', patch: '#7b3a1f', seed: 37 },
  { base: '#2e1a16', patch: '#f1e4cb', seed: 41 },
  { base: '#a5562a', patch: '#f1e4cb', seed: 59 },
  { base: '#d6b98c', patch: '#7b3a1f', seed: 67 },
  { base: '#6a2c1a', patch: '#efe0c2', seed: 71 },
];
/** Horses' coats. The first five are the riders' mounts; the spare horses come in all of them. */
export const COATS = ['#4a2a1c', '#2b1a1a', '#6a3a22', '#3a2218', '#5a301e', '#8a4a26', '#a8703c', '#c9a878', '#1f1414', '#b9b0a4', '#74401f'];
/** How many directions the light on a back is kept for. */
const TURNS = 24;

interface Pic {
  cv: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}
const pics = new Map<string, Pic>();
/** `smallest` and `largest` are the sizes this picture is ever asked for at: a rehearsal paints no others. */
function pic(key: string, q: number, box: [number, number, number, number], draw: (g: Ctx) => void, smallest = NEAR, largest = 1.3): Pic {
  if (rehearsing) for (const other of REHEARSED) if (other >= smallest && other <= largest && !pics.has(`${key}@${other}`)) paintPic(key, other, box, draw);
  return pics.get(`${key}@${q}`) ?? paintPic(key, q, box, draw);
}
function paintPic(key: string, q: number, box: [number, number, number, number], draw: (g: Ctx) => void): Pic {
  const id = `${key}@${q}`;
  let p: Pic;
  const [x, y, w, h] = [box[0] - 1.5, box[1] - 1.5, box[2] + 3, box[3] + 3];
  const [cv, g] = offscreen(Math.ceil(w * q), Math.ceil(h * q));
  g.setTransform(q, 0, 0, q, -x * q, -y * q);
  draw(g);
  p = { cv, x, y, w: cv.width / q, h: cv.height / q };
  pics.set(id, p);
  return p;
}
const put = (c: Ctx, p: Pic) => c.drawImage(p.cv, p.x, p.y, p.w, p.h);

/** The sun on a back's near side and its own shade on the far one. `turn` is the way to the sun, in the back's own frame. */
function sunOn(g: Ctx, turn: number, reach: number, lit: number) {
  const lx = Math.cos(turn);
  const ly = Math.sin(turn);
  const grad = g.createLinearGradient(lx * reach, ly * reach, -lx * reach, -ly * reach);
  grad.addColorStop(0, `rgba(255,214,150,${0.34 + lit * 0.56})`);
  grad.addColorStop(0.42, `rgba(255,200,130,${lit * 0.6})`);
  grad.addColorStop(1, `rgba(40,10,40,${0.55 * (1 - lit)})`);
  g.fillStyle = grad;
  g.fillRect(-80, -60, 160, 120);
}
const turnOf = (toSun: number) => ((Math.round((toSun / TAU) * TURNS) % TURNS) + TURNS) % TURNS;

/** A steer's back from above, heading +x. `toSun` is the way to the sun in its own frame (radians); `lit` marks a leader. */
export function drawBack(c: Ctx, hide: number, toSun: number, lit: boolean, need: number) {
  const b = turnOf(toSun);
  put(
    c,
    pic(`back-${hide}-${b}-${lit ? 1 : 0}`, tierFor(need), [-46, -22, 84, 44], (g) => back(g, hide, b, lit)),
  );
}
function back(g: Ctx, hide: number, b: number, lit: boolean) {
  const H = HIDES[hide % HIDES.length];
  g.fillStyle = H.base;
  steerTopBody(g);
  g.fill();
  g.clip();
  if (H.patch) {
    const rp = prng(H.seed!);
    g.fillStyle = H.patch;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse(-36 + rp() * 60, (rp() - 0.5) * 30, 5 + rp() * 12, 4 + rp() * 8, rp() * 3, 0, TAU);
      g.fill();
    }
  }
  sunOn(g, (b / TURNS) * TAU, 20, lit ? 0.9 : 0);
}

/**
 * A whole steer from above as one picture (tail, back, head and horns, all in line), for the
 * herd seen from so high that an animal is a few pixels long and nothing of it can be seen to
 * turn. Drawn about the middle of its back, heading +x.
 */
export function drawSteerFar(c: Ctx, hide: number, horn: number, toSun: number, lit: boolean, need: number) {
  const b = turnOf(toSun);
  // (from this high, one horn is as long as another: each hide keeps one length)
  void horn;
  const hb = hide % 3;
  put(
    c,
    pic(
      `far-${hide}-${b}-${lit ? 1 : 0}`,
      tierFor(need, FINE),
      [-62, -58, 128, 116],
      (g) => {
        const H = HIDES[hide % HIDES.length];
        g.save();
        g.translate(-43, 0);
        g.fillStyle = H.base;
        topTail(g, 17, 1.6);
        g.restore();
        g.save();
        back(g, hide, b, lit);
        g.restore();
        g.translate(34, 0);
        g.fillStyle = H.base;
        steerTopHead(g);
        g.fillStyle = lit ? 'rgba(255,214,150,0.5)' : 'rgba(255,214,150,0.16)';
        steerTopHead(g);
        // (this small, a horn is thinner than a pixel: it is given a little more body, or the longhorns lose their horns)
        g.fillStyle = CATTLE.bone;
        g.strokeStyle = CATTLE.bone;
        g.lineJoin = 'round';
        g.lineWidth = 2.2;
        steerTopHorns(g, HORNS[hb], true);
      },
      FINE,
      0.4,
    ),
  );
}

/** Horn lengths the pictures are kept for. */
const HORNS = [0.86, 1.02, 1.2, 0];
/** A steer's neck, head and horns from above, about the neck's own origin. */
const hornOf = (horn: number) => (horn < 0.4 ? 3 : Math.max(0, Math.min(2, Math.round((horn - 0.86) / 0.17))));
export function drawHead(c: Ctx, hide: number, horn: number, lit: boolean, need: number) {
  const hb = hornOf(horn);
  const H = HIDES[hide % HIDES.length];
  put(
    c,
    pic(`head-${hide}-${hb}-${lit ? 1 : 0}`, tierFor(need), [-4, -58, 40, 116], (g) => {
      g.fillStyle = H.base;
      steerTopHead(g);
      g.fillStyle = lit ? 'rgba(255,214,150,0.5)' : 'rgba(255,214,150,0.16)';
      steerTopHead(g);
      g.fillStyle = CATTLE.bone;
      if (HORNS[hb] > 0) steerTopHorns(g, HORNS[hb]);
    }),
  );
}

/** A tail from above, about its root, trailing -x. */
export function drawTail(c: Ctx, color: string, need: number, length = 17, floor = NEAR) {
  put(
    c,
    pic(`tail-${color}-${length}`, tierFor(need, floor), [-length - 1, -4, length + 2, 8], (g) => {
      g.fillStyle = color;
      topTail(g, length, length > 20 ? 2.4 : 1.4);
      g.fillStyle = 'rgba(30,10,30,0.3)';
      topTail(g, length, length > 20 ? 2.4 : 1.4);
    }, floor),
  );
}

/** A horse's back from above, heading +x. */
export function drawHorse(c: Ctx, coat: number, toSun: number, need: number, floor = NEAR) {
  const b = turnOf(toSun);
  const color = COATS[coat % COATS.length];
  put(
    c,
    pic(`horse-${coat}-${b}`, tierFor(need, floor), [-48, -15, 116, 30], (g) => {
      g.fillStyle = color;
      horseTopBody(g);
      g.fill();
      g.clip();
      const lx = Math.cos((b / TURNS) * TAU);
      const ly = Math.sin((b / TURNS) * TAU);
      const grad = g.createLinearGradient(lx * 16, ly * 16, -lx * 16, -ly * 16);
      grad.addColorStop(0, 'rgba(255,214,150,0.5)');
      grad.addColorStop(1, 'rgba(40,10,40,0.45)');
      g.fillStyle = grad;
      g.fillRect(-70, -30, 140, 60);
    }, floor),
  );
}

/** The rider from above: shoulders, then the hat. Drawn about the saddle. */
export function drawHat(c: Ctx, need: number, floor = NEAR) {
  put(
    c,
    pic('hat', tierFor(need, floor), [-15, -16, 30, 32], (g) => {
      g.fillStyle = '#3b2230';
      g.beginPath();
      g.ellipse(-3, 0, 8, 15, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f3dcae';
      g.beginPath();
      g.arc(0, 0, 13, 0, TAU);
      g.fill();
      g.fillStyle = '#fff3d6';
      g.beginPath();
      g.ellipse(0.5, 0, 7, 6, 0, 0, TAU);
      g.fill();
    }, floor),
  );
}

// ------------------------------------------------------------------ the chuck wagon

/** The wagon's side view (only ever its shadow), about the middle of its bed, wheels on y = 0. */
export function drawWagonSide(c: Ctx, need: number, floor = NEAR) {
  put(
    c,
    pic('wagon-side', tierFor(need, floor), [-92, -130, 310, 132], (g) => {
      g.fillStyle = CATTLE.silhouette;
      wagonSide(g);
    }, floor),
  );
}

/** The wagon from above, heading +x: its canvas cover bright on the sun's side. */
export function drawWagonTop(c: Ctx, toSun: number, need: number, floor = NEAR) {
  const b = turnOf(toSun);
  put(
    c,
    pic(`wagon-${b}`, tierFor(need, floor), [-90, -38, 308, 76], (g) => {
      wagonTop(g, '#f1e2c4', '#5a3322', '#2b1620');
      // the sun on the cover's near side, its own shade on the far one
      const lx = Math.cos((b / TURNS) * TAU);
      const ly = Math.sin((b / TURNS) * TAU);
      g.save();
      g.beginPath();
      g.roundRect(-72, -31, 126, 62, 9);
      g.clip();
      const grad = g.createLinearGradient(lx * 34, ly * 34, -lx * 34, -ly * 34);
      grad.addColorStop(0, 'rgba(255,236,190,0.55)');
      grad.addColorStop(0.45, 'rgba(255,220,170,0.1)');
      grad.addColorStop(1, 'rgba(70,24,50,0.5)');
      g.fillStyle = grad;
      g.fillRect(-80, -40, 140, 80);
      g.restore();
    }, floor),
  );
}

// ------------------------------------------------------------------ dust, seen from above

const PUFFS = 4;
const PUFF_PX = 144;
const puffSets = new Map<string, HTMLCanvasElement[]>();
/**
 * A billow of dust from above, lit by the low sun: bright on the side the light comes from,
 * dull on the other. Drawn about (x, y) with radius `r`; `v` picks one of a few shapes.
 * `bearing` is the way to the sun on the ground.
 */
export function drawPuff(c: Ctx, v: number, x: number, y: number, r: number, bearing: number) {
  const key = bearing.toFixed(3);
  let cvs = puffSets.get(key);
  if (!cvs) {
    cvs = [];
    const lx = Math.cos(bearing);
    const ly = -Math.sin(bearing);
    for (let n = 0; n < PUFFS; n++) {
      const [cv, g] = offscreen(PUFF_PX, PUFF_PX);
      const rand = prng(300 + n * 17);
      const R = PUFF_PX / 2;
      for (let i = 0; i < 11; i++) {
        const a = rand() * TAU;
        const d = rand() ** 0.7 * R * 0.46;
        const px = R + Math.cos(a) * d;
        const py = R + Math.sin(a) * d;
        const pr = R * (0.3 + rand() * 0.24);
        // how far this lump is towards the sun, -1..1
        const lit = (Math.cos(a) * lx + Math.sin(a) * ly) * (d / (R * 0.46));
        const t = 0.5 + 0.5 * lit;
        const rgb = `${Math.round(188 + 67 * t)},${Math.round(116 + 112 * t)},${Math.round(86 + 96 * t)}`;
        const rg = g.createRadialGradient(px, py, 0, px, py, pr);
        rg.addColorStop(0, `rgba(${rgb},0.5)`);
        rg.addColorStop(0.55, `rgba(${rgb},0.22)`);
        rg.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = rg;
        g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      cvs.push(cv);
    }
    puffSets.set(key, cvs);
  }
  c.drawImage(cvs[v % PUFFS], x - r, y - r, r * 2, r * 2);
}
