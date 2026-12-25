import { layer, rgba, rr } from '../../../src/engine/draw';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, ask, BALANCE, bank, bend, between, C, clamp, cyc, env, fade, figure, floor, glass, glow, haze, label, lerp, lit, litWith, mirror, mote, motes, noise, note, numberOn, phone, plane, PLANE, rise, seen, shade, slab, stream, TAU, text, thread, TILE, tileAt, vault, type Ctx, type View } from '../light';

/** The floor things stand on, in the shots that have one. */
const FLOOR = 548;

/** The viewer's own guess (1.5), kept marked in the shot after it. */
let guess: number | null = null;

/** How the glass of all the money is seen: further off above the slider (1.4, 1.5), then close (1.6, 1.7). */
const SMALL: View = { near: 262, far: 122, pinch: 0.86 };
const LARGE: View = { near: 474, far: 232, pinch: 0.82 };
/** How tall cash stands, in each. */
const TALL = { small: 44, large: 92 };
/** The middle of everything that is not cash. */
const REST = PLANE.x + PLANE.w * 0.515;

// ---------------------------------------------------------------- 1.2: one light, three shapes

const VAULT = { x: 800, y: 296, R: 188 };
/** A pile of cash: a pyramid of notes, four at the floor. */
const PILE = { x: 800, base: 506, w: 146, n: 10 };
const pileRow = (k: number) => (k < 4 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3);
const pileAt = (k: number): [number, number] => {
  const row = pileRow(k);
  const left = k - [0, 4, 7, 9][row];
  return [PILE.x + (left - (3 - row) / 2) * (PILE.w + 10), PILE.base - 37 - row * 60];
};
/** The promise, as it is left hanging at the end of 1.2 and found again at the start of 1.3. */
const LEFT = [400, 344, 800, 214, 1200, 344] as const;
/** The same light, as specks: each has a place on the vault's door, in the pile of cash and on the thread. */
const cloud = Array.from({ length: 420 }, (_, i) => {
  const n = (k: number) => noise(i * 13 + k);
  const turn = n(1) * TAU;
  const r = n(2) < 0.22 ? VAULT.R * 0.42 * Math.sqrt(n(3)) : VAULT.R * lerp(0.8, 1, n(3));
  const k = i % PILE.n;
  const [px, py] = pileAt(k);
  const u = n(6);
  const [tx, ty] = bend(...LEFT)(u);
  return {
    k,
    u,
    door: [VAULT.x + Math.cos(turn) * r, VAULT.y + Math.sin(turn) * r],
    cash: [px + (n(4) - 0.5) * PILE.w * 0.92, py + (n(5) - 0.5) * PILE.w * 0.44],
    line: [tx, ty + (n(7) - 0.5) * 7],
    r: 2.6 + n(8) * 4.6,
    late: n(9),
    sway: [(n(10) - 0.5) * 170, 26 + n(11) * 110],
  };
});
/** Adrift from one place to the next: it rises, wanders and settles. */
const adrift = (a: number[], b: number[], e: number, sway: number[]): [number, number] => {
  const E = e * e * (3 - 2 * e);
  const lift = Math.sin(Math.PI * e);
  return [lerp(a[0], b[0], E) + lift * sway[0], lerp(a[1], b[1], E) - lift * sway[1]];
};

// ---------------------------------------------------------------- 1.3: the central picture

const BANK = { x: 342, w: 336 };
const APP = { x: 1212, y: 300, h: 430 };
const HELD = [BANK.x, FLOOR - BANK.w * 0.8 - 4, 770, 34, APP.x - APP.h * 0.25 - 3, numberOn(APP.y, APP.h)] as const;

// ---------------------------------------------------------------- 1.4: every promise there is

