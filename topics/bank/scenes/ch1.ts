import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, ask, cached, MONO, offscreen, said, shotWith, type Frame, BALANCE, bead, beam, bankHouse, bankTall, camera, caps, circle, clamp, curveTo, ease, cyc, env, fade, figure, figures, finish, FLOOR, G, glow, haze, lerp, lit, mirror, night, noise, note, numberAt, onCurve, phone, promise, rgba, rise, rr, SANS, seg, shot, speck, stream, streak, TAU, turned, wander, type Ctx } from '../look';

/** 1.1: where the phone hangs. */
const PH = { x: 800, y: 306, h: 468 };

/** The paycheck on its way: a small plate of light with its name on it. */
function paycheck(c: Ctx, x: number, y: number, a: number) {
  fade(c, a, () => {
    glow(c, x, y, 130, G.emerald, 0.55);
    glow(c, x, y, 60, G.jade, 0.35);
    const [w, h] = [176, 50];
    const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, '#E9FFF6');
    g.addColorStop(1, '#9DF5D2');
    c.fillStyle = g;
    rr(c, x - w / 2, y - h / 2, w, h, 12);
    c.fill();
    caps(c, 'paycheck', x, y + 1, { size: 17, col: '#04261B', weight: 700 });
  });
}

// ---------------------------------------------------------------- 1.2: the vault

const V = { x: 800, y: 296, r: 190, frame: 238, thick: 50 };

/** Machined steel: a disc (or a ring, from r0) whose sheen runs round it like a turned face. */
function steel(c: Ctx, x: number, y: number, r: number, r0 = 0, phase = 0, bright = 1) {
  const g = c.createConicGradient(phase, x, y);
  const tones = ['#0B1915', '#2B5A4A', '#0A1512', '#193A30', '#071210', '#3A7A64', '#0A1613', '#1D4337', '#081411', '#2F6653', '#0B1915'];
  tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone));
  c.save();
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (r0 > 0) c.arc(x, y, r0, 0, TAU, true);
  c.fill('evenodd');
  if (bright < 1) {
    c.fillStyle = `rgba(1,6,5,${1 - bright})`;
    c.fill('evenodd');
  }
  c.restore();
}

/** The face of the door that looks out at us: grooves, bolts, the bars that lock it and the wheel that draws them. */
function doorFace(c: Ctx, wheel: number, drawn: number, glint: number) {
  const { x, y, r } = V;
  steel(c, x, y, r, 0, 0.6);
  // the grooves turned into it
  for (const [gr, w] of [[r - 3, 3], [r * 0.86, 2], [r * 0.6, 1.5]] as const) {
    c.strokeStyle = 'rgba(0,5,4,0.75)';
    c.lineWidth = w;
    circle(c, x, y, gr);
    c.stroke();
    c.strokeStyle = rgba(G.mint, 0.22);
    c.lineWidth = 1;
    circle(c, x, y, gr - w);
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.26;
    const [bx, by] = [x + Math.cos(a) * r * 0.73, y + Math.sin(a) * r * 0.73];
    c.fillStyle = '#06100D';
    circle(c, bx, by, 6.5);
    c.fill();
    c.fillStyle = rgba(G.mint, 0.5);
    circle(c, bx - 1.5, by - 1.8, 2);
    c.fill();
  }
  // the bars: four bolts of steel that reach into the frame, drawn back as the wheel turns
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const reach = lerp(r + 14, r * 0.74, drawn);
    const bar = c.createLinearGradient(0, -9, 0, 9);
    bar.addColorStop(0, '#5FBFA0');
    bar.addColorStop(0.35, '#1C4337');
    bar.addColorStop(1, '#050D0B');
    c.fillStyle = bar;
    rr(c, 40, -9, reach - 40, 18, 4);
    c.fill();
    c.restore();
  }
  // the wheel
  c.save();
  c.translate(x, y);
  steel(c, 0, 0, 50, 0, wheel * 0.5 + 1, 1);
  c.strokeStyle = 'rgba(0,5,4,0.8)';
  c.lineWidth = 2;
  circle(c, 0, 0, 50);
  c.stroke();
  c.rotate(wheel);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    c.save();
    c.rotate(a);
    const sp = c.createLinearGradient(0, -6, 0, 6);
    sp.addColorStop(0, '#9DF2D2');
    sp.addColorStop(0.4, '#2A6452');
    sp.addColorStop(1, '#06120F');
    c.fillStyle = sp;
    rr(c, 18, -6, 76, 12, 6);
    c.fill();
    c.fillStyle = '#0C1F1A';
    circle(c, 96, 0, 13);
    c.fill();
    const knob = c.createRadialGradient(92, -4, 1, 96, 0, 13);
    knob.addColorStop(0, '#C9FFE9');
    knob.addColorStop(0.5, '#2E7560');
    knob.addColorStop(1, '#071512');
    c.fillStyle = knob;
    circle(c, 96, 0, 11);
    c.fill();
    c.restore();
  }
  c.restore();
  c.strokeStyle = '#0A1A16';
  c.lineWidth = 11;
  circle(c, x, y, 82);
  c.stroke();
  const ring = c.createLinearGradient(x - 82, y - 82, x + 82, y + 82);
  ring.addColorStop(0, '#D6FFEE');
  ring.addColorStop(0.3, '#3C8A72');
  ring.addColorStop(0.6, '#0A1F1A');
  ring.addColorStop(1, '#2A6A57');
  c.strokeStyle = ring;
  c.lineWidth = 7;
  circle(c, x, y, 82);
  c.stroke();
  const hub = c.createRadialGradient(x - 8, y - 10, 2, x, y, 26);
  hub.addColorStop(0, '#D6FFEE');
  hub.addColorStop(0.45, '#2E7560');
  hub.addColorStop(1, '#06120F');
  c.fillStyle = hub;
  circle(c, x, y, 24);
  c.fill();
  // one long glint, lying across the face
  lit(c, () => {
    c.save();
    circle(c, x, y, r);
    c.clip();
    const g = c.createLinearGradient(x - r, y - r, x + r * 0.4, y + r * 0.6);
    g.addColorStop(0, rgba(G.pale, 0.2 * glint));
    g.addColorStop(0.5, rgba(G.jade, 0.05 * glint));
    g.addColorStop(1, rgba(G.jade, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  });
}

/** The door, swung `open` radians on its hinge at the left: its two faces and the thick edge between them. */
function door(c: Ctx, open: number, wheel: number, drawn: number) {
  const { x, y, r, thick } = V;
  const hinge = x - r - 6;
  const [co, si] = [Math.cos(open), Math.sin(open)];
  // from the face further from us to the nearer one
  const outerNear = co > 0;
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const u = outerNear ? 1 - i / n : i / n; // 0 the outer face, 1 the inner
    const cx = hinge + (r + 6) * co + thick * si * u;
    const last = i === n;
    c.save();
    c.translate(cx, y);
    c.scale(Math.max(0.012, Math.abs(co)), 1);
    c.translate(-x, -y);
    if (last && outerNear) doorFace(c, wheel, drawn, 1);
    else if (last) {
      steel(c, x, y, r, 0, 2.2, 0.8);
      for (const gr of [r - 4, r * 0.8, r * 0.3]) {
        c.strokeStyle = rgba(G.mint, 0.25);
        c.lineWidth = 2;
        circle(c, x, y, gr);
        c.stroke();
      }
    } else {
      c.fillStyle = i % 4 === 0 ? '#1A3D32' : '#0A1814';
      circle(c, x, y, r);
      c.fill();
    }
    c.restore();
  }
  // the lit edge of whichever face is turned to us
  lit(c, () => {
    const cx = hinge + (r + 6) * co + (outerNear ? 0 : thick * si);
    c.strokeStyle = rgba(G.mint, 0.5);
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cx, y, Math.max(0.5, r * Math.abs(co)), r, 0, 0, TAU);
    c.stroke();
  });
}

