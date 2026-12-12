/**
 * Art direction v1 (docs/art-direction.md), round 1: show the idea, not the world.
 *
 * Three still frames, no motion: a plain dark canvas, a handful of elements, and light doing
 * the work. Kept exactly as it was, to stand beside round 2 (round2.ts).
 */
import { cached, circle, H, offscreen, prng, rgba, W, type Ctx } from '../canvas';
import { glow, grain, haze, streak } from '../lumen/kit';
import type { Env, Painter } from '../types';
import { BANK, caption, CHIP, quad, SERIF, tag, WORDS_24, WORDS_63, WORDS_BANK, type Pt, type Still } from './shared';

/** A plain dark canvas: a deep gradient, one breath of the palette's colour, a vignette. */
function canvas(c: Ctx, env: Env, key: string, bg0: string, bg1: string, tint: string, cx: number, cy: number, r: number, a = 0.9) {
  const cv = cached(`v1-bg-${key}-${Math.round(env.k * 100)}`, () => {
    const [bg, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);
    const lin = g.createLinearGradient(0, 0, 0, H);
    lin.addColorStop(0, bg0);
    lin.addColorStop(1, bg1);
    g.fillStyle = lin;
    g.fillRect(0, 0, W, H);
    const rad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      rad.addColorStop(u, rgba(tint, a * (1 - u * u) ** 2));
    }
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(W / 2, H * 0.44, 480, W / 2, H * 0.44, 1080);
    vig.addColorStop(0, rgba(bg0, 0));
    vig.addColorStop(1, rgba(bg0, 0.8));
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    return bg;
  });
  c.drawImage(cv, 0, 0, W, H);
}

// ---------------------------------------------------------------- 1 · pilot 2.4

const paint24: Painter = (c, env) => {
  canvas(c, env, '24', CHIP.bg0, CHIP.bg1, CHIP.tint, 1100, 335, 780);

  // Right: the army. Thousands of points, every one lit. Painted once and kept.
  const GX = 772;
  const GY = 122;
  const STEP = 11;
  const COLS = 62;
  const ROWS = 40;
  const army = cached(`v1-army-${Math.round(env.k * 100)}`, () => {
    const [cv, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);
    const rand = prng(24);
    const cx = GX + ((COLS - 1) * STEP) / 2;
    const cy = GY + ((ROWS - 1) * STEP) / 2;
    // the light of all of them together
    haze(g, cx, cy, 700, 480, CHIP.blue, 0.26);
    haze(g, cx, cy, 500, 330, CHIP.violet, 0.34);
    for (let r = 0; r < ROWS; r++)
      for (let q = 0; q < COLS; q++) {
        const x = GX + q * STEP;
        const y = GY + r * STEP;
        const b = 0.55 + rand() * 0.45;
        const star = rand() < 0.035;
        glow(g, x, y, star ? 20 : 9.5, rand() < 0.5 ? CHIP.blue : CHIP.violet, star ? 1 : 0.8 * b);
        g.fillStyle = rgba(star ? '#FFFFFF' : CHIP.hot, star ? 1 : 0.7 + 0.3 * b);
        circle(g, x, y, star ? 2.2 : 1.55);
        g.fill();
      }
    return cv;
  });
  c.drawImage(army, 0, 0, W, H);

  // Left: the geniuses. Two dozen plain figures, unlit: all they have is the army's light on one side.
  const FX = 196;
  const FY = 150;
  for (let r = 0; r < 4; r++)
    for (let q = 0; q < 6; q++) {
      const x = FX + q * 76;
      const y = FY + r * 102;
      const near = q / 5; // nearer the army, a little more light
      const fill = c.createLinearGradient(x - 20, 0, x + 20, 0);
      fill.addColorStop(0, rgba(CHIP.body, 0.7));
      fill.addColorStop(0.55, rgba(CHIP.mid, 0.7));
      fill.addColorStop(1, rgba(CHIP.hi, 0.5 + 0.5 * near));
      c.fillStyle = fill;
      circle(c, x, y + 13, 13);
      c.fill();
      c.beginPath();
      c.roundRect(x - 20, y + 31, 40, 47, [20, 20, 5, 5]);
      c.fill();
    }

  tag(c, 'A normal chip', FX + 190, 604, CHIP.dim, 0.75);
  tag(c, 'An AI chip', GX + ((COLS - 1) * STEP) / 2, 604, CHIP.pale, 0.95);

  caption(c, WORDS_24, CHIP.bg0, CHIP.ink);
  grain(c, env, 0.045);
};