const HUB = { x: 800, w: 156 };
/** Everyone else's account: two wings of small phones, some nearer than others. */
const accounts = Array.from({ length: 30 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  const [col, row] = [Math.floor(i / 2) % 5, Math.floor(i / 10)];
  const near = noise(i * 5 + 3);
  return {
    x: HUB.x + side * (404 + col * 74 + (noise(i * 5 + 1) - 0.5) * 34),
    y: Math.min(498, 128 + row * 142 + (col % 2) * 46 + (noise(i * 5 + 2) - 0.5) * 60),
    s: lerp(0.62, 1.12, near),
    side,
    order: col + row * 0.7 + noise(i * 5 + 4),
  };
});
/** The pile everyone pictures: a pyramid of notes, widest at the floor. */
const heap = Array.from({ length: 28 }, (_, k) => {
  let row = 0;
  let left = k;
  while (left >= 7 - row) left -= 7 - row++;
  return { row, x: HUB.x + (left - (6 - row) / 2) * 96, y: 482 - row * 38 };
});
const account = (c: Ctx, x: number, y: number, s: number, a: number) => {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= a * lerp(0.6, 1, (s - 0.62) / 0.5);
  haze(c, x, y, 40 * s, 46 * s, C.jade, 0.18);
  rr(c, x - 11 * s, y - 20 * s, 22 * s, 40 * s, 5 * s);
  c.fillStyle = '#082218';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = rgba(C.mint, 0.6);
  c.stroke();
  rr(c, x - 6 * s, y - 5 * s, 12 * s, 4 * s, 2 * s);
  c.fillStyle = C.mint;
  c.fill();
  c.restore();
};
/** The gentle swell that runs through all the money. */
const swell = (i: number, j: number, t: number) => 0.42 + 0.2 * Math.sin(i * 0.21 + j * 0.55 - t * 1.3);
/** Numbers in accounts, never still: here and there one changes. */
const alive = (i: number, j: number, t: number) => {
  const n = noise(i * 13 + j);
  return 0.3 + 0.12 * Math.sin(i * 0.19 + j * 0.6 - t * 1.4) + 0.6 * Math.max(0, Math.sin(n * TAU + t * (0.5 + n * 0.7))) ** 10;
};
/** The cash stands in its own light: three columns in a hundred. */
const sliver = (c: Ctx, view: View, tall: number, a: number) => {
  const [x, y] = seen(view, 0.015, 0.5, tall * 0.5);
  haze(c, x, y, 90, (view.near - view.far) * 0.5 + tall * 0.9, C.jade, 0.2 * a);
};