/** The room behind the door: round, deep, lit from above, and empty. */
function chamber(c: Ctx, t: number, lamp: number) {
  const { x, y, r } = V;
  c.save();
  circle(c, x, y, r + 8);
  c.clip();
  c.fillStyle = '#000302';
  c.fillRect(x - r - 10, y - r - 10, r * 2 + 20, r * 2 + 20);
  // its walls, ring behind ring, going back
  for (let k = 0; k < 7; k++) {
    const u = k / 6;
    const rk = (r + 8) * (1 - u * 0.56);
    const cy = y + u * 26;
    const wall = c.createRadialGradient(x, cy - rk * 0.5, rk * 0.2, x, cy, rk);
    wall.addColorStop(0, rgba(G.forest, 0.42 * lamp * (1 - u * 0.5)));
    wall.addColorStop(1, 'rgba(0,4,3,0.9)');
    c.fillStyle = wall;
    circle(c, x, cy, rk);
    c.fill();
    c.strokeStyle = rgba(G.jade, (0.26 - u * 0.16) * lamp);
    c.lineWidth = 1.2;
    circle(c, x, cy, rk);
    c.stroke();
  }
  // the floor in there, and the lamp's light lying on it
  const fy = y + 118;
  c.fillStyle = 'rgba(1,10,8,0.9)';
  c.fillRect(x - r, fy, r * 2, r);
  haze(c, x, fy + 14, 190, 34, G.emerald, 0.6 * lamp);
  lit(c, () => {
    c.fillStyle = rgba(G.mint, 0.26 * lamp);
    c.fillRect(x - 150, fy - 0.5, 300, 1);
    const cone = c.createLinearGradient(0, y - r, 0, fy);
    cone.addColorStop(0, rgba(G.mint, 0.2 * lamp));
    cone.addColorStop(1, rgba(G.jade, 0.02 * lamp));
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(x - 18, y - r);
    c.lineTo(x + 18, y - r);
    c.lineTo(x + 150, fy);
    c.lineTo(x - 150, fy);
    c.fill();
    for (let n = 0; n < 16; n++) {
      const px = x + (noise(n) - 0.5) * 250 + Math.sin(t * 0.3 + n) * 9;
      const py = y - 150 + ((noise(n + 30) * 260 + t * (5 + noise(n + 60) * 7)) % 260);
      speck(c, px, py, 0.9 + noise(n + 90), 0.3 * lamp * env(((py - (y - 150)) / 260), 0.2), false);
    }
  });
  c.restore();
}

/** The wall the vault is set in, and the heavy ring that holds the door. */
function vaultWall(c: Ctx, a: number) {
  const { x, y, frame } = V;
  fade(c, a, () => {
    const [wx, wy, ww] = [x - 330, 14, 660];
    const wall = c.createLinearGradient(wx, 0, wx + ww, 0);
    wall.addColorStop(0, '#0A1A15');
    wall.addColorStop(0.5, '#06100D');
    wall.addColorStop(1, '#030807');
    c.fillStyle = wall;
    c.beginPath();
    c.roundRect(wx, wy, ww, FLOOR - wy, [26, 26, 0, 0]);
    c.arc(x, y, V.r + 6, 0, TAU, true);
    c.fill('evenodd');
    // seams, and the light along its top and its near edge
    c.strokeStyle = 'rgba(0,4,3,0.7)';
    c.lineWidth = 2;
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + sx * 290, wy + 30);
      c.lineTo(x + sx * 290, FLOOR);
      c.stroke();
    }
    const edge = c.createLinearGradient(wx, wy, wx + ww, FLOOR);
    edge.addColorStop(0, rgba(G.mint, 0.7));
    edge.addColorStop(0.4, rgba(G.jade, 0.14));
    edge.addColorStop(1, rgba(G.jade, 0.3));
    c.strokeStyle = edge;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(wx, wy, ww, FLOOR - wy + 4, [26, 26, 0, 0]);
    c.stroke();
    // the frame
    steel(c, x, y, frame, V.r + 6, 1.4);
    c.strokeStyle = 'rgba(0,4,3,0.85)';
    c.lineWidth = 4;
    circle(c, x, y, V.r + 7);
    c.stroke();
    const lip = c.createLinearGradient(x - frame, y - frame, x + frame, y + frame);
    lip.addColorStop(0, rgba(G.pale, 0.9));
    lip.addColorStop(0.35, rgba(G.jade, 0.3));
    lip.addColorStop(0.7, rgba(G.jade, 0.08));
    lip.addColorStop(1, rgba(G.jade, 0.45));
    c.strokeStyle = lip;
    c.lineWidth = 2;
    circle(c, x, y, frame);
    c.stroke();
    for (let i = 0; i < 20; i++) {
      const th = (i / 20) * TAU;
      const [bx, by] = [x + Math.cos(th) * (frame - 21), y + Math.sin(th) * (frame - 21)];
      c.fillStyle = '#040B09';
      circle(c, bx, by, 7);
      c.fill();
      const b = c.createRadialGradient(bx - 2, by - 2.5, 0.5, bx, by, 6);
      b.addColorStop(0, '#BFFFE6');
      b.addColorStop(0.5, '#2A6A57');
      b.addColorStop(1, '#06120F');
      c.fillStyle = b;
      circle(c, bx, by, 5.5);
      c.fill();
    }
  });
}

/** Where each note of the pile lies: three stacks, eight deep. */
const PILE = { x: V.x, base: V.y + 116, w: 92, e: 8.5 };
const pileSpot = (i: number): [number, number] => [PILE.x + ((i % 3) - 1) * (PILE.w + 8), PILE.base - 16 - Math.floor(i / 3) * PILE.e];

/** One note lying flat on its stack: its face seen from above, and its edge. */
function flatNote(c: Ctx, x: number, y: number, a: number, top: boolean) {
  fade(c, a, () => {
    const w = PILE.w;
    c.fillStyle = '#A8761F';
    rr(c, x - w / 2, y - 4, w, PILE.e + 9, 3);
    c.fill();
    c.fillStyle = '#F4D488';
    c.fillRect(x - w / 2, y + 5, w, 1.4);
    note(c, x, y - 4, w, { flip: 1.17, glow: top ? 0.3 : 0 });
  });
}

// ---------------------------------------------------------------- 1.4 to 1.7: all the money in a country

/**
 * All the money in a country, as a field of points of light: 100 columns, so each column is one
 * percent. A point is a bead (money, of a kind not yet known), a gold bead (cash) or a numeral
 * (a number in a bank account).
 */