// ---------------------------------------------------------------- 2 · pilot 6.3

const paint63: Painter = (c, env) => {
  const CX = 800;
  const CY = 412;
  const S = 88;
  const P = (x: number, y: number, z = 0): Pt => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S];
  /** A box seen from the diorama angle: its top, its +y face (screen left) and its +x face (screen right). */
  const box = (g: Ctx, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: string | CanvasGradient, left: string | CanvasGradient, right: string | CanvasGradient) => {
    quad(g, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), left);
    quad(g, P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), right);
    quad(g, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), top);
  };

  canvas(c, env, '63', CHIP.bg0, CHIP.bg1, CHIP.tint, CX, CY - 40, 700, 0.75);

  const TOWERS: { x: number; y: number; side: 'x' | 'y' }[] = [
    { x: -0.78, y: -2.75, side: 'y' },
    { x: 0.78, y: -2.75, side: 'y' },
    { x: -2.75, y: -0.78, side: 'x' },
    { x: -2.75, y: 0.78, side: 'x' },
  ];
  const HALF = 0.4; // half a tower's footprint
  const LANES = [-0.24, -0.08, 0.08, 0.24];
  /** A point on a tower's lane, u = 0 at the tower and 1 at the chip's edge. */
  const lane = (t: (typeof TOWERS)[number], j: number, u: number): Pt => {
    const from = -2.75 + HALF;
    const along = from + (-1 - from) * u;
    return t.side === 'y' ? P(t.x + LANES[j], along) : P(along, t.y + LANES[j]);
  };

  // The plate and everything standing on it never changes: painted once.
  const still = cached(`v1-plate-${Math.round(env.k * 100)}`, () => {
    const [cv, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);

    // the thin silicon plate, with the fine wiring of the bridge
    const R = 3.9;
    box(g, -R, -R, R, R, -0.07, 0, '#15154A', '#0A0A2A', '#0E0E36');
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = rgba(CHIP.line, 0.13);
    g.beginPath();
    for (let i = -R + 0.3; i < R; i += 0.3) {
      g.moveTo(...P(i, -R));
      g.lineTo(...P(i, R));
      g.moveTo(...P(-R, i));
      g.lineTo(...P(R, i));
    }
    g.stroke();
    // a lit rim on the two near edges
    g.strokeStyle = rgba(CHIP.line, 0.5);
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(...P(-R, R));
    g.lineTo(...P(R, R));
    g.lineTo(...P(R, -R));
    g.stroke();
    // the lanes that carry data from each tower to the chip
    g.strokeStyle = rgba(CHIP.pale, 0.42);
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
    g.save();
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
    g.restore();
    g.globalCompositeOperation = 'source-over';

    // the memory towers: eight floors each, with light between the floors
    const FLOORS = 8;
    const FLOOR = 0.155;
    const GAP = 0.06;
    for (const t of TOWERS) {
      const [bx, by] = P(t.x, t.y);
      const topZ = FLOORS * (FLOOR + GAP) - GAP;
      // contact shadow, then a lit core; each floor's upper face is light too, so every gap between floors glows
      g.save();
      g.globalAlpha = 0.5;
      g.fillStyle = '#02020E';
      g.beginPath();
      g.ellipse(bx, by + 4, 78, 40, 0, 0, Math.PI * 2);
      g.filter = 'blur(10px)';
      g.fill();
      g.restore();
      const i = 0.035;
      box(g, t.x - HALF + i, t.y - HALF + i, t.x + HALF - i, t.y + HALF - i, 0, topZ - 0.02, '#DCE4FF', '#DCE4FF', '#DCE4FF');
      for (let f = 0; f < FLOORS; f++) {
        const z0 = f * (FLOOR + GAP);
        // the face turned to the chip takes its light; the other stays in shadow
        const lit = g.createLinearGradient(0, by - topZ * S, 0, by + 40);
        lit.addColorStop(0, '#2C2B80');
        lit.addColorStop(1, '#514CC4');
        const shade = '#111038';
        box(g, t.x - HALF, t.y - HALF, t.x + HALF, t.y + HALF, z0, z0 + FLOOR, f === FLOORS - 1 ? '#3F3CA4' : '#C4CCFF', t.side === 'y' ? lit : shade, t.side === 'x' ? lit : shade);
      }
      // a thin highlight on the top floor's near edges
      g.strokeStyle = rgba(CHIP.pale, 0.55);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(...P(t.x - HALF, t.y + HALF, topZ));
      g.lineTo(...P(t.x + HALF, t.y + HALF, topZ));
      g.lineTo(...P(t.x + HALF, t.y - HALF, topZ));
      g.stroke();
      // the glow of the gaps, over the tower
      const [mx, my] = P(t.x, t.y, topZ / 2);
      haze(g, mx, my, 130, 170, CHIP.violet, 0.1);
    }

    // the chip: a low slab, its face alight
    const C = 1;
    const CZ = 0.26;
    const [px, py] = P(0, 0);
    g.save();
    g.globalAlpha = 0.6;
    g.fillStyle = '#02020E';
    g.filter = 'blur(12px)';
    g.beginPath();
    g.ellipse(px, py + 10, 190, 104, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    box(g, -C, -C, C, C, 0, CZ, '#2D2B86', '#141446', '#1C1B5C');
    // the die
    const D = 0.8;
    const [dx, dy] = P(0, 0, CZ);
    const die = g.createRadialGradient(dx, dy, 0, dx, dy, 150);
    die.addColorStop(0, '#C9C4FF');
    die.addColorStop(0.35, '#8E84FF');
    die.addColorStop(1, '#4C43C8');
    quad(g, P(-D, -D, CZ), P(D, -D, CZ), P(D, D, CZ), P(-D, D, CZ), die);
    g.strokeStyle = rgba('#1B1766', 0.4);
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 1; k < 8; k++) {
      const v = -D + (k * 2 * D) / 8;
      g.moveTo(...P(v, -D, CZ));
      g.lineTo(...P(v, D, CZ));
      g.moveTo(...P(-D, v, CZ));
      g.lineTo(...P(D, v, CZ));
    }
    g.stroke();
    g.strokeStyle = rgba(CHIP.hot, 0.7);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(...P(-C, C, CZ));
    g.lineTo(...P(C, C, CZ));
    g.lineTo(...P(C, -C, CZ));
    g.stroke();
    return cv;
  });
  c.drawImage(still, 0, 0, W, H);

  // The chip is the brightest thing in the frame.
  const [hx, hy] = P(0, 0, 0.26);
  haze(c, hx, hy, 480, 270, CHIP.violet, 0.2);
  haze(c, hx, hy, 250, 145, CHIP.blue, 0.42);
  streak(c, hx, hy, 120, 68, CHIP.hot, 0.36);

  // Data: glowing particles on their way down the lanes, each with a short tail.
  const rand = prng(63);
  c.save();
  c.lineCap = 'round';
  for (const t of TOWERS)
    for (let j = 0; j < LANES.length; j++)
      for (let n = 0; n < 2; n++) {
        const u = Math.min(0.97, (n + 0.15 + rand() * 0.7) / 2);
        const [x, y] = lane(t, j, u);
        const [tx, ty] = lane(t, j, Math.max(0, u - 0.3));
        const tail = c.createLinearGradient(tx, ty, x, y);
        tail.addColorStop(0, rgba(CHIP.pale, 0));
        tail.addColorStop(1, rgba(CHIP.hot, 0.95));
        c.strokeStyle = tail;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(tx, ty);
        c.lineTo(x, y);
        c.stroke();
        glow(c, x, y, 24, CHIP.pale, 1);
        c.fillStyle = '#FFFFFF';
        circle(c, x, y, 2.8);
        c.fill();
      }
  c.restore();

  caption(c, WORDS_63, CHIP.bg0, CHIP.ink);
  grain(c, env, 0.045);
};

