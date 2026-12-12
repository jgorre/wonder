/**
 * Art direction v1, round 2: the same three stills, now with air around them.
 *
 * Every frame sits in the engine's shared atmosphere layer (src/engine/atmosphere.ts): haze,
 * guide rings, bokeh, dust, bloom and grain, tinted by the topic's palette. The frames
 * themselves only paint their handful of things.
 */
import { atmosphere, type AirPalette } from '../../engine/atmosphere';
import { cached, circle, H, offscreen, prng, rgba, W, type Ctx } from '../canvas';
import { glow, haze, streak } from '../lumen/kit';
import type { Painter } from '../types';
import { BANK, caption, CHIP, quad, SERIF, tag, WORDS_24, WORDS_63, WORDS_BANK, type Pt, type Still } from './shared';

/** The chip topic's air: blue and violet, with the warm of a hot filament as its one accent. */
const CHIP_AIR: AirPalette = {
  bg0: CHIP.bg0,
  bg1: CHIP.bg1,
  tint: '#221C74',
  orbs: ['#8E86F0', CHIP.blue, '#58C8FF'],
  accent: '#FFB23E',
  line: '#9A93FF',
  dust: CHIP.pale,
};
/** The bank topic's air: deep green, with gold in it. */
const BANK_AIR: AirPalette = {
  bg0: BANK.bg0,
  bg1: BANK.bg1,
  tint: '#10301F',
  orbs: ['#F2A63C', '#4FA57C', '#FFD9A0'],
  accent: '#E99A2B',
  line: '#E9C877',
  dust: BANK.hot,
};

const WARM = { amber: '#FF9E2C', gold: '#FFCB6B', hot: '#FFF2D8' };

// ---------------------------------------------------------------- 1 · pilot 2.4

const paint24: Painter = (c, env) => {
  const LX = 428;
  const RX = 1172;
  const CY = 322;
  const R = 236;
  const air = atmosphere({
    palette: CHIP_AIR,
    seed: 24,
    light: [W / 2 + 80, CY],
    reach: 900,
    haze: 0.6,
    guides: [{ ring: [LX, CY, R + 34] }, { ring: [RX, CY, R + 34] }],
    clear: [[LX, CY, R - 20], [RX, CY, R + 10]],
    orbs: 11,
    bloom: 0.5,
  });
  air.behind(c, env);

  // Right: the army. Thousands of tiny cool points, each one faint; together they blaze.
  const army = cached(`v1r2-army-${Math.round(env.k * 100)}`, () => {
    const [cv, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);
    const rand = prng(24);
    const STEP = 7.6;
    const ROW = STEP * 0.866;
    for (let j = -Math.ceil(R / ROW); j <= R / ROW; j++)
      for (let i = -Math.ceil(R / STEP) - 1; i <= R / STEP + 1; i++) {
        const x = i * STEP + (j & 1 ? STEP / 2 : 0);
        const y = j * ROW;
        const d = Math.hypot(x, y) / R;
        if (d > 1) continue;
        // an even field that thins only at the very rim
        const edge = Math.min(1, (1 - d) / 0.07);
        const b = (0.45 + rand() * 0.55) * edge;
        const cool = rand() < 0.5 ? CHIP.blue : CHIP.violet;
        // each one a faint point; towards the middle their light runs together
        const mid = (1 - d * d) ** 2;
        glow(g, RX + x, CY + y, 6 + 9 * mid, cool, (0.2 + 0.16 * mid) * b);
        g.fillStyle = rgba(CHIP.pale, 0.62 * b);
        circle(g, RX + x, CY + y, 0.9);
        g.fill();
      }
    return cv;
  });
  haze(c, RX, CY, R * 2.1, R * 2.1, CHIP.blue, 0.16);
  c.drawImage(army, 0, 0, W, H);
  haze(c, RX, CY, R * 1.1, R * 1.1, CHIP.pale, 0.26);
  haze(c, RX, CY, R * 0.75, R * 0.75, CHIP.hot, 0.2);

  // Left: the geniuses. A few large warm lights, each one plainly brilliant on its own.
  const rand = prng(7);
  const stars: [number, number, number][] = [[0, 0, 1.25]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.42 + (rand() - 0.5) * 0.3;
    const d = 142 + (rand() - 0.5) * 34;
    stars.push([Math.cos(a) * d, Math.sin(a) * d, 0.78 + rand() * 0.34]);
  }
  for (const [dx, dy, s] of stars) {
    const x = LX + dx;
    const y = CY + dy;
    glow(c, x, y, 150 * s, WARM.amber, 0.42);
    glow(c, x, y, 74 * s, WARM.gold, 0.85);
    glow(c, x, y, 34 * s, WARM.hot, 1);
    streak(c, x, y, 118 * s, 5, WARM.hot, 0.8);
    streak(c, x, y, 4, 78 * s, WARM.hot, 0.5);
    c.fillStyle = '#FFFFFF';
    circle(c, x, y, 7.5 * s);
    c.fill();
  }

  air.over(c, env);
  tag(c, 'A normal chip', LX, 612, '#E7C58E', 0.9);
  tag(c, 'An AI chip', RX, 612, CHIP.pale, 0.95);
  caption(c, WORDS_24, CHIP.bg0, CHIP.ink);
  air.grain(c, env);
};

