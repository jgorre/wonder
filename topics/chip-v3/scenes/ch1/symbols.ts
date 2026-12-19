/**
 * Chapter 1's symbols: the few simple shapes that stand for a place or a thing. Each is drawn
 * around its own origin at its own natural size; a shot places it with a transform.
 *
 * `px` is how many stage units one unit of the symbol covers right now, so a hairline can
 * stay a hairline however far the camera has zoomed.
 */
import { clamp, rgba, rr, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, shade } from '../../../../src/engine/house';
import { CHIP } from '../../look';

// ---------------------------------------------------------------- the building

/** A vast, low building: one long slab, a row of slits of light. Origin: the middle of its base. */
export const BUILDING = { w: 880, h: 120, slits: 24, pitch: 34, slitW: 10, slitTop: -84, slitH: 46 };
export const slitX = (i: number) => (i - (BUILDING.slits - 1) / 2) * BUILDING.pitch;

export function building(c: Ctx, px: number, lit: (i: number) => number, a = 1) {
  const B = BUILDING;
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  let sum = 0;
  for (let i = 0; i < B.slits; i++) sum += lit(i);
  const mean = sum / B.slits;
  // the light it spills on the ground in front of it
  haze(c, 0, 12, 520, 36, CHIP.violet, 0.34 * mean);
  haze(c, 0, 5, 400, 12, CHIP.pale, 0.3 * mean);
  // the slab
  const body = c.createLinearGradient(0, -B.h, 0, 0);
  body.addColorStop(0, '#24236F');
  body.addColorStop(0.45, '#191858');
  body.addColorStop(1, '#111043');
  c.fillStyle = body;
  rr(c, -B.w / 2, -B.h, B.w, B.h, 5);
  c.fill();
  // machines on the roof, and the roof's edge catching the light
  c.fillStyle = '#1C1B5E';
  for (let i = 0; i < 5; i++) {
    rr(c, (i - 2) * 150 - 30, -B.h - 12, 60, 14, 2.5);
    c.fill();
  }
  const edge = c.createLinearGradient(-B.w / 2, 0, B.w / 2, 0);
  edge.addColorStop(0, rgba(CHIP.pale, 0.1));
  edge.addColorStop(0.5, rgba(CHIP.pale, 0.75));
  edge.addColorStop(1, rgba(CHIP.pale, 0.1));
  c.strokeStyle = edge;
  c.lineWidth = Math.max(1.2, 1.2 / px);
  c.beginPath();
  c.moveTo(-B.w / 2 + 5, -B.h);
  c.lineTo(B.w / 2 - 5, -B.h);
  c.stroke();
  // lights inside
  for (let i = 0; i < B.slits; i++) {
    const v = clamp(lit(i));
    const x = slitX(i);
    c.fillStyle = '#0A0A2E';
    rr(c, x - B.slitW / 2, B.slitTop, B.slitW, B.slitH, 3);
    c.fill();
    if (v <= 0) continue;
    const fill = c.createLinearGradient(0, B.slitTop, 0, B.slitTop + B.slitH);
    fill.addColorStop(0, rgba('#F1F0FF', v));
    fill.addColorStop(1, rgba('#A99FFF', v));
    c.fillStyle = fill;
    c.fill();
    glow(c, x, B.slitTop + B.slitH / 2, 46, CHIP.violet, 0.42 * v);
  }
  c.restore();
}

// ---------------------------------------------------------------- the chip

/** How large the chip is drawn when it has the frame to itself. */
export const CHIP_SIZE = 340;
/** The die is this share of the package's width. */
export const DIE = 0.56;

/**
 * The chip, seen straight on: a dark package with one die, lit from within. Origin: its middle.
 * `lit` is how brightly the die burns (1 is its resting glow); `detail` fades the fine lines in,
 * for when it is too small to carry them.
 */