const FIELD = { x: 300, w: 1000, cols: 100, rows: 17 };
/** Where the field sits: small above the slider (1.4, 1.5), then large (1.6, 1.7). */
const SMALL = { y: 84, h: 180 };
const LARGE = { y: 126, h: 344 };
/** The answer: of every hundred columns, this many are cash. */
const CASH = 3;

/** One point of the field, as its shot wants it this frame. */
const cell = { x: 0, y: 0, gold: 0, digit: 0, light: 1, size: 1 };
type Cell = typeof cell;

const fieldSprites = (k: number) =>
  cached(`bank-field2-${Math.round(k * 100)}`, () => {
    // beads (green, gold) and the ten numerals, each in a 32 x 32 box
    const [cv, g] = offscreen(32 * 12 * k, 32 * k);
    g.scale(k, k);
    const beadAt = (n: number, skirt: string, body: string, core: string) => {
      const cx = n * 32 + 16;
      const grad = g.createRadialGradient(cx, 16, 0, cx, 16, 16);
      grad.addColorStop(0, rgba(body, 0.95));
      grad.addColorStop(0.16, rgba(body, 0.8));
      grad.addColorStop(0.3, rgba(skirt, 0.34));
      grad.addColorStop(0.6, rgba(skirt, 0.1));
      grad.addColorStop(1, rgba(skirt, 0));
      g.fillStyle = grad;
      g.fillRect(n * 32, 0, 32, 32);
      g.fillStyle = core;
      g.beginPath();
      g.arc(cx, 16, 2.6, 0, TAU);
      g.fill();
    };
    beadAt(0, G.emerald, G.jade, G.pale);
    beadAt(1, '#B4610C', '#FFB23E', '#FFE7B0');
    g.font = `600 19px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let d = 0; d < 10; d++) {
      const cx = (d + 2) * 32 + 16;
      g.shadowColor = rgba(G.jade, 0.8);
      g.shadowBlur = 3;
      g.fillStyle = G.mint;
      g.fillText(String(d), cx, 17);
      g.shadowBlur = 0;
      g.fillStyle = rgba(G.hot, 0.55);
      g.fillText(String(d), cx, 17);
    }
    return cv;
  });

/** Paint the field. `each` says what every point is this frame, by writing on `cell`. */
function field(c: Ctx, f: Frame, t: number, lay: { y: number; h: number }, each: (q: Cell, col: number, row: number) => void) {
  const pw = FIELD.w / FIELD.cols;
  const ph = lay.h / FIELD.rows;
  const atlas = fieldSprites(f.k);
  const K = f.k * 32;
  // (how large a bead is drawn: it grows with the room it has)
  const s0 = 11 + ph * 0.55;
  c.save();
  const base = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < FIELD.cols; i++)
    for (let j = 0; j < FIELD.rows; j++) {
      const q = cell;
      q.x = FIELD.x + (i + 0.5) * pw;
      q.y = lay.y + (j + 0.5) * ph;
      q.gold = 0;
      q.digit = 0;
      q.light = 1;
      q.size = 1;
      each(q, i, j);
      if (q.light <= 0.012) continue;
      const s = s0 * q.size;
      if (q.gold > 0.01) {
        c.globalAlpha = base * Math.min(1, q.light * q.gold);
        c.drawImage(atlas, K, 0, K, K, q.x - s * 0.62, q.y - s * 0.62, s * 1.24, s * 1.24);
      }
      const green = (1 - q.gold) * q.light;
      if (green <= 0.012) continue;
      if (q.digit < 0.99) {
        c.globalAlpha = base * Math.min(1, green * (1 - q.digit));
        c.drawImage(atlas, 0, 0, K, K, q.x - s / 2, q.y - s / 2, s, s);
      }
      if (q.digit > 0.01) {
        // the numbers in an account are never still for long
        const n = i * 37 + j * 101;
        const d = Math.floor(noise(n + Math.floor(t * (0.12 + noise(n + 5) * 0.5) + noise(n + 3) * 9) * 7) * 10);
        const ds = Math.min(ph * 1.22, 25) * q.size;
        c.globalAlpha = base * Math.min(1, green * q.digit);
        c.drawImage(atlas, (d + 2) * K, 0, K, K, q.x - ds / 2, q.y - ds / 2, ds, ds);
      }
    }
  c.restore();
}

/** A quiet shimmer that runs through the field for ever. */
const shimmer = (i: number, j: number, t: number) => 0.5 + 0.2 * Math.sin(i * 0.21 + j * 0.8 - t * 1.3) + 0.16 * Math.sin(i * 0.063 - j * 0.4 + t * 0.7) + 0.5 * Math.max(0, Math.sin(noise(i * 53 + j * 7) * TAU + t * (0.6 + noise(i + j * 31)))) ** 10;

/** The field's own air: a soft pool of light behind it, and hairlines above and below. */
function fieldAir(c: Ctx, lay: { y: number; h: number }, a = 1, goldTo = 0) {
  fade(c, a, () => {
    haze(c, 800, lay.y + lay.h / 2, 760, lay.h * 1.5, G.forest, 0.5);
    if (goldTo > 0) {
      // under the gold the air is dark, so that gold stays gold
      const gw = (FIELD.w * goldTo) / 100;
      const g = c.createLinearGradient(FIELD.x - 30, 0, FIELD.x + gw + 30, 0);
      g.addColorStop(0, 'rgba(8,5,1,0)');
      g.addColorStop(Math.min(0.45, 30 / (gw + 60)), 'rgba(8,5,1,0.82)');
      g.addColorStop(Math.max(0.55, 1 - 30 / (gw + 60)), 'rgba(8,5,1,0.82)');
      g.addColorStop(1, 'rgba(8,5,1,0)');
      c.fillStyle = g;
      c.fillRect(FIELD.x - 30, lay.y - 10, gw + 60, lay.h + 20);
      haze(c, FIELD.x + gw / 2, lay.y + lay.h / 2, 50 + gw * 0.7, lay.h * 0.8, G.goldDeep, 0.4);
    }
    lit(c, () => {
      for (const y of [lay.y - 12, lay.y + lay.h + 12]) {
        const g = c.createLinearGradient(FIELD.x - 40, 0, FIELD.x + FIELD.w + 40, 0);
        g.addColorStop(0, rgba(G.jade, 0));
        g.addColorStop(0.08, rgba(G.jade, 0.4));
        g.addColorStop(0.92, rgba(G.jade, 0.4));
        g.addColorStop(1, rgba(G.jade, 0));
        c.fillStyle = g;
        c.fillRect(FIELD.x - 40, y - 0.5, FIELD.w + 80, 1);
      }
    });
  });
}

/** The viewer's own guess (1.5), kept marked in the shots after it. */
let guess: number | null = null;

const guessMark = (c: Ctx, lay: { y: number; h: number }, a: number) => {
  if (guess === null) return;
  const x = FIELD.x + (FIELD.w * guess) / 100;
  fade(c, a, () => {
    beam(c, () => {
      c.beginPath();
      c.moveTo(x, lay.y - 22);
      c.lineTo(x, lay.y + lay.h + 22);
    }, { w: 1, a: 0.8, dash: [3, 7], col: G.jade, hot: G.pale });
    caps(c, `your guess: ${Math.round(guess!)}%`, Math.min(1230, Math.max(430, x)), lay.y - 42, { size: 14, col: G.mint, halo: 'rgba(1,7,5,0.9)' });
  });
};

/** 1.4: the promises, standing in rows that go back to the horizon, and the pile everyone pictures behind them. */
const HORIZON = 372;
const SLIPS: { x: number; y: number; w: number; n: number; mine: boolean }[] = [];
for (let k = 6; k >= 0; k--) {
  const z = 1 + k * 0.55;
  const w = 152 / z;
  const gap = w * 1.3;
  const count = Math.ceil(900 / gap) + 1;
  for (let m = -count; m <= count; m++) {
    const x = 800 + (m + (k % 2 ? 0.5 : 0)) * gap;
    if (x < -80 || x > 1680) continue;
    SLIPS.push({ x, y: HORIZON - 26 + 174 / z, w, n: SLIPS.length, mine: k === 0 && m === 0 });
  }
}
const BRICK = { w: 80, h: 31 };
const brickSpot = (row: number, k: number): [number, number] => [800 + (k - (10 - row) / 2) * (BRICK.w + 3), HORIZON - 18 - row * BRICK.h];

/** The printing press (1.7): the one place cash comes from. */
function press(c: Ctx, x: number, y: number, t: number, a: number) {
  fade(c, a, () => {
    glow(c, x, y, 190, G.emerald, 0.3);
    const body = c.createLinearGradient(x - 84, y - 56, x + 84, y + 56);
    body.addColorStop(0, '#1E4A3D');
    body.addColorStop(0.5, '#0A1C17');
    body.addColorStop(1, '#040B09');
    c.fillStyle = body;
    rr(c, x - 84, y - 56, 168, 112, 16);
    c.fill();
    const rim = c.createLinearGradient(x - 84, y - 56, x + 84, y + 56);
    rim.addColorStop(0, rgba(G.pale, 0.9));
    rim.addColorStop(0.4, rgba(G.jade, 0.2));
    rim.addColorStop(1, rgba(G.jade, 0.4));
    c.strokeStyle = rim;
    c.lineWidth = 1.5;
    rr(c, x - 84, y - 56, 168, 112, 16);
    c.stroke();
    // the window, and the two rollers turning behind it
    c.save();
    rr(c, x - 66, y - 38, 132, 62, 8);
    c.clip();
    c.fillStyle = '#010504';
    c.fillRect(x - 70, y - 40, 140, 70);
    for (const [rx, dir] of [[x - 30, 1], [x + 30, -1]] as const) {
      steel(c, rx, y - 7, 27, 0, t * 2.4 * dir);
      c.strokeStyle = rgba(G.mint, 0.5);
      c.lineWidth = 1;
      circle(c, rx, y - 7, 27);
      c.stroke();
      c.fillStyle = '#06120F';
      circle(c, rx, y - 7, 6);
      c.fill();
    }
    // the sheet going between them, gold
    c.fillStyle = rgba(G.gold, 0.9);
    c.fillRect(x - 3.5, y - 40, 7, 70);
    glow(c, x, y - 7, 46, G.gold, 0.5);
    c.restore();
    c.strokeStyle = 'rgba(0,5,4,0.9)';
    c.lineWidth = 2;
    rr(c, x - 66, y - 38, 132, 62, 8);
    c.stroke();
    // the slot the notes come out of
    c.fillStyle = '#010504';
    rr(c, x - 44, y + 36, 88, 9, 4);
    c.fill();
    glow(c, x, y + 44, 60, G.gold, 0.35 + 0.15 * Math.sin(t * 5));
  });
}

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck lands in the app; the number is right there. Then the question: where is it?
  '1.1': shot((c, t, P, f) => {
    const land = P.at(0, 0.5);
    const seen = rise(t, P.at(1, 0.1), 1.2);
    const q = P.at(2, 0.1);
    const asked = rise(t, q, 1);
    const count = rise(t, land, 1.0, ease.out);
    const pop = seg(t, land, land + 0.22, ease.out) * (1 - seg(t, land + 0.22, land + 1.1, ease.io));
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.7);
    const shine = clamp(pop + seen * (0.5 + 0.35 * breathe) - asked * 0.2);
    const here = rise(t, 0.05, 0.9, ease.out);
    // the phone turns slowly to face us as the number is seen, and is never quite still
    const turn = lerp(-0.46, -0.16, rise(t, 0.1, P.at(1, 1) - 0.1, ease.sine)) + 0.045 * Math.sin(t * 0.55);
    const py = PH.y + (1 - here) * 26;
    const [nx, ny] = numberAt(PH.x, py, PH.h);
    const w = PH.h * 0.488;

    night(c, f, { light: [PH.x, PH.y - 20], power: 0.5 + 0.5 * count });
    camera(c, f, { zoom: 1 + 0.04 * rise(t, 0.2, P.at(2, 0) - 0.2, ease.sine) - 0.04 * rise(t, q - 0.3, 2.4), at: [PH.x, PH.y] }, () => {
      const draw = () => phone(c, PH.x, py, PH.h, { a: here, amount: BALANCE * count, lit: 0.4 + 0.6 * count, pay: rise(t, land + 0.15, 0.7, ease.out), pop, shine, turn });

      // the questions: threads of the number's light, feeling their way out into the dark
      const ends = [
        [318, 168, 86],
        [262, 430, 62],
        [1290, 150, 68],
        [1338, 420, 92],
      ];
      ends.forEach(([x, y, size], i) => {
        const s = x < 800 ? -1 : 1;
        const from = q + i * 0.22;
        const grow = rise(t, from, 1.1, ease.out);
        if (grow <= 0) return;
        const sway = wander(t, i) * 14;
        const [ex, ey] = turned(PH.x, py, turn, PH.x + s * (w / 2 + 8), ny + (i % 2 ? 70 : -6));
        const p = [ex, ey, (PH.x + x) / 2, (y < 300 ? y - 90 : y + 70) + sway, x - s * size * 0.55, y + size * 0.05];
        beam(c, () => curveTo(c, p, grow), { w: 1.3, a: 0.55 * grow, col: G.emerald, hot: G.mint, dash: [2, 9], off: t * 20 });
        stream(t, from + 0.2, 1.5, 2.6, (u, k) => {
          const [bx, by] = onCurve(p, ease.sine(u));
          bead(c, bx, by, 0.55, env(u, 0.2) * 0.9 * (k % 2 ? 0.7 : 1));
        });
        ask(c, x, y, size, t + i * 1.3, rise(t, from + 0.55, 0.8));
      });

      mirror(c, FLOOR, 0.3 * here, draw);
      draw();

      // the paycheck comes in out of the dark on a long arc, a tail of numbers behind it, and lands in the number
      const arc = [-80, 250, 330, -150, nx, ny];
      const set = 0.3;
      const along = (at: number) => seg(at, set, land, (u) => u * u * (3 - 2 * u) * 0.35 + u * u * 0.65);
      const head = along(t);
      const flying = rise(t, set, 0.3) * (1 - rise(t, land - 0.06, 0.16));
      if (flying > 0) {
        // the tail: the path it has just flown, cooling
        lit(c, () => {
          for (let k = 0; k < 26; k++) {
            const u0 = head - (k / 26) * 0.42;
            const u1 = head - ((k + 1) / 26) * 0.42;
            if (u1 < 0) break;
            const [x0, y0] = onCurve(arc, u0);
            const [x1, y1] = onCurve(arc, u1);
            const cool = 1 - k / 26;
            c.strokeStyle = rgba(k < 6 ? G.pale : G.jade, cool * cool * 0.75 * flying);
            c.lineWidth = 1.5 + cool * 9;
            c.beginPath();
            c.moveTo(x0, y0);
            c.lineTo(x1, y1);
            c.stroke();
          }
        });
        for (let i = 0; i < 30; i++) {
          const lag = 0.05 + i * 0.022 + noise(i) * 0.03;
          const u = along(t - lag);
          if (u <= 0.001) continue;
          const [x, y] = onCurve(arc, u);
          const spread = (noise(i + 50) - 0.5) * (26 + i * 2.6) * (1 - u * 0.5);
          const size = 12 + noise(i + 9) * 17;
          c.save();
          c.globalAlpha = (1 - i / 34) * 0.9 * flying * clamp((head - u) * 30);
          c.font = `600 ${size}px ${SANS}`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.shadowColor = rgba(G.jade, 0.9);
          c.shadowBlur = 10;
          c.fillStyle = G.mint;
          c.fillText(String(Math.floor(noise(i + 77) * 10)), x + spread * 0.5, y + spread);
          c.restore();
        }
        const [hx, hy] = onCurve(arc, head);
        const [ax, ay] = onCurve(arc, Math.min(1, head + 0.02));
        about(c, hx, hy, { turn: Math.atan2(ay - hy, ax - hx) * 0.5, s: lerp(1, 0.5, head * head) }, () => paycheck(c, hx, hy, flying));
      }

      // it lands: a flash in the number, and rings going out from the phone
      const flash = seg(t, land - 0.06, land + 0.1) * (1 - rise(t, land + 0.1, 0.9));
      glow(c, nx, ny, 260, G.jade, 0.8 * flash);
      streak(c, nx, ny, 300, 8, G.pale, flash);
      streak(c, nx, ny, 5, 130, G.pale, flash * 0.7);
      for (let k = 0; k < 3; k++) {
        const u = seg(t, land + k * 0.3, land + k * 0.3 + 1.8, ease.out);
        if (u <= 0 || u >= 1) continue;
        const grow = 6 + u * (140 + k * 36);
        c.save();
        c.translate(PH.x, py);
        c.transform(Math.cos(turn), Math.sin(turn) * 0.2, 0, 1, 0, 0);
        c.translate(-PH.x, -py);
        beam(c, () => rr(c, PH.x - w / 2 - grow, py - PH.h / 2 - grow, w + grow * 2, PH.h + grow * 2, w * 0.165 + grow), { w: 1.2, a: (1 - u) ** 1.6 * 0.6 });
        c.restore();
      }
    });
    finish(c, f);
  }),

  // The vault opens, and it is empty. The pile with your name on it lifts away. What is left is a promise.
  '1.2': shot((c, t, P, f) => {
    const wheel = rise(t, 0.05, 1.0, ease.io) * 3.6;
    const drawn = rise(t, 0.35, 0.6);
    const open = rise(t, 0.85, 1.35, ease.io) * 1.92;
    const lamp = rise(t, 1.2, 1.0);
    const piled = P.at(1, 0.0) - 0.1;
    const lift = P.at(1, 0.52);
    const left = P.at(2, 0.05);
    const made = rise(t, left, 1.3, ease.out);
    const push = rise(t, 0.9, P.at(2, 0) - 0.9, ease.sine);

    night(c, f, { light: [V.x, V.y - 30], power: 0.75 });
    camera(c, f, { zoom: 1 + 0.2 * push, at: [V.x, V.y + 40], dy: -8 * push }, () => {
      const solid = () => {
        vaultWall(c, 1);
        door(c, open, wheel, drawn);
      };
      mirror(c, FLOOR, 0.3, solid);
      chamber(c, t, lamp);

      // the pile, as everyone pictures it: gold, stacked, with your name on it
      const tagA = rise(t, P.at(1, 0.28), 0.5) * (1 - rise(t, lift + 0.2, 0.5));
      for (let i = 0; i < 24; i++) {
        const [x, y] = pileSpot(i);
        const down = rise(t, piled + Math.floor(i / 3) * 0.07 + (i % 3) * 0.03, 0.45, ease.out);
        const go = lift + (23 - i) * 0.055;
        const u = rise(t, go, 1.5, ease.sine);
        const top = i >= 21 || t > go - 0.055 * 3;
        if (u <= 0) flatNote(c, x, y - (1 - down) * 60, down, top);
        else {
          // it lifts, turns to face us, and comes apart
          const drift = (noise(i) - 0.5) * 150 * u;
          const ny = y - 4 - 215 * u * u - 26 * u;
          note(c, x + drift, ny, PILE.w * (1 - 0.35 * u), { a: 1 - seg(u, 0.5, 1) ** 1.5, flip: lerp(1.17, 0, clamp(u * 2.2)) + Math.sin(u * 5 + i) * 0.5 * u, turn: (noise(i + 9) - 0.5) * 1.6 * u, glow: 0.4 });
          for (let k = 0; k < 9; k++) {
            const born = go + 0.12 + k * 0.1;
            const v = seg(t, born, born + 1.5 + noise(i * 9 + k) * 0.8);
            if (v <= 0 || v >= 1) continue;
            const bx = x + (noise(i) - 0.5) * 150 * seg(born, go, go + 1.5) + (noise(i * 31 + k) - 0.5) * 130 * (0.3 + v);
            const by = y - 215 * seg(born, go, go + 1.5) ** 2 - 60 * v - 30 * v * v + Math.sin(t * 2 + k + i) * 5;
            speck(c, bx, by, 0.8 + noise(i + k * 7) * 1.2, env(v, 0.25) * 0.6);
          }
        }
      }
      // the tag
      fade(c, tagA, () => {
        const [tx, ty] = [PILE.x + 118, PILE.base - 112];
        const swing = Math.sin(t * 1.4) * 0.05;
        c.strokeStyle = rgba(G.gold, 0.7);
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(PILE.x + 70, PILE.base - 84);
        c.quadraticCurveTo(tx - 30, ty - 16, tx - 56, ty);
        c.stroke();
        about(c, tx - 56, ty, { turn: swing }, () => {
          c.fillStyle = '#F7EBC9';
          c.beginPath();
          c.moveTo(tx - 56, ty);
          c.lineTo(tx - 40, ty - 19);
          c.lineTo(tx + 76, ty - 19);
          c.quadraticCurveTo(tx + 82, ty - 19, tx + 82, ty - 13);
          c.lineTo(tx + 82, ty + 13);
          c.quadraticCurveTo(tx + 82, ty + 19, tx + 76, ty + 19);
          c.lineTo(tx - 40, ty + 19);
          c.closePath();
          c.fill();
          c.fillStyle = '#0A1A15';
          circle(c, tx - 40, ty, 3.2);
          c.fill();
          caps(c, 'your name', tx + 24, ty + 1, { size: 13.5, col: '#3A2A08', weight: 700 });
        });
        glow(c, tx, ty, 90, G.goldDeep, 0.35);
      });

      // what is left: gold dust cools to green and draws the edge of something with nothing in it
      const [px, py, pw] = [V.x, V.y + 44, 236];
      const ph = pw * 0.46;
      if (t > left - 0.2) {
        for (let k = 0; k < 70; k++) {
          const u = rise(t, left - 0.2 + noise(k) * 0.5, 1.1, ease.io);
          const around = (k / 70) * 2 * (pw + ph);
          const [ex, ey] = around < pw ? [px - pw / 2 + around, py - ph / 2] : around < pw + ph ? [px + pw / 2, py - ph / 2 + around - pw] : around < 2 * pw + ph ? [px + pw / 2 - (around - pw - ph), py + ph / 2] : [px - pw / 2, py + ph / 2 - (around - 2 * pw - ph)];
          const [sx, sy] = [PILE.x + (noise(k + 5) - 0.5) * 320, V.y - 150 + noise(k + 40) * 150];
          const tw = 0.55 + 0.45 * Math.sin(t * (2 + noise(k) * 3) + k);
          speck(c, lerp(sx, ex, u) + Math.sin(u * 3.1) * (noise(k + 3) - 0.5) * 60, lerp(sy, ey, u) + Math.sin(t * 1.3 + k) * 2 * u, 1 + noise(k + 8), rise(t, left - 0.2 + noise(k) * 0.5, 0.4) * (0.75 - 0.4 * made) * tw, u < 0.5);
        }
      }
      about(c, px, py, { dy: Math.sin(t * 0.9) * 5, s: 1 + 0.012 * Math.sin(t * 1.5) }, () => promise(c, px, py, pw, t, { drawn: made }));

      solid();
      // the room's light, spilling out round the door as it comes open
      glow(c, V.x, V.y, 420, G.emerald, 0.12 * lamp);
    });
    finish(c, f, { bloom: 0.36 });
  }),

  // The central picture is born: the number in your app is a promise, from the bank to you.
  '1.3': shot((c, t, P, f) => {
    const B = { x: 372, w: 500 };
    const A = { x: 1140, y: 322, h: 372 };
    const tie = rise(t, P.at(0, 0.3), 1.3, ease.io);
    const asks = P.at(0, 0.7);
    const owes = rise(t, P.at(1, 0.3), 0.9, ease.out);
    const turn = 0.22 + 0.04 * Math.sin(t * 0.5);
    const float = Math.sin(t * 0.8) * 4;
    const [nx, ny] = numberAt(A.x, A.y + float, A.h);
    const roofY = FLOOR - bankTall(B.w);
    // the promise: from the bank, over, and down into the number
    const tieP = [B.x + 84, roofY + 52, 760, -40, nx - A.h * 0.215, ny - 4];
    // asking, and being paid: a lower road between the two
    const askP = [A.x - 104, 440, 800, 520, B.x + 250, 458];

    night(c, f, { light: [760, 300], power: 0.8 });
    camera(c, f, { zoom: 1 + 0.03 * rise(t, 0.2, P.total, ease.sine), at: [800, 330] }, () => {
      const solid = () => {
        bankHouse(c, B.x, FLOOR, B.w, { a: rise(t, 0.1, 0.8), name: 'your bank', warm: 0.75 + 0.25 * owes });
        figure(c, 1392, FLOOR, 286, { a: rise(t, 0.3, 0.8) });
        phone(c, A.x, A.y + float, A.h, { a: rise(t, 0.2, 0.8), turn, shine: 0.35 + 0.3 * tie + 0.15 * Math.sin(t * 1.7) });
      };
      mirror(c, FLOOR, 0.28, solid);
      solid();
      caps(c, 'you', 1392, FLOOR - 312, { size: 15, col: G.dim, a: rise(t, 0.5, 0.8) });

      // the promise
      if (tie > 0) {
        beam(c, () => curveTo(c, tieP, tie), { w: 2.1, a: 0.9, col: G.jade, hot: G.pale });
        stream(t, P.at(0, 0.3) + 0.5, 0.9, 2.4, (u) => {
          const v = ease.sine(u) * tie;
          const [bx, by] = onCurve(tieP, v);
          bead(c, bx, by, 0.7, env(u, 0.18));
        });
        const [sx, sy] = onCurve(tieP, 0.47);
        about(c, sx, sy - 6, { dy: Math.sin(t * 0.9) * 4 }, () => {
          c.save();
          c.fillStyle = 'rgba(1,10,8,0.82)';
          rr(c, sx - 106, sy - 6 - 49, 212, 98, 16);
          c.globalAlpha *= rise(t, P.at(0, 0.3) + 0.5, 0.6);
          c.fill();
          c.restore();
          promise(c, sx, sy - 6, 212, t, { drawn: rise(t, P.at(0, 0.3) + 0.5, 1.0, ease.out) });
        });
      }

      // whenever you ask: you call, and it pays
      stream(t, asks, 4.2, 4.0, (u) => {
        const go = clamp(u / 0.4);
        const back = clamp((u - 0.45) / 0.55);
        if (go < 1) {
          const [x, y] = onCurve(askP, ease.io(go));
          for (let k = 0; k < 3; k++) {
            const r = 8 + k * 9 + go * 6;
            beam(c, () => circle(c, x, y, r), { w: 1, a: env(go, 0.2) * (0.8 - k * 0.24) });
          }
          bead(c, x, y, 0.6, env(go, 0.2));
        }
        if (back > 0) {
          const v = ease.io(back);
          const [x, y] = onCurve(askP, 1 - v);
          // the road it has come, glowing behind it
          lit(c, () => {
            for (let k = 1; k < 14; k++) {
              const [tx, ty] = onCurve(askP, 1 - Math.max(0, v - k * 0.018));
              speck(c, tx, ty + Math.sin(k + t * 3) * 3, 1.6 - k * 0.08, env(back, 0.15) * (1 - k / 14) * 0.6);
            }
          });
          note(c, x, y, 84, { a: env(back, 0.12), turn: Math.sin(back * 6) * 0.08 - 0.05, flip: Math.sin(back * 4) * 0.35 });
        }
      });
      fade(c, rise(t, asks - 0.2, 0.8), () => {
        beam(c, () => curveTo(c, askP, 1), { w: 1, a: 0.22, col: G.emerald, hot: G.jade, dash: [2, 10], off: -t * 14 });
      });

      // in the bank's books, the same number is something it owes
      fade(c, owes, () => {
        const [px, py] = [B.x, FLOOR - bankTall(B.w) * 0.36];
        about(c, px, py, { s: lerp(0.9, 1, owes), dy: (1 - owes) * 10 }, () => {
          glow(c, px, py, 240, G.jade, 0.45 + 0.12 * Math.sin(t * 2));
          const g = c.createLinearGradient(0, py - 50, 0, py + 50);
          g.addColorStop(0, '#F2FFF9');
          g.addColorStop(1, '#A4F5D4');
          c.fillStyle = g;
          rr(c, px - 124, py - 50, 248, 100, 12);
          c.fill();
          c.strokeStyle = 'rgba(4,38,27,0.35)';
          c.lineWidth = 1;
          rr(c, px - 116, py - 42, 232, 84, 7);
          c.stroke();
          caps(c, 'owes you', px, py - 22, { size: 15, col: '#0A4A36', weight: 700 });
          figures(c, BALANCE.toLocaleString('en-US'), px, py + 15, { size: 44, col: '#04261B', weight: 650 });
        });
      });
    });
    finish(c, f);
  }),

  // From one promise to all of them, and the pile of cash that must surely stand behind. Then: let's check.
  '1.4': shot((c, t, P, f) => {
    const out = rise(t, 0.15, 3.0, ease.io);
    const piled = P.at(0, 0.3);
    const doubt = rise(t, P.at(1, 0) - 0.2, 0.9);
    const go = P.at(2, 0.02);
    const all = rise(t, go, 2.2);
    const ask1 = rise(t, P.at(2, 0.6), 0.8);
    const world = 1 - rise(t, go + 0.1, 1.1);

    night(c, f, { light: [800, lerp(290, 200, all)], power: 0.85, floor: HORIZON, ground: world });
    camera(c, f, { zoom: 1, at: [800, 330] }, () => {
      if (world > 0) {
        fade(c, world, () => {
          about(c, 800, 500, { s: lerp(2.7, 1, out), dy: lerp(-150, 0, out) }, () => {
            // the pile, as everyone pictures it: a mountain of gold on the horizon
            const dim = lerp(1, 0.34, doubt);
            glow(c, 800, HORIZON - 120, 640, G.goldDeep, 0.3 * rise(t, piled, 2.4) * dim);
            for (let row = 0; row < 9; row++)
              for (let k = 0; k < 11 - row; k++) {
                const i = row * 11 + k;
                const u = rise(t, piled + row * 0.2 + noise(i) * 0.3, 0.7, ease.out);
                if (u <= 0) continue;
                const [x, y] = brickSpot(row, k);
                const by = y - 70 * (1 - u) ** 2;
                fade(c, u * dim, () => {
                  c.fillStyle = '#7A4F12';
                  rr(c, x - BRICK.w / 2, by - BRICK.h / 2 + 3, BRICK.w, BRICK.h - 2, 3);
                  c.fill();
                  note(c, x, by - 2, BRICK.w, { flip: 0.86, glow: 0 });
                });
              }
            // the air between: the pile is far off
            fade(c, 0.35, () => haze(c, 800, HORIZON - 60, 760, 150, G.forest, 0.8));
            ask(c, 800, HORIZON - 150, 190, t, doubt, G.pale);

            // every promise there is, in front of it
            for (const sl of SLIPS) {
              const a = sl.mine ? 1 : out * (0.5 + 0.28 * Math.sin(t * 1.2 + sl.n * 1.7));
              const y = sl.y + Math.sin(t * 0.8 + sl.n) * 2.2 * (sl.w / 150);
              if (sl.w > 90) promise(c, sl.x, y, sl.w, t + sl.n, { a: sl.mine ? 1 : a + 0.15 });
              else
                fade(c, a * (sl.w / 110 + 0.25), () =>
                  lit(c, () => {
                    const h = sl.w * 0.46;
                    c.fillStyle = rgba(G.jade, 0.05);
                    c.strokeStyle = rgba(G.jade, 0.85);
                    c.lineWidth = Math.max(0.8, sl.w / 70);
                    rr(c, sl.x - sl.w / 2, y - h / 2, sl.w, h, h * 0.16);
                    c.fill();
                    c.stroke();
                    c.fillStyle = rgba(G.mint, 0.5);
                    c.fillRect(sl.x - sl.w * 0.24, y - 0.6, sl.w * 0.48, 1.2);
                  }),
                );
            }
          });
        });
      }

      // all the money in the country, counted: cash and accounts together, and no telling yet which is which
      if (all > 0) {
        fieldAir(c, SMALL, all);
        field(c, f, t, SMALL, (q, i, j) => {
          const n = i * 17 + j;
          const u = rise(t, go + noise(n) * 0.9 + (1 - i / 100) * 0.0, 1.3, ease.io);
          // where it came from: a note of the pile, or one of the promises
          const fromPile = noise(n + 400) < 0.4;
          const [bx, by] = brickSpot(Math.floor(noise(n + 1) * 9), noise(n + 2) * 8 + 1);
          const sl = SLIPS[Math.floor(noise(n + 3) * SLIPS.length)];
          const [sx, sy] = fromPile ? [bx + (noise(n + 7) - 0.5) * 60, by] : [sl.x + (noise(n + 8) - 0.5) * sl.w, sl.y];
          const swirl = Math.sin(u * Math.PI) * (noise(n + 9) - 0.5) * 160;
          q.x = lerp(sx, q.x, u) + swirl;
          q.y = lerp(sy, q.y, u) - Math.sin(u * Math.PI) * 40 * noise(n + 10);
          q.gold = fromPile ? 1 - rise(t, go + 0.9 + noise(n) * 0.9, 0.9) : 0;
          q.light = rise(t, go + noise(n) * 0.9, 0.35) * lerp(0.9, 0.45 + 0.5 * shimmer(i, j, t), u);
          q.size = lerp(1.25, 1, u);
        });
        caps(c, 'all the money in a country', 800, SMALL.y - 34, { size: 15, col: G.mint, a: rise(t, go + 1.6, 0.8) });
      }
      fade(c, ask1, () => {
        about(c, 800, 440, { dy: (1 - ask1) * 14 }, () => {
          note(c, 722, 440, 136, { turn: Math.sin(t * 1.1) * 0.06 - 0.04, flip: Math.sin(t * 0.7) * 0.25 });
          ask(c, 884, 440, 120, t, 1);
        });
      });
    });
    finish(c, f);
  }),

  // Touch moment: guess the share of cash on a plain, even scale.
  '1.5': shotWith((ctx) => {
    const touch = ctx.shot.touch;
    if (touch?.kind !== 'guess-reveal') throw new Error('1.5 is the guess');
    const [lo, hi] = (ctx.shot.label ?? '').split(' · ');
    let pos = 0.5;
    let shown = false;
    let touched = false;
    /** The shot's clock as last painted, and when things changed: so the gold can move, not jump. */
    let now = 0;
    let shownAt = 0;
    let from = 0;
    guess = null;
    const handle = guessReveal(ctx, {
      x: FIELD.x,
      y: 290,
      w: FIELD.w,
      rows: { slider: 165, button: 260 },
      min: touch.min,
      max: touch.max,
      scale: 'linear',
      answer: touch.answer,
      answerText: touch.answerText,
      format: (n) => `${Math.round(n)}%`,
      strings: { prompt: '' },
      ticks: [
        { value: touch.min, label: lo },
        { value: touch.max, label: hi },
      ],
      onGuess: (n) => {
        touched = true;
        pos = n / 100;
        ctx.repaint();
      },
      onReveal: (n) => {
        guess = n;
        shown = true;
        from = n;
        shownAt = now;
        ctx.repaint();
      },
    });
    ctx.touch(handle);
    return (c, t, _P, f) => {
      now = t;
      // once the answer is out, the gold draws back from the guess to what is true
      const back = shown ? (f.live ? rise(t, shownAt + 0.3, 1.1, ease.io) : 1) : 0;
      const edge = shown ? lerp(from, CASH, back) : touched ? pos * 100 : 0;
      night(c, f, { light: [800, 200], power: 0.85, floor: null });
      camera(c, f, { zoom: 1, at: [800, 330] }, () => {
        fieldAir(c, SMALL, 1, edge);
        const sweep = cyc(t, 5) * 1.5 - 0.25;
        field(c, f, t, SMALL, (q, i, j) => {
          const wob = Math.sin(j * 1.3 + t * 2.2) * 0.35;
          const g = edge <= 0.01 ? 0 : clamp((edge - i + wob) * 1.4 + 0.5);
          q.gold = g;
          const front = Math.exp(-(((edge - i) * 0.5) ** 2));
          q.light = g > 0.5 ? 0.8 + 0.3 * shimmer(i, j, t * 1.6) + 0.5 * front : 0.34 + 0.45 * shimmer(i, j, t) + (touched ? 0 : 0.5 * Math.exp(-(((i / 100 - sweep) * 12) ** 2)));
          q.size = 1 + 0.25 * front * g;
        });
        caps(c, 'all the money in a country', 800, SMALL.y - 34, { size: 15, col: G.mint });
        if (edge > 0.2) {
          const x = FIELD.x + (FIELD.w * edge) / 200;
          caps(c, 'cash you can hold', Math.max(FIELD.x + 96, x), SMALL.y + SMALL.h + 34, { size: 14, col: G.gold, a: clamp(edge / 2), align: 'center' });
        }
      });
      finish(c, f);
    };
  }),

  // The reveal: a sliver of cash against everything else, with the guess still marked.
  '1.6': shot((c, t, P, f) => {
    const grow = rise(t, 0.2, 1.4, ease.io);
    const lay = { y: lerp(SMALL.y, LARGE.y, grow), h: lerp(SMALL.h, LARGE.h, grow) };
    const blaze = rise(t, P.at(0, 0.3), 0.9);
    const nums = P.at(1, 0.05);
    night(c, f, { light: [800, 280], power: 0.85, floor: null });
    camera(c, f, { zoom: 1, at: [800, 330] }, () => {
      fieldAir(c, lay, 1, CASH + 2 * blaze);
      field(c, f, t, lay, (q, i, j) => {
        if (i < CASH) {
          q.gold = 1;
          q.light = 0.85 + 0.3 * shimmer(i, j, t * 1.6) + 0.5 * blaze;
          q.size = 1 + 0.15 * blaze;
          return;
        }
        // "everything else is just numbers": a wave runs out from the gold, and every bead it passes turns into a numeral
        const at = nums + (i / 100) * 1.5 + noise(i * 7 + j) * 0.35;
        q.digit = rise(t, at, 0.5);
        const flash = seg(t, at, at + 0.25) * (1 - rise(t, at + 0.25, 0.9));
        q.light = lerp(0.32 + 0.4 * shimmer(i, j, t), 0.16 + 0.5 * shimmer(i, j, t), q.digit) + 0.6 * flash;
      });
      // the sliver, named
      const lx = FIELD.x - 26;
      fade(c, blaze, () => {
        said(c, '≈ 3%', lx, lay.y + 120, { size: 82, align: 'right', upright: true, col: G.goldHi, weight: 440, halo: rgba(G.gold, 0.8), haloSize: 26 });
        caps(c, 'cash you can hold', lx - 2, lay.y + 180, { size: 14, col: G.gold, align: 'right' });
        note(c, lx - 62, lay.y + 246, 116, { turn: Math.sin(t * 1.1) * 0.07 - 0.05, flip: Math.sin(t * 0.8) * 0.3 });
      });
      guessMark(c, lay, grow);
      // the rest, named
      const named = rise(t, nums + 1.0, 0.9);
      fade(c, named, () => {
        const [px, py] = [820, lay.y + lay.h / 2];
        c.fillStyle = 'rgba(1,9,7,0.86)';
        rr(c, px - 268, py - 38, 536, 76, 38);
        c.fill();
        beam(c, () => rr(c, px - 268, py - 38, 536, 76, 38), { w: 1, a: 0.7 });
        said(c, 'numbers in bank accounts', px, py + 1, { size: 38, col: G.pale, halo: rgba(G.jade, 0.8), haloSize: 16 });
      });
    });
    finish(c, f);
  }),

  // The sliver was printed. The rest: where did it come from?
  '1.7': shot((c, t, P, f) => {
    const dark = rise(t, P.at(1, 0), 1.6);
    const [px, py] = [156, 150];
    night(c, f, { light: [800, 280], power: 0.85 - 0.25 * dark, floor: null });
    camera(c, f, { zoom: 1, at: [800, 330] }, () => {
      fieldAir(c, LARGE, 1, CASH + 2);
      field(c, f, t, LARGE, (q, i, j) => {
        if (i < CASH) {
          q.gold = 1;
          q.light = 1.2 + 0.3 * shimmer(i, j, t * 1.6);
          q.size = 1.12;
          return;
        }
        q.digit = 1;
        // the rest goes dim: unexplained. Here and there one still glints
        const ember = Math.max(0, Math.sin(noise(i * 9 + j) * TAU + t * 0.9)) ** 8;
        q.light = lerp(0.16 + 0.5 * shimmer(i, j, t), 0.07 + 0.6 * ember, dark);
      });
      // the press, printing the sliver
      press(c, px, py, t, rise(t, 0.3, 0.7));
      caps(c, 'printed', px, py - 84, { size: 15, col: G.gold, a: rise(t, 0.5, 0.7) });
      const road = [px, py + 44, px + 30, 330, FIELD.x + 15, LARGE.y + 150];
      stream(t, 0.9, 0.75, 1.9, (u, k) => {
        const [x, y] = onCurve(road, ease.sine(u));
        note(c, x, y + Math.sin(k * 2.4) * 46 * Math.sin(u * Math.PI), lerp(78, 30, u * u), { a: env(u, 0.14), turn: lerp(0.5, 0.15, u) + Math.sin(k) * 0.2, flip: Math.sin(u * 5 + k) * 0.45 });
      });
      guessMark(c, LARGE, 1 - 0.6 * dark);
      // and the question
      fade(c, dark, () => {
        const [qx, qy] = [820, LARGE.y + LARGE.h / 2];
        beam(c, () => rr(c, FIELD.x + 36, LARGE.y - 4, FIELD.w - 36, LARGE.h + 8, 14), { w: 1.1, a: 0.6, dash: [10, 12], off: t * 18 });
        const hole = c.createRadialGradient(qx, qy, 40, qx, qy, 190);
        hole.addColorStop(0, 'rgba(1,8,6,0.94)');
        hole.addColorStop(1, 'rgba(1,8,6,0)');
        c.fillStyle = hole;
        c.fillRect(qx - 200, qy - 200, 400, 400);
        ask(c, qx, qy + 6, 230, t, 1, G.hot);
      });
    });
    finish(c, f);
  }),
};