// ---------------------------------------------------------------- 2 · pilot 6.3

const paint63: Painter = (c, env) => {
  const CX = 800;
  const CY = 418;
  const S = 88;
  const P = (x: number, y: number, z = 0): Pt => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S];
  /** A box seen from the diorama angle: its top, its +y face (screen left) and its +x face (screen right). */
  const box = (g: Ctx, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: string | CanvasGradient, left: string | CanvasGradient, right: string | CanvasGradient) => {
    quad(g, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), left);
    quad(g, P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), right);
    quad(g, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), top);
  };
  const CZ = 0.26;
  const [hx, hy] = P(0, 0, CZ);

  // a circle on the ground is this ellipse on screen
  const ground = (rho: number) => ({ ring: [CX, CY, rho * S * 1.2247] as [number, number, number], squash: 0.5774 });
  const air = atmosphere({
    palette: CHIP_AIR,
    seed: 63,
    light: [hx, hy],
    reach: 720,
    haze: 0.7,
    guides: [ground(4.75), ground(6.4)],
    bloom: 0.45,
  });
  air.behind(c, env);

  // Four towers, none quite like the next: how many floors, and which floors are busy.
  const TOWERS: { x: number; y: number; side: 'x' | 'y'; floors: number; busy: number[] }[] = [
    { x: -0.78, y: -2.75, side: 'y', floors: 13, busy: [2, 9] },
    { x: 0.78, y: -2.75, side: 'y', floors: 9, busy: [5] },
    { x: -2.75, y: -0.78, side: 'x', floors: 11, busy: [1, 6] },
    { x: -2.75, y: 0.78, side: 'x', floors: 8, busy: [3] },
  ];
  const HALF = 0.37; // half a tower's footprint
  const LANES = [-0.24, -0.08, 0.08, 0.24];
  /** A point on a tower's lane, u = 0 at the tower and 1 at the chip's edge. */
  const lane = (t: (typeof TOWERS)[number], j: number, u: number): Pt => {
    const from = -2.75 + HALF;
    const along = from + (-1 - from) * u;
    return t.side === 'y' ? P(t.x + LANES[j], along) : P(along, t.y + LANES[j]);
  };

  // The plate and everything standing on it never changes: painted once.
  const still = cached(`v1r2-plate-${Math.round(env.k * 100)}`, () => {
    const [cv, g] = offscreen(W * env.k, H * env.k);
    g.scale(env.k, env.k);

    // the thin silicon plate, with the fine wiring of the bridge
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
    // the lanes that carry data from each tower to the chip
    g.strokeStyle = rgba(CHIP.pale, 0.4);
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

    // the memory towers: thin floors on a plinth, with light in every gap between them
    const FLOOR = 0.105;
    const GAP = 0.05;
    const rand = prng(630);
    for (const t of [...TOWERS].sort((a, b) => a.x + a.y - (b.x + b.y))) {
      const [bx, by] = P(t.x, t.y);
      const z0 = 0.06; // the plinth's height
      const topZ = z0 + t.floors * (FLOOR + GAP) - GAP;
      g.save();
      g.globalAlpha = 0.55;
      g.fillStyle = '#02020E';
      g.beginPath();
      g.ellipse(bx, by + 4, 80, 42, 0, 0, Math.PI * 2);
      g.filter = 'blur(10px)';
      g.fill();
      g.restore();
      // the plinth: a little wider than the tower, its near edges catching the light
      const PL = HALF + 0.07;
      box(g, t.x - PL, t.y - PL, t.x + PL, t.y + PL, 0, z0, '#34328F', '#1A1958', '#141347');
      g.strokeStyle = rgba(CHIP.pale, 0.5);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(...P(t.x - PL, t.y + PL, z0));
      g.lineTo(...P(t.x + PL, t.y + PL, z0));
      g.lineTo(...P(t.x + PL, t.y - PL, z0));
      g.stroke();
      // the lit core seen through the gaps: hottest low down, where the data leaves
      const i = 0.04;
      const core = g.createLinearGradient(0, by - topZ * S, 0, by + 30);
      core.addColorStop(0, '#5F58D6');
      core.addColorStop(0.55, '#8480F0');
      core.addColorStop(1, '#C4C8FF');
      box(g, t.x - HALF + i, t.y - HALF + i, t.x + HALF - i, t.y + HALF - i, z0, topZ - 0.02, core, core, core);
      for (let f = 0; f < t.floors; f++) {
        const z = z0 + f * (FLOOR + GAP);
        const last = f === t.floors - 1;
        // no two floors take the light quite alike
        const v = 0.82 + rand() * 0.3;
        // the face turned to the chip takes its light, more of it lower down; the other stays in shadow
        const up = f / (t.floors - 1);
        const lit = g.createLinearGradient(0, by - (z + FLOOR) * S, 0, by - z * S + 40);
        lit.addColorStop(0, rgba('#5049BE', v));
        lit.addColorStop(1, rgba('#2F2C8C', v));
        const shade = up > 0.5 ? '#0E0D30' : '#12113A';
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
        const z = z0 + f * (FLOOR + GAP) + FLOOR + GAP / 2;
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
    }

    // the chip: a low slab, its face alight
    const C = 1;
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
    const die = g.createRadialGradient(hx, hy, 0, hx, hy, 150);
    die.addColorStop(0, '#D6D2FF');
    die.addColorStop(0.3, '#8E84FF');
    die.addColorStop(1, '#4038B4');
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

  // The chip's core is the brightest thing in the frame, by a distance.
  haze(c, hx, hy, 480, 270, CHIP.violet, 0.14);
  haze(c, hx, hy, 230, 132, CHIP.blue, 0.26);
  streak(c, hx, hy, 110, 62, CHIP.hot, 0.5);
  streak(c, hx, hy, 46, 26, '#FFFFFF', 0.9);
  streak(c, hx, hy, 520, 6, CHIP.pale, 0.36);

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
        tail.addColorStop(1, rgba(CHIP.hot, 0.9));
        c.strokeStyle = tail;
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(tx, ty);
        c.lineTo(x, y);
        c.stroke();
        glow(c, x, y, 20, CHIP.pale, 0.9);
        c.fillStyle = '#FFFFFF';
        circle(c, x, y, 2.4);
        c.fill();
      }
  c.restore();

  air.over(c, env);
  caption(c, WORDS_63, CHIP.bg0, CHIP.ink);
  air.grain(c, env);
};

// ---------------------------------------------------------------- 3 · bank

const paintBank: Painter = (c, env) => {
  const COLW = 300;
  const XS = [W / 2 - 240, W / 2 + 240]; // column centres
  const BASE = 566;
  const OLD = 206;
  const NEW = 104;
  const ny = BASE - OLD - 10 - NEW;
  const my = ny + NEW / 2;

  const air = atmosphere({
    palette: BANK_AIR,
    seed: 11,
    light: [W / 2, my],
    reach: 800,
    haze: 0.8,
    // rings of light leaving the place where the money appeared
    guides: [{ ring: [W / 2, my, 452] }, { ring: [W / 2, my, 640] }],
    clear: XS.map((x) => [x, (ny + BASE) / 2, 215] as [number, number, number]),
    orbs: 11,
    bloom: 0.5,
  });
  air.behind(c, env);

  // What was already on the books: one calm slab a side, the same height, lit from above by the new money.
  for (const x of XS) {
    const fill = c.createLinearGradient(0, BASE - OLD, 0, BASE);
    fill.addColorStop(0, '#3B5330');
    fill.addColorStop(0.16, '#17402E');
    fill.addColorStop(1, '#0B2218');
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x - COLW / 2, BASE - OLD, COLW, OLD, 12);
    c.fill();
    const edge = c.createLinearGradient(x - COLW / 2, 0, x + COLW / 2, 0);
    edge.addColorStop(0, rgba(BANK.gold, 0));
    edge.addColorStop(0.5, rgba(BANK.hot, 0.55));
    edge.addColorStop(1, rgba(BANK.gold, 0));
    c.fillStyle = edge;
    c.fillRect(x - COLW / 2 + 12, BASE - OLD, COLW - 24, 1.2);
  }

  // The new 10,000: on both sides at once, and the only light there is. A calm flash:
  // a hot heart, a long flare through both, a wide warm fall-off.
  // (on green, yellow light turns lime: the fall-off is a deep orange, so it stays gold)
  const EMBER = '#FF7A1A';
  streak(c, W / 2, my, 1000, 22, EMBER, 0.75);
  streak(c, W / 2, my, 600, 4.5, BANK.hot, 0.7);
  for (const x of XS) {
    glow(c, x, my, 500, EMBER, 0.72);
    glow(c, x, my, 260, BANK.amber, 0.42);
    streak(c, x, my, 4, 210, BANK.hot, 0.32);
    const fill = c.createRadialGradient(x, my, 0, x, my, COLW * 0.62);
    fill.addColorStop(0, '#FFDF9C');
    fill.addColorStop(0.5, '#F2B244');
    fill.addColorStop(1, '#D98A1E');
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x - COLW / 2, ny, COLW, NEW, 12);
    c.fill();
  }

  air.over(c, env);
  // the number goes on after the bloom, so it stays ink on gold
  for (const x of XS) {
    c.save();
    c.font = `560 50px ${SERIF}`;
    c.letterSpacing = '0.2px';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#3A2203';
    c.fillText('10,000', x, my + 17);
    c.restore();
  }
  tag(c, 'What the bank owns', XS[0], BASE + 44, BANK.dim, 0.95);
  tag(c, 'What it owes', XS[1], BASE + 44, BANK.dim, 0.95);
  caption(c, WORDS_BANK, BANK.bg0, BANK.ink);
  air.grain(c, env);
};

export const ROUND2: Still[] = [
  { id: 'r2-pilot-2.4', name: 'Pilot 2.4 · round 2', note: 'A few brilliant warm lights; thousands of faint cool points.', paint: paint24 },
  { id: 'r2-pilot-6.3', name: 'Pilot 6.3 · round 2', note: 'Towers of different heights, light between the floors, the core hottest.', paint: paint63 },
  { id: 'r2-bank', name: 'Bank · round 2', note: 'Two slabs and the new 10,000, radiating. Placeholder words.', paint: paintBank },
];