export function chip(c: Ctx, size: number, px: number, lit = 1, detail = 1) {
  const h = size / 2;
  const hair = Math.max(1.1 / px, size * 0.004);
  // the light it throws around itself, and the dark it stands on
  haze(c, 0, 0, size * 1.1, size * 1.1, CHIP.violet, 0.22 * lit);
  shade(c, 0, size * 0.03, size * 0.72, size * 0.72, CHIP.bg0, 0.75);
  // the package
  const body = c.createLinearGradient(0, -h, 0, h);
  body.addColorStop(0, '#34329A');
  body.addColorStop(0.5, '#232278');
  body.addColorStop(1, '#19185A');
  c.fillStyle = body;
  rr(c, -h, -h, size, size, size * 0.075);
  c.fill();
  const rim = c.createLinearGradient(0, -h, 0, h);
  rim.addColorStop(0, rgba(CHIP.pale, 0.8));
  rim.addColorStop(0.5, rgba(CHIP.line, 0.35));
  rim.addColorStop(1, rgba(CHIP.line, 0.15));
  c.strokeStyle = rim;
  c.lineWidth = hair;
  c.stroke();
  if (detail > 0.01) {
    // a fine frame set into the lid, and a mark in one corner
    c.strokeStyle = rgba(CHIP.pale, 0.16 * detail);
    c.lineWidth = hair * 0.8;
    rr(c, -h * 0.84, -h * 0.84, size * 0.84, size * 0.84, size * 0.035);
    c.stroke();
    c.fillStyle = rgba(CHIP.pale, 0.4 * detail);
    c.beginPath();
    c.arc(-h * 0.7, -h * 0.7, size * 0.012, 0, Math.PI * 2);
    c.fill();
  }
  // the die: dark silicon, and the light inside it
  const d = size * DIE;
  c.fillStyle = '#211F6E';
  rr(c, -d / 2, -d / 2, d, d, size * 0.012);
  c.fill();
  const v = clamp(lit);
  const core = c.createRadialGradient(0, 0, 0, 0, 0, d * 0.75);
  core.addColorStop(0, rgba('#9D94FF', v));
  core.addColorStop(0.45, rgba('#6E62E6', v));
  core.addColorStop(1, rgba('#3F37B4', v));
  c.fillStyle = core;
  c.fill();
  if (detail > 0.01) {
    c.strokeStyle = rgba('#1B1766', 0.42 * detail);
    c.lineWidth = hair * 0.8;
    c.beginPath();
    for (let n = 1; n < 8; n++) {
      const q = -d / 2 + (n * d) / 8;
      c.moveTo(q, -d / 2);
      c.lineTo(q, d / 2);
      c.moveTo(-d / 2, q);
      c.lineTo(d / 2, q);
    }
    c.stroke();
  }
  c.strokeStyle = rgba(CHIP.hot, 0.75 * v);
  c.lineWidth = hair;
  rr(c, -d / 2, -d / 2, d, d, size * 0.012);
  c.stroke();
  // lit from within: the light gets out
  haze(c, 0, 0, d * 0.9, d * 0.9, CHIP.blue, 0.2 * lit);
  haze(c, 0, 0, d * 0.45, d * 0.45, CHIP.pale, 0.14 * lit);
}

// ---------------------------------------------------------------- one computer

/** One computer: a flat tray carrying a few chips. Origin: its middle. */
export const TRAY = { w: 1056, h: 240, chips: 4, pitch: 230, chip: 132 };
export const trayChipX = (i: number) => (i - (TRAY.chips - 1) / 2) * TRAY.pitch;

/** `hot` is the chip the eye should rest on (-1 for none); `work` is how hard the chips are working, 0..1. */
export function tray(c: Ctx, px: number, hot: number, work: (i: number) => number, detail = 1, all = 0) {
  const T = TRAY;
  const hair = Math.max(1.1 / px, 0.8);
  shade(c, 0, 8, T.w * 0.6, T.h * 0.95, CHIP.bg0, 0.7);
  const body = c.createLinearGradient(0, -T.h / 2, 0, T.h / 2);
  body.addColorStop(0, '#242370');
  body.addColorStop(1, '#141348');
  c.fillStyle = body;
  rr(c, -T.w / 2, -T.h / 2, T.w, T.h, 16);
  c.fill();
  const rim = c.createLinearGradient(0, -T.h / 2, 0, T.h / 2);
  rim.addColorStop(0, rgba(CHIP.pale, 0.6));
  rim.addColorStop(1, rgba(CHIP.line, 0.14));
  c.strokeStyle = rim;
  c.lineWidth = hair;
  c.stroke();
  for (let i = 0; i < T.chips; i++) {
    c.save();
    c.translate(trayChipX(i), 0);
    // (`all`: every chip is working, not only the one the eye rests on)
    chip(c, T.chip, px, (i === hot ? 1 : 0.5 + 0.34 * all) * (0.75 + 0.25 * work(i)), detail);
    c.restore();
  }
}

// ---------------------------------------------------------------- the rack

/** A rack: a tall cabinet of computers, one above the other. Origin: its middle. */
export const RACK = { w: 200, h: 460, trays: 8, pitch: 53, tray: 176, trayH: 40 };
export const rackTrayY = (i: number) => (i - (RACK.trays - 1) / 2) * RACK.pitch;

/**
 * `hot` is the tray the eye should rest on (-1 for none), or a function giving how hot each
 * tray is, 0..1, for when more than one is working.
 */