// ---------------------------------------------------------------- 3 · bank

const paintBank: Painter = (c, env) => {
  canvas(c, env, 'bank', BANK.bg0, BANK.bg1, BANK.tint, W / 2, 300, 760);

  const COLW = 320;
  const LX = W / 2 - 250 - COLW / 2;
  const RX = W / 2 + 250 - COLW / 2;
  const BASE = 574;
  const GAP = 6;
  const NEW = 96;
  // what was already on the books: both sides add up to the same height, as a balance sheet must
  const cols: [number, number[]][] = [
    [LX, [142, 92, 56]],
    [RX, [176, 68, 46]],
  ];
  let top = BASE;
  for (const [x, hs] of cols) {
    let y = BASE;
    for (const h of hs) {
      y -= h;
      const fill = c.createLinearGradient(0, y, 0, y + h);
      fill.addColorStop(0, BANK.blockHi);
      fill.addColorStop(1, BANK.block);
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, COLW, h, 7);
      c.fill();
      c.strokeStyle = rgba(BANK.line, 0.32);
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(x + 0.5, y + 0.5, COLW - 1, h - 1, 7);
      c.stroke();
      y -= GAP;
    }
    top = y;
    // the ground line under each column
    c.fillStyle = rgba(BANK.dim, 0.4);
    c.fillRect(x - 22, BASE + 13, COLW + 44, 1);
  }

  // the new 10,000: the same block, on both sides at once, and the only light in the frame
  const ny = top - 6 - NEW;
  const my = ny + NEW / 2;
  streak(c, W / 2, my, 560, 26, BANK.gold, 0.55);
  streak(c, W / 2, my, 330, 7, BANK.hot, 0.7);
  for (const [x] of cols) {
    const cx = x + COLW / 2;
    haze(c, cx, my, 380, 250, BANK.amber, 0.2);
    glow(c, cx, my, 280, BANK.gold, 0.36);
    const fill = c.createLinearGradient(0, ny, 0, ny + NEW);
    fill.addColorStop(0, '#FFE7AE');
    fill.addColorStop(0.5, '#FBC65E');
    fill.addColorStop(1, '#EFA434');
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, ny, COLW, NEW, 7);
    c.fill();
    c.strokeStyle = rgba('#FFF6DC', 0.9);
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(x + 0.6, ny + 0.6, COLW - 1.2, NEW - 1.2, 7);
    c.stroke();
    c.save();
    c.font = `560 46px ${SERIF}`;
    c.letterSpacing = '0.2px';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#3A2203';
    c.fillText('10,000', cx, my + 15.5);
    c.restore();
    // the bloom of the block over itself
    haze(c, cx, my, 230, 90, BANK.hot, 0.16);
  }

  tag(c, 'What the bank owns', LX + COLW / 2, BASE + 46, BANK.dim, 0.9);
  tag(c, 'What it owes', RX + COLW / 2, BASE + 46, BANK.dim, 0.9);
  tag(c, 'A new loan', LX - 30, my + 5, BANK.gold, 0.95, 'right');
  tag(c, 'A new deposit', RX + COLW + 30, my + 5, BANK.gold, 0.95, 'left');

  caption(c, WORDS_BANK, BANK.bg0, BANK.ink);
  grain(c, env, 0.045);
};

export const ROUND1: Still[] = [
  { id: 'pilot-2.4', name: 'Pilot 2.4 · round 1', note: 'Two dozen figures, a grid of points.', paint: paint24 },
  { id: 'pilot-6.3', name: 'Pilot 6.3 · round 1', note: 'Four identical towers around the chip.', paint: paint63 },
  { id: 'bank', name: 'Bank · round 1', note: 'Stacks of blocks, four labels. Placeholder words.', paint: paintBank },
];