/** Where the viewer's guess fell: a hairline across the glass, and its name beyond the far edge. */
const guessMark = (c: Ctx, view: View, a: number) => {
  if (guess === null || a <= 0.004) return;
  const [x0, y0] = seen(view, guess / 100, -0.05);
  const [x1, y1] = seen(view, guess / 100, 1.04);
  c.save();
  c.globalAlpha *= a;
  c.lineWidth = 1.6;
  const g = c.createLinearGradient(0, y1 - 26, 0, y0);
  g.addColorStop(0, rgba(C.mint, 0.9));
  g.addColorStop(1, rgba(C.mint, 0.4));
  c.strokeStyle = g;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.lineTo(x1, y1 - 26);
  c.stroke();
  c.restore();
  label(c, `your guess: ${Math.round(guess)}%`, Math.min(1190, Math.max(440, x1)), y1 - 46, a, { col: C.pale });
};

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck lands in your app. Then the question goes looking for it, out into the dark.
  '1.1': lit((c, t, P, f) => {
    const [X, Y, HH] = [800, 296, 452];
    const ny = numberOn(Y, HH);
    const land = P.at(0, 0.45);
    const count = rise(t, land, 1.1);
    const seen = rise(t, P.at(1, 0.1), 0.9);
    const q = rise(t, P.at(2, 0), 1.4);
    const wake = lerp(0.1, 1, rise(t, land - 0.15, 0.7));
    const shine = seen * (0.55 + 0.45 * Math.sin(t * 1.7)) * (1 - 0.5 * q);
    const here = (g: Ctx) => phone(g, X, Y, HH, { a: rise(t, 0.1, 0.9), wake, amount: BALANCE * count, shine });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, here, 0.34);
    // where is it? the question leaves the number and is lost in the dark
    const ends = [[330, 150, 0, 84], [262, 418, 0.9, 62], [1270, 150, 0.45, 70], [1338, 418, 1.35, 54]] as const;
    ends.forEach(([x, y, late, size], i) => {
      const side = x < X ? -1 : 1;
      const out = rise(t, P.at(2, 0.05) + late * 0.35, 1.5);
      const path = bend(X + side * 124, ny + (y < 300 ? -30 : 40), (X + x) / 2, y < 300 ? y - 30 : y + 40, x - side * 60, y);
      thread(c, path, t + i * 1.7, { a: 0.85 * q, to: out, flow: 0.2, beads: 2, fine: 0.8, lost: true });
      ask(c, x, y, size, t + i * 1.3, rise(t, P.at(2, 0.3) + late * 0.35, 1) * lerp(0.6, 1, (size - 54) / 30));
    });
    here(c);
    // the paycheck, on its way down
    const fall = rise(t, 0.35, land - 0.3);
    const py = lerp(-50, ny, fall);
    const gone = rise(t, land - 0.12, 0.4);
    fade(c, rise(t, 0.3, 0.3) * (1 - gone), () => {
      haze(c, X, py - 70, 34, 150, C.jade, 0.18 * (1 - fall));
      about(c, X, py, { s: 1 - 0.3 * gone }, () => {
        slab(c, X - 84, py - 26, 168, 52, { r: 26 });
        text(c, 'paycheck', X, py + 1, 24, { col: '#063A29', weight: 620 });
      });
    });
    // it arrives: one soft ring of light through the glass
    const ring = clamp((t - land + 0.05) / 1.6);
    if (ring > 0 && ring < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (1 - ring) ** 2 * 0.3;
      c.strokeStyle = C.mint;
      c.lineWidth = 2 + 10 * (1 - ring);
      c.beginPath();
      c.arc(X, ny, 40 + 330 * (1 - (1 - ring) ** 3), 0, TAU);
      c.stroke();
      c.restore();
      glow(c, X, ny, 260, C.jade, 0.16 * (1 - ring) ** 3);
    }
  }),

  // A vault's door, then a pile of cash with your name on it: each comes apart into the same
  // drifting light. What it settles as is a thread: a promise.
  '1.2': lit((c, t, P, f) => {
    const tA = P.at(0, 0.74);
    const tB = P.at(1, 0.93);
    const tC = P.at(2, 0.06);
    const comes = (k: number) => tA + 1.2 + pileRow(k) * 0.22 + (k % 4) * 0.06;
    const goes = (k: number) => tB + (3 - pileRow(k)) * 0.16 + (k % 4) * 0.05;
    const door = (g: Ctx) => about(g, VAULT.x, VAULT.y, { s: lerp(0.95, 1, rise(t, 0.1, 1.4)) }, () => vault(g, VAULT.x, VAULT.y, VAULT.R, t * 0.42, rise(t, 0.1, 0.7) * (1 - rise(t, tA, 0.9))));
    const pile = (g: Ctx) => {
      for (let k = 0; k < PILE.n; k++) {
        const [x, y] = pileAt(k);
        const inn = rise(t, comes(k), 0.5);
        const out = rise(t, goes(k), 0.45);
        note(g, f, x, y - 22 * (1 - inn) - 40 * out, PILE.w, { a: inn * (1 - out) });
      }
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, (g) => (door(g), pile(g)), 0.3);
    door(c);
    pile(c);
    // with your name on it
    fade(c, rise(t, P.at(1, 0.5), 0.6) * (1 - rise(t, tB - 0.2, 0.4)), () => {
      const [x, y] = [PILE.x, pileAt(5)[1]];
      shade(c, x, y, 150, 60, C.night, 0.7);
      rr(c, x - 84, y - 23, 168, 46, 23);
      c.fillStyle = '#062018';
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = rgba(C.mint, 0.65);
      c.stroke();
      text(c, 'your name', x, y + 1, 23, { col: C.pale });
    });
    // what is left
    const grow = rise(t, tC, 1.3);
    const sway = Math.sin(t * 0.8) * 5;
    thread(c, bend(LEFT[0], LEFT[1], LEFT[2], LEFT[3] + sway, LEFT[4], LEFT[5]), t, { a: grow, from: 0.5 - 0.5 * grow, to: 0.5 + 0.5 * grow, beads: 4, flow: 0.13, fine: 1.25 });
    label(c, 'a promise', 800, 352, rise(t, tC + 0.7, 0.8), { size: 34, col: C.pale });
    // the light itself, between one shape and the next
    motes(c);
    for (const [i, p] of cloud.entries()) {
      const spark = 0.72 + 0.28 * Math.sin(t * 4 + i);
      const s1 = tA + 0.05 + p.late * 0.75;
      const e1 = clamp((t - s1) / (comes(p.k) + 0.3 - s1));
      if (e1 > 0 && e1 < 1) {
        const [x, y] = adrift(p.door, p.cash, e1, p.sway);
        mote(c, x, y, p.r, clamp(e1 / 0.18) * clamp((1 - e1) / 0.16) * spark);
      }
      const s2 = goes(p.k) + p.late * 0.3;
      const e2 = clamp((t - s2) / Math.max(1.15, tC + 0.3 + Math.abs(p.u - 0.5) * 1.9 - s2));
      if (e2 > 0 && e2 < 1) {
        const [x, y] = adrift(p.cash, p.line, e2, p.sway);
        mote(c, x, y, p.r, clamp(e2 / 0.14) * clamp((1 - e2) / 0.2) * spark);
      }
    }
    c.restore();
  }),

  // The central picture is born: the number in your app is a thread of light from your bank to you.
  '1.3': lit((c, t, P, f) => {
    const open = rise(t, 0.1, 1.6);
    const asks = P.at(0, 0.72);
    const owes = rise(t, P.at(1, 0.3), 0.9);
    const m = (k: number) => lerp(LEFT[k], HELD[k], open) + (k === 3 ? Math.sin(t * 0.8) * 5 : 0);
    const things = (g: Ctx) => {
      bank(g, BANK.x, FLOOR, BANK.w, { a: rise(t, 0.25, 1.1), on: 0.88 - 0.28 * owes });
      phone(g, APP.x, APP.y, APP.h, { a: rise(t, 0.35, 1.1), shine: 0.5 + 0.4 * Math.sin(t * 1.7) });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    things(c);
    thread(c, bend(m(0), m(1), m(2), m(3), m(4), m(5)), t, { beads: 4, flow: 0.13, fine: 1.25 });
    label(c, 'a promise', lerp(800, 772, open), lerp(352, 204, open), 1, { size: lerp(34, 30, open), col: C.pale });
    label(c, 'your bank', BANK.x, FLOOR + 36, rise(t, 0.8, 0.8), { size: 24, col: C.pale });
    label(c, 'you', APP.x, FLOOR + 36, rise(t, 0.9, 0.8), { size: 24, col: C.pale });
    // whenever you ask: you call, and it pays
    const [x0, x1, y] = [BANK.x + BANK.w / 2 + 34, APP.x - APP.h * 0.25 - 30, 446];
    stream(t, asks, 3.6, 3.2, (u) => {
      const go = clamp(u / 0.4);
      const back = clamp((u - 0.48) / 0.52);
      if (go < 1) {
        const x = lerp(x1, x0, go * go * (3 - 2 * go));
        glow(c, x, y, 34, C.jade, 0.4 * env(go));
        c.save();
        c.globalAlpha = env(go);
        c.lineWidth = 2.4;
        c.strokeStyle = C.mint;
        c.beginPath();
        c.arc(x, y, 11, 0, TAU);
        c.stroke();
        c.restore();
      }
      if (back > 0) note(c, f, lerp(x0, x1, back * back * (3 - 2 * back)), y, 92, { a: env(back, 0.16) });
    });
    // to the bank, the same number is something it owes
    fade(c, owes, () => {
      const [x, yy] = [BANK.x, FLOOR - 118];
      shade(c, x, yy, 190, 110, C.night, 0.8);
      rr(c, x - 112, yy - 54, 224, 108, 16);
      c.fillStyle = '#06201A';
      c.fill();
      c.lineWidth = 1.8;
      c.strokeStyle = rgba(C.mint, 0.55 + 0.25 * Math.sin(t * 1.7));
      c.stroke();
      label(c, 'owes you', x, yy - 24, 1, { size: 21 });
      figure(c, BALANCE.toLocaleString('en-US'), x, yy + 16, 44, { col: C.mint, glow: 0.5 });
    });
  }),

  // From one promise to all of them, and the pile of cash everyone pictures behind them. Then: let's
  // check. Every account and every note is gathered into one field: all the money in a country.
  '1.4': lit((c, t, P, f) => {
    const doubt = rise(t, P.at(1, 0), 0.8);
    const t0 = P.at(2, 0.02);
    const all = rise(t, t0, 1.1);
    const top = FLOOR - HUB.w * 0.8;
    if (all < 1) {
      const scene = (g: Ctx, mirrored = false) => {
        // the pile, as everyone pictures it: not quite there
        if (!mirrored)
          layer(g, lerp(0.5, 0.26, doubt) * (1 - all), (h) => {
            for (const [k, n] of heap.entries()) {
              const u = rise(t, P.at(0, 0.3) + n.row * 0.24 + noise(k) * 0.25, 0.7);
              note(h, f, n.x, n.y - 34 * (1 - u) + Math.sin(t * 1.2 + k * 0.7) * 1.5, 90, { a: u });
            }
          });
        g.save();
        g.globalAlpha *= 1 - all;
        for (const [i, p] of accounts.entries()) {
          const out = rise(t, 0.25 + p.order * 0.2, 1.3);
          // (they leave from all along the roof: thirty threads from one point would burn white there)
          const path = bend(HUB.x + p.side * lerp(8, 70, noise(i * 5 + 7)), top - 2, HUB.x + (p.x - HUB.x) * 0.38, Math.min(top, p.y) - 150, p.x - p.side * 12 * p.s, p.y);
          thread(g, path, t + i * 0.9, { a: 0.55 * lerp(0.55, 1, (p.s - 0.62) / 0.5), to: out, fine: 0.55, beads: 1, flow: 0.2 });
          account(g, p.x, p.y, p.s, rise(t, 0.9 + p.order * 0.2, 0.7));
        }
        bank(g, HUB.x, FLOOR, HUB.w, { a: rise(t, 0.1, 0.8), on: 0.85 });
        g.restore();
      };
      floor(c, FLOOR, 800, 1 - all);
      mirror(c, f, FLOOR, (g) => scene(g, true), 0.26 * (1 - all));
      scene(c);
      ask(c, HUB.x, 152, 130, t, doubt * (1 - all));
    }
    // all the money in the country, counted: every tile finds its place on the glass
    glass(c, SMALL, all);
    if (all > 0) {
      c.save();
      c.fillStyle = C.mint;
      for (let i = 0; i < PLANE.cols; i++)
        for (let j = 0; j < PLANE.rows; j++) {
          const n = i * PLANE.rows + j;
          const e = clamp((t - (t0 + 0.25 + i * 0.007 + noise(n) * 0.55)) / 1.7);
          if (e <= 0) continue;
          const E = 1 - (1 - e) ** 3;
          const from = noise(n + 4000) < 0.55 ? heap[Math.floor(noise(n + 7000) * heap.length)] : accounts[Math.floor(noise(n + 7000) * accounts.length)];
          const q = tileAt(SMALL, i, j);
          const sx = from.x + (noise(n + 100) - 0.5) * 70;
          const sy = from.y + (noise(n + 200) - 0.5) * 30 - Math.sin(Math.PI * E) * (noise(n + 300) - 0.3) * 70;
          c.globalAlpha = clamp(e / 0.2) * clamp(swell(i, j, t) * 0.8) * TILE;
          c.beginPath();
          for (let k = 0; k < 4; k++) {
            const [hx, hy] = [(k === 1 || k === 2 ? 3 : -3) + sx, (k < 2 ? 3 : -3) + sy];
            c.lineTo(lerp(hx, q[k * 2], E), lerp(hy, q[k * 2 + 1], E));
          }
          c.fill();
        }
      c.restore();
    }
    label(c, 'all the money in a country', 800, SMALL.near + 44, rise(t, t0 + 2.1, 0.8), { size: 24 });
    // what share is cash?
    fade(c, rise(t, P.at(2, 0.6), 0.9), () => {
      note(c, f, 736, 442, 150, { turn: Math.sin(t * 1.1) * 0.05 });
      ask(c, 892, 442, 112, t);
    });
  }),

  // Touch moment: guess the share of cash. The glass is the scale: up to your guess, the money
  // stands up as cash. Then the answer: all but a sliver of it sinks back into light.
  '1.5': litWith((ctx) => {
    const touch = ctx.shot.touch;
    if (touch?.kind !== 'guess-reveal') throw new Error('1.5 is the guess');
    const [lo, hi] = (ctx.shot.label ?? '').split(' · ');
    let pos = 0.5;
    let touched = false;
    /** The moment the answer came, on the shot's clock (the last frame's time, when it came). */
    let shownAt = -1;
    let now = 0;
    guess = null;
    const handle = guessReveal(ctx, {
      x: PLANE.x,
      y: 296,
      w: PLANE.w,
      rows: { slider: 150, button: 244 },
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
        shownAt = now;
        ctx.repaint();
      },
    });
    ctx.touch(handle);
    return (c, t, _P, f) => {
      now = t;
      const sweep = cyc(t, 5.5) * 1.5 - 0.25;
      // (frozen for a photograph, the answer has already landed)
      const since = shownAt < 0 ? -1 : f.live ? t - shownAt : 9;
      const tall = (i: number) => {
        const mine = touched ? clamp((pos * 100 - i) / 2.5) : 0;
        if (since < 0) return TALL.small * mine * mine * (3 - 2 * mine);
        return TALL.small * (i < touch.answer ? lerp(mine, 1, rise(since, 0.5, 0.6)) : mine * (1 - rise(since, Math.max(0, pos * 100 - i) * 0.006, 0.7)));
      };
      glass(c, SMALL);
      if (since >= 0) sliver(c, SMALL, TALL.small, rise(since, 0.5, 0.8));
      plane(c, SMALL, (i, j) => swell(i, j, t) * 0.8 + (touched ? 0 : 0.34 * Math.exp(-(((i / 100 - sweep) * 13) ** 2))), tall);
    };
  }),

  // The reveal: a sliver of cash you can hold, standing solid on the glass. Everything else is only
  // numbers: light in the glass, and never still. The guess stays marked.
  '1.6': lit((c, t, P, f) => {
    const grow = rise(t, 0.2, 1.4);
    const view = between(SMALL, LARGE, grow);
    const lit3 = rise(t, P.at(0, 0.3), 0.9);
    const rest = rise(t, P.at(1, 0.05), 1.2);
    const tall = lerp(TALL.small, TALL.large, grow) * (guess === null ? rise(t, 0.5, 1) : 1);
    glass(c, view);
    sliver(c, view, tall, 1);
    plane(c, view, (i, j) => lerp(swell(i, j, t) * 0.8, alive(i, j, t), rest), (i) => (i < 3 ? tall : 0));
    figure(c, '≈ 3%', 184, 292, 68, { a: lit3, glow: 0.5 });
    label(c, 'cash you can hold', 184, 346, lit3);
    fade(c, lit3, () => note(c, f, 184, 418, 104, { turn: Math.sin(t * 1.2) * 0.07 }));
    guessMark(c, view, grow);
    fade(c, rest, () => {
      const [, y] = seen(LARGE, 0.5, 0.42);
      shade(c, REST, y, 330, 60, C.night, 0.9);
      text(c, 'numbers in bank accounts', REST, y, 34, { col: C.pale });
    });
  }),

  // The sliver was printed. The rest goes dark: where did it come from?
  '1.7': lit((c, t, P, f) => {
    const dark = rise(t, P.at(1, 0), 1.3);
    glass(c, LARGE);
    sliver(c, LARGE, TALL.large, 1);
    plane(c, LARGE, (i, j) => lerp(alive(i, j, t), 0.5 * Math.max(0, Math.sin(noise(i * 13 + j) * TAU + t * 0.9)) ** 6, dark), (i) => (i < 3 ? TALL.large : 0));
    // printed: note after note, down onto the sliver
    label(c, 'printed', 184, 300, rise(t, 0.3, 0.8), { size: 26, col: C.pale });
    stream(t, 0.7, 1.2, 2.6, (u, k) => {
      const E = u * u * (3 - 2 * u);
      const [x, y] = seen(LARGE, 0.015, 0.15 + (k % 4) * 0.22, TALL.large);
      note(c, f, lerp(184, x, E), lerp(372, y, E) - Math.sin(Math.PI * E) * 70, lerp(104, 24, E), { a: env(u, 0.18), turn: (1 - E) * 0.12 * Math.sin(k * 2.1) });
    });
    fade(c, dark, () => {
      const [, y] = seen(LARGE, 0.5, 0.42);
      shade(c, REST, y - 10, 150, 130, C.night, 0.85);
      ask(c, REST, y - 10, 190, t);
    });
  }),
};