export function rack(c: Ctx, px: number, hot: number | ((i: number) => number), detail = 1) {
  const R = RACK;
  const hair = Math.max(1.1 / px, 0.6);
  const heat = typeof hot === 'number' ? (i: number) => (i === hot ? 1 : 0) : hot;
  shade(c, 0, 8, R.w * 0.95, R.h * 0.62, CHIP.bg0, 0.7);
  const body = c.createLinearGradient(0, -R.h / 2, 0, R.h / 2);
  body.addColorStop(0, '#222169');
  body.addColorStop(1, '#121145');
  c.fillStyle = body;
  rr(c, -R.w / 2, -R.h / 2, R.w, R.h, 12);
  c.fill();
  const rim = c.createLinearGradient(0, -R.h / 2, 0, R.h / 2);
  rim.addColorStop(0, rgba(CHIP.pale, 0.7));
  rim.addColorStop(0.4, rgba(CHIP.line, 0.3));
  rim.addColorStop(1, rgba(CHIP.line, 0.12));
  c.strokeStyle = rim;
  c.lineWidth = hair;
  c.stroke();
  const s = R.tray / TRAY.w;
  const side = TRAY.chip * s * DIE * (detail > 0.5 ? 1 : 1.3);
  for (let i = 0; i < R.trays; i++) {
    const v = clamp(heat(i));
    const y = rackTrayY(i);
    const bright = 0.55 + 0.45 * v;
    c.fillStyle = '#1F1E66';
    rr(c, -R.tray / 2, y - R.trayH / 2, R.tray, R.trayH, 3.5);
    c.fill();
    if (v > 0) {
      c.fillStyle = rgba('#2A2982', v);
      c.fill();
    }
    c.strokeStyle = rgba(CHIP.pale, 0.3 * bright);
    c.lineWidth = hair * 0.8;
    c.stroke();
    // its chips: four small lights
    for (let k = 0; k < TRAY.chips; k++) {
      const x = trayChipX(k) * s;
      c.fillStyle = rgba('#8F86F0', 0.9 * bright);
      rr(c, x - side / 2, y - side / 2, side, side, 1.2);
      c.fill();
      if (v > 0) {
        c.fillStyle = rgba('#E4E0FF', 0.9 * v);
        c.fill();
      }
      glow(c, x, y, 22, CHIP.violet, 0.4 * bright);
    }
  }
}

// ---------------------------------------------------------------- row after row

/** Inside the building: row after row of racks. Origin: the middle of the hall. */
export const ROWS = { rows: 4, cols: 17, pitchX: 50, pitchY: 118, rack: 40 };
export const rowsAt = (row: number, col: number): [number, number] => [(col - (ROWS.cols - 1) / 2) * ROWS.pitchX, (row - (ROWS.rows - 1) / 2) * ROWS.pitchY];

/** `hot` is the rack the eye should rest on; `seen(row, col)` is how far each rack has appeared, 0..1. */
export function rows(c: Ctx, px: number, hot: [number, number], seen: (row: number, col: number) => number = () => 1) {
  const s = ROWS.rack / RACK.w;
  const hair = Math.max(1 / px, 0.5);
  for (let row = 0; row < ROWS.rows; row++) {
    // the floor each row stands on: a hairline that is lost towards its ends
    const [, y] = rowsAt(row, 0);
    const fy = y + (RACK.h * s) / 2 + 7;
    const floor = c.createLinearGradient(-520, 0, 520, 0);
    floor.addColorStop(0, rgba(CHIP.line, 0));
    floor.addColorStop(0.5, rgba(CHIP.line, 0.4));
    floor.addColorStop(1, rgba(CHIP.line, 0));
    c.strokeStyle = floor;
    c.lineWidth = hair;
    c.beginPath();
    c.moveTo(-520, fy);
    c.lineTo(520, fy);
    c.stroke();
    for (let col = 0; col < ROWS.cols; col++) {
      const v = clamp(seen(row, col));
      if (v <= 0) continue;
      const [x] = rowsAt(row, col);
      const isHot = row === hot[0] && col === hot[1];
      // the light is on one rack: the others step back, the further the dimmer
      const [hx, hy] = rowsAt(...hot);
      const near = Math.exp(-(((x - hx) / 420) ** 2 + ((y - hy) / 260) ** 2));
      c.save();
      c.globalAlpha *= v * (0.42 + 0.58 * near);
      const w = RACK.w * s;
      const h = RACK.h * s;
      const body = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      body.addColorStop(0, isHot ? '#2A2982' : '#1D1C60');
      body.addColorStop(1, isHot ? '#17164F' : '#111040');
      c.fillStyle = body;
      rr(c, x - w / 2, y - h / 2, w, h, 2.6);
      c.fill();
      c.strokeStyle = rgba(CHIP.pale, isHot ? 0.8 : 0.3);
      c.lineWidth = hair;
      c.stroke();
      // its computers: eight small lines of light
      // (from far off the lines are finer than a pixel and would shimmer: there, one soft block of their light)
      const fine = clamp((px - 0.35) / 0.4);
      const tone = isHot ? '#E6E2FF' : '#8F86F0';
      const lw = RACK.tray * s - 6;
      if (fine < 1) {
        c.fillStyle = rgba(tone, (isHot ? 0.6 : 0.28) * (1 - fine));
        c.fillRect(x - lw / 2, y + rackTrayY(0) * s - 1.6, lw, (rackTrayY(RACK.trays - 1) - rackTrayY(0)) * s + 3.2);
      }
      if (fine > 0) {
        c.fillStyle = rgba(tone, (isHot ? 0.95 : 0.6) * fine);
        for (let i = 0; i < RACK.trays; i++) c.fillRect(x - lw / 2, y + rackTrayY(i) * s - 1.6, lw, 3.2);
      }
      if (isHot) glow(c, x, y, 120, CHIP.violet, 0.6);
      c.restore();
    }
  }
}

