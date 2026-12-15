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
import { horseTopBody, riderSide, steerSide, steerSideRim, steerTopBody, steerTopHead, steerTopHorns, topTail } from './anatomy';

/** Pixels per world unit a picture may be kept at. */
const TIERS = [0.4, 0.8, 1.3, 2.1];
const tierFor = (need: number) => TIERS.find((q) => q >= need * 0.86) ?? TIERS[TIERS.length - 1];

/**
 * Rehearsing: while `fn` runs, every picture asked for is painted at every size it could be
 * wanted at, not only the one asked for. A shot runs its painter through this once, on a
 * scrap of canvas, before it plays, so that no frame of the film has to stop and paint a
 * picture it is meeting for the first time (see `rehearseHerd` in render.ts).
 */
let rehearsing = false;
export function rehearse(fn: () => void) {
  rehearsing = true;
  try {
    fn();
  } finally {
    rehearsing = false;
  }
}
/** The sizes a rehearsal paints: all the herd is ever drawn at. */
const REHEARSED = TIERS.filter((q) => q <= 1.3);

// ------------------------------------------------------------------ side-on: a stride as a sheet

export const PHASES = 48;
const COLS = 12;
const PAD = 2;

export type Kind = 'steer' | 'rider';
/** The two builds of steer the sheets hold: horn length and how the head is carried. */
export const SIDE_VARIANTS = [
  { horn: 0.92, head: 0.03 },
  { horn: 1.2, head: 0.15 },
];
const SIDE = {
  steer: { x: -56, y: -110, w: 152, h: 118, variants: SIDE_VARIANTS.length },
  rider: { x: -60, y: -142, w: 138, h: 150, variants: 1 },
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
      const pose = kind === 'steer' ? { phase: p / PHASES, ...SIDE_VARIANTS[v] } : { phase: p / PHASES };
      g.setTransform(q, 0, 0, q, ox, oy);
      g.fillStyle = CATTLE.silhouette;
      if (kind === 'steer') steerSide(g, pose);
      else riderSide(g, pose);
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
export function drawSide(c: Ctx, kind: Kind, variant: number, phase: number, need: number, rim = false) {
  const s = sheet(kind, tierFor(need));
  const cv = rim ? s.rim : s.plain;
  if (!cv) return;
  const box = SIDE[kind];
  const p = Math.floor((phase - Math.floor(phase)) * PHASES + 0.5) % PHASES;
  const row = (variant % box.variants) * (PHASES / COLS) + Math.floor(p / COLS);
  c.drawImage(cv, (p % COLS) * s.cw, row * s.ch, s.cw, s.ch, box.x - PAD / s.q, box.y - PAD / s.q, s.cw / s.q, s.ch / s.q);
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
export const COATS = ['#4a2a1c', '#2b1a1a', '#6a3a22', '#3a2218', '#5a301e'];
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
function pic(key: string, q: number, box: [number, number, number, number], draw: (g: Ctx) => void): Pic {
  if (rehearsing) for (const other of REHEARSED) if (!pics.has(`${key}@${other}`)) paintPic(key, other, box, draw);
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
  const H = HIDES[hide % HIDES.length];
  put(
    c,
    pic(`back-${hide}-${b}-${lit ? 1 : 0}`, tierFor(need), [-46, -22, 84, 44], (g) => {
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
    }),
  );
}

/** Horn lengths the pictures are kept for. */
const HORNS = [0.86, 1.02, 1.2];
/** A steer's neck, head and horns from above, about the neck's own origin. */
export function drawHead(c: Ctx, hide: number, horn: number, lit: boolean, need: number) {
  const hb = Math.max(0, Math.min(2, Math.round((horn - 0.86) / 0.17)));
  const H = HIDES[hide % HIDES.length];
  put(
    c,
    pic(`head-${hide}-${hb}-${lit ? 1 : 0}`, tierFor(need), [-4, -58, 40, 116], (g) => {
      g.fillStyle = H.base;
      steerTopHead(g);
      g.fillStyle = lit ? 'rgba(255,214,150,0.5)' : 'rgba(255,214,150,0.16)';
      steerTopHead(g);
      g.fillStyle = CATTLE.bone;
      steerTopHorns(g, HORNS[hb]);
    }),
  );
}

/** A tail from above, about its root, trailing -x. */
export function drawTail(c: Ctx, color: string, need: number, length = 17) {
  put(
    c,
    pic(`tail-${color}-${length}`, tierFor(need), [-length - 1, -4, length + 2, 8], (g) => {
      g.fillStyle = color;
      topTail(g, length, length > 20 ? 2.4 : 1.4);
      g.fillStyle = 'rgba(30,10,30,0.3)';
      topTail(g, length, length > 20 ? 2.4 : 1.4);
    }),
  );
}

/** A horse's back from above, heading +x. */
export function drawHorse(c: Ctx, coat: number, toSun: number, need: number) {
  const b = turnOf(toSun);
  const color = COATS[coat % COATS.length];
  put(
    c,
    pic(`horse-${coat}-${b}`, tierFor(need), [-48, -15, 116, 30], (g) => {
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
    }),
  );
}

/** The rider from above: shoulders, then the hat. Drawn about the saddle. */
export function drawHat(c: Ctx, need: number) {
  put(
    c,
    pic('hat', tierFor(need), [-15, -16, 30, 32], (g) => {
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
    }),
  );
}