// ---------------------------------------------------------------- the chip, turned in the hand

/** The chip is a thin slab: this is its thickness as a share of its width. */
const THICK = 0.055;

/**
 * Run `face` with the chip's front face as the drawing surface, the chip turned by `yaw`
 * (about its upright axis) and `pitch` (tipped back), seen from straight ahead with no
 * perspective. The slab's edge is drawn first, so the face sits on it.
 */
export function turned(c: Ctx, size: number, yaw: number, pitch: number, face: () => void) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const th = size * THICK;
  const at = (z: number, draw: () => void) => {
    c.save();
    c.transform(cy, sy * sp, 0, cp, z * sy, -z * cy * sp);
    draw();
    c.restore();
  };
  if (Math.abs(sy) > 0.004 || Math.abs(sp) > 0.004) {
    // the edge: the same outline, stepped back through the slab's thickness. It catches the light as it turns.
    const lit = clamp(Math.abs(sy) * 1.5 + sp * 1.2);
    const N = Math.max(2, Math.ceil(th * (Math.abs(sy) + Math.abs(sp)) * 1.5));
    for (let i = 0; i < N; i++) {
      const u = i / N;
      at(-th / 2 + th * u, () => {
        c.fillStyle = `rgb(${Math.round(20 + 70 * lit * u)},${Math.round(19 + 64 * lit * u)},${Math.round(70 + 120 * lit * u)})`;
        rr(c, -size / 2, -size / 2, size, size, size * 0.075);
        c.fill();
      });
    }
  }
  at(th / 2, face);
}

/** The switches: a fine lattice of points across the die. */
const SWITCHES = (() => {
  const N = 46;
  const rand = (() => {
    let a = 14;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const pts: number[] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N - 0.5;
      const y = (j + 0.5) / N - 0.5;
      // where it is (as a share of the die), how far from the middle, how fast it flicks, and where in its beat it starts
      pts.push(x, y, Math.hypot(x, y) / 0.707, 1.4 + rand() * 4.2, rand() * 6.283);
    }
  return { pts: new Float32Array(pts), n: N * N, N };
})();
const SWITCH_LEVELS = 4;

/**
 * Billions of tiny switches, flicking on and off: a lattice of points over the die, each on
 * its own beat, with slow waves of work rolling across them. `amount` brings them in from the
 * middle outwards; `clock` is the film's clock, so they never skip a beat across a cut.
 * `busy` (0..1) is how hard they are working: more of them lit at once.
 */
export function switches(c: Ctx, size: number, clock: number, amount: number, busy = 0.5) {
  if (amount <= 0.003) return;
  const d = size * DIE;
  const P = SWITCHES.pts;
  const side = Math.max(1.3, (d / SWITCHES.N) * 0.46);
  const paths: Path2D[] = Array.from({ length: SWITCH_LEVELS }, () => new Path2D());
  for (let i = 0; i < SWITCHES.n; i++) {
    const since = amount * 1.6 - P[i * 5 + 2];
    if (since <= 0) continue;
    const x = P[i * 5] * d;
    const y = P[i * 5 + 1] * d;
    // on or off, on its own beat; a soft edge so a switch fades rather than snaps
    const beat = Math.sin(clock * P[i * 5 + 3] + P[i * 5 + 4]);
    const wave = Math.sin((x * 0.86 + y * 0.5) / (size * 0.11) - clock * 2.1);
    const v = clamp((beat + wave * 0.9 - 0.75 + busy * 1.3) * 1.6) * Math.min(1, since / 0.35);
    if (v < 0.06) continue;
    const level = Math.min(SWITCH_LEVELS - 1, Math.floor(v * SWITCH_LEVELS));
    paths[level].rect(x - side / 2, y - side / 2, side, side);
  }
  c.save();
  paths.forEach((path, level) => {
    const u = (level + 1) / SWITCH_LEVELS;
    c.fillStyle = rgba(level === SWITCH_LEVELS - 1 ? '#FFFFFF' : '#DCE3FF', 0.25 + 0.75 * u);
    c.fill(path);
  });
  c.restore();
}
