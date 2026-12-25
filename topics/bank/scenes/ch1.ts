/**
 * bank, Chapter 1: Your money isn't in the bank. Produced (light.ts): drawn in light on a green
 * night. The chapter is one picture that keeps changing: each shot opens on the frame the one
 * before it ended on.
 *
 *   1.1  the paycheck falls into the app as light; the number; two questions reach into the dark
 *   1.2  one question becomes a vault (empty), the other a pile of cash (it lifts away); the
 *        number is left, and goes hollow: a promise
 *   1.3  the promise is a thread from your bank to you; ask, and it pays
 *   1.4  the view draws back to every promise in a country, and the pile everyone pictures
 *        behind them; then all of it is gathered and counted: the field
 *   1.5  the guess, on the field itself
 *   1.6  three columns of a hundred are solid; the rest turn into numbers
 *   1.7  the sliver was printed; the rest goes dark around a question
 */
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, along, ask, BALANCE, cached, clamp, ease, env, fade, figure, fit, G, haze, heading, hub, label, land, lerp, lit, money, mote, noise, note, offscreen, phone, prng, rise, seg, shade, shot, shotWith, stream, TAU, thread, write, type Ctx, type Frame, type Pt } from '../light';

/** The viewer's own guess (1.5), kept marked in the shots after it. */
let guess: number | null = null;

// ---------------------------------------------------------------- 1.1 and 1.2: the number, and where it might be

/** Where the phone stands, and how far it steps back when the question is asked. */
const HOME: Pt = [800, 310];
const BACK = 0.7;
/** The two places the question looks: they become the vault and the pile. */
const SEEK: { a: Pt; q: Pt; b: Pt; at: Pt }[] = [
  { a: [708, 302], q: [600, 232], b: [474, 306], at: [416, 316] },
  { a: [892, 302], q: [1000, 232], b: [1126, 306], at: [1184, 316] },
];

/** A dotted thread reaching out from the number, with a point of light running along it. */
function seek(c: Ctx, k: (typeof SEEK)[number], t: number, drawn: number) {
  if (drawn <= 0.002) return;
  thread(c, k.a, k.q, k.b, { drawn, a: 0.85, w: 2.8, dash: [0.1, 11], off: t * 9, skirt: 0.7 });
  stream(t, 0, 2.7, 1.7, (u, n) => {
    const p = along(k.a, k.q, k.b, ease.sine(u) * drawn);
    mote(c, p[0], p[1], 2.6, env(u, 0.2) * seg(drawn, 0.5, 1) * (n >= 0 ? 0.9 : 0));
  });
}

/** The vault: a frame, a round door with a wheel. `open` swings the door on its hinge. */
function vault(c: Ctx, x: number, y: number, a: number, spin: number, open: number) {
  if (a <= 0.004) return;
  const R = 86;
  lit(c, (c) => c.roundRect(x - 118, y - 118, 236, 236, 26), { a, w: 2.4 });
  // the doorway, once the door is off it
  lit(c, (c) => c.arc(x, y, R, 0, TAU), { a: a * 0.4 * open, w: 1.6, skirt: 0.4 });
  const door = (c: Ctx) => {
    c.save();
    c.translate(x - R, y);
    c.scale(lerp(1, 0.12, open), 1);
    c.translate(R, 0);
    c.moveTo(R, 0);
    c.arc(0, 0, R, 0, TAU);
    c.moveTo(22, 0);
    c.arc(0, 0, 22, 0, TAU);
    for (let i = 0; i < 3; i++) {
      const w = spin * TAU * 0.8 + (i * TAU) / 6;
      c.moveTo(-Math.cos(w) * 40, -Math.sin(w) * 40);
      c.lineTo(Math.cos(w) * 40, Math.sin(w) * 40);
    }
    c.restore();
  };
  lit(c, door, { a, w: 2.4 });
}

/** The pile of cash everyone pictures: a stack of notes, each lying on the one below. */
const PILE = { x: 1184, base: 418, dy: 14, w: 140, n: 9 };

// ---------------------------------------------------------------- 1.3: the promise, from your bank to you

const BANK = { x: 370, y: 310, r: 118 };
const APP = { x: 1190, y: 310, h: 380 };
/** The promise: a thread from the bank to you. */
const TIE: [Pt, Pt, Pt] = [
  [504, 296],
  [790, 118],
  [1076, 296],
];
/** Where the number rests when it is alone (the end of 1.2), and where its name sits. */
const ALONE = { x: 800, y: 296, size: 120, name: 398 };

// ---------------------------------------------------------------- 1.4: every promise in a country

/** How far the view draws back, and the point it draws back from. */
const FAR = 0.2;
const FOCUS: Pt = [785, 191.25];
/** Where a point of 1.3's picture is when the view has drawn back to z (1: not at all). */
const seen = (p: Pt, z: number): Pt => [FOCUS[0] + (p[0] - FOCUS[0]) * z, FOCUS[1] + (p[1] - FOCUS[1]) * z];
/** Where a point of the wide picture is, on the way out to it. */
const wide = (p: Pt, z: number): Pt => seen(p, z / FAR);

interface Hub {
  at: Pt;
  r: number;
  accounts: Pt[];
}
/** The country: banks, and around each the people it has made a promise to. The first is yours. */
const COUNTRY: Hub[] = (() => {
  const r = prng(23);
  const yours = seen([BANK.x, BANK.y], FAR);
  const hubs: [number, number, number][] = [
    [yours[0], yours[1], BANK.r * FAR],
    [258, 156, 17],
    [470, 318, 19],
    [1040, 122, 20],
    [1268, 290, 19],
    [972, 336, 15],
    [1452, 132, 14],
    [146, 326, 13],
    [1486, 352, 12],
  ];
  return hubs.map(([x, y, rad], h) => {
    const accounts: Pt[] = h === 0 ? [seen([APP.x, APP.y], FAR)] : [];
    const n = Math.round(rad * 2.5 + r() * 10);
    for (let tries = 0; accounts.length < n && tries < 900; tries++) {
      const w = r() * TAU;
      const d = rad + 20 + r() ** 0.8 * rad * 6.2;
      const p: Pt = [x + Math.cos(w) * d, y + Math.sin(w) * d * 0.86];
      if (p[0] < 26 || p[0] > 1574 || p[1] < 34 || p[1] > 408) continue;
      // (keep the air clear around a neighbouring bank)
      if (hubs.some(([hx, hy, hr], o) => o !== h && Math.hypot(p[0] - hx, p[1] - hy) < hr + 12)) continue;
      accounts.push(p);
    }
    return { at: [x, y] as Pt, r: rad, accounts };
  });
})();
const ACCOUNTS: Pt[] = COUNTRY.flatMap((h) => h.accounts);

/** The pile everyone pictures behind the promises: a mound of stacked notes along the foot of the picture. */
const HEAP: { at: Pt; row: number; top: boolean }[] = [];
[2, 4, 6, 8, 10, 8, 6, 4, 2].forEach((tall, k) => {
  for (let row = 0; row < tall; row++) HEAP.push({ at: [800 + (k - 4) * 104, 574 - row * 11], row, top: row === tall - 1 });
});

// ---------------------------------------------------------------- 1.4 to 1.7: all the money in a country

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The field: 100 columns, so each column is one percent of all the money. */
const COLS = 100;
const ROWS = 18;
/** Cash is three columns of the hundred (the script's "about 3%"). */
const CASH = 3;
/** Small above the slider (1.4, 1.5), then large (1.6, 1.7). */
const SMALL: Box = { x: 300, y: 84, w: 1000, h: 180 };
const LARGE: Box = { x: 350, y: 112, w: 1160, h: 360 };
/** Where the small field's name is written, above it. */
const NAME_Y = SMALL.y - 34;
const between = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const cellX = (b: Box, i: number) => b.x + ((i + 0.5) * b.w) / COLS;
const cellY = (b: Box, j: number) => b.y + ((j + 0.5) * b.h) / ROWS;

/** A small point of light, painted once: `hot` is the white one. */
function dotSprite(hot: boolean) {
  return cached(`bank-dot-${hot}`, () => {
    const [cv, g] = offscreen(64, 64);
    const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    const col = (a: number) => `rgba(${hot ? '150,255,214' : '20,204,138'},${a})`;
    halo.addColorStop(0, col(hot ? 0.55 : 0.34));
    halo.addColorStop(0.35, col(hot ? 0.2 : 0.12));
    halo.addColorStop(1, col(0));
    g.fillStyle = halo;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = hot ? G.hot : G.mint;
    g.beginPath();
    g.arc(32, 32, hot ? 11.5 : 10, 0, TAU);
    g.fill();
    return cv;
  });
}
/** Paint many points of light in one go: `put(x, y, opacity, size, hot)`. */
function dots(c: Ctx, draw: (put: (x: number, y: number, a: number, s?: number, hot?: boolean) => void) => void) {
  const cool = dotSprite(false);
  const white = dotSprite(true);
  const base = c.globalAlpha;
  c.save();
  c.globalCompositeOperation = 'lighter';
  draw((x, y, a, s = 1, hot = false) => {
    if (a <= 0.012) return;
    c.globalAlpha = base * Math.min(1, a);
    const d = 13 * s;
    c.drawImage(hot ? white : cool, x - d, y - d, d * 2, d * 2);
  });
  c.restore();
}

const GLYPH = { w: 14, h: 22, size: 15.5 };
/** The ten digits, painted once at this screen's sharpness. */
function digits(k: number) {
  const s = Math.max(1, Math.round(k * 100) / 100);
  const face = `500 ${GLYPH.size}px "Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif`;
  // (painted again once the real typeface has arrived)
  return cached(`bank-digits-${s}-${document.fonts.check(face) ? 1 : 0}`, () => {
    const [cv, g] = offscreen(GLYPH.w * 10 * s, GLYPH.h * s);
    g.scale(s, s);
    g.font = face;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = G.mint;
    for (let d = 0; d < 10; d++) g.fillText(String(d), GLYPH.w * (d + 0.5), GLYPH.h / 2 + 0.5);
    return cv;
  });
}

/** How one cell of the field looks at this moment. */
interface Cell {
  /** How bright. */
  a: number;
  /** 0: an ordinary point. 1: white-hot. */
  hot: number;
  /** 0: a point of light. 1: a number. */
  num: number;
  /** 0: a point of light. 1: a bar of solid light (cash, in the large field). */
  bar: number;
}
/** Paint the field in `b`. `look` fills in each cell. */
function field(c: Ctx, b: Box, t: number, f: Frame, look: (i: number, j: number, o: Cell) => void) {
  const o: Cell = { a: 0, hot: 0, num: 0, bar: 0 };
  const atlas = digits(f.k);
  const sk = atlas.width / (GLYPH.w * 10);
  const pw = b.w / COLS;
  const ph = b.h / ROWS;
  const bars: [number, number, number][] = [];
  const base = c.globalAlpha;
  dots(c, (put) => {
    for (let i = 0; i < COLS; i++) {
      const x = b.x + (i + 0.5) * pw;
      for (let j = 0; j < ROWS; j++) {
        o.a = o.hot = o.num = o.bar = 0;
        look(i, j, o);
        const y = b.y + (j + 0.5) * ph;
        if (o.bar > 0.004) bars.push([x, y, o.bar * o.a]);
        const point = o.a * (1 - o.num) * (1 - o.bar);
        if (point > 0.012) {
          if (o.hot < 0.996) put(x, y, point * (1 - o.hot), 0.5);
          if (o.hot > 0.004) put(x, y, point * o.hot, 0.56, true);
        }
        if (o.num > 0.004) {
          // a number that changes now and then, dipping out of sight as it does
          const every = 3.5 + 4.5 * noise(i * 31 + j * 17);
          const n = t / every + noise(i * 7 + j * 131) * 9;
          const turn = n - Math.floor(n);
          const d = Math.floor(noise(i * 13 + j * 101 + Math.floor(n) * 977) * 10);
          const a = o.a * o.num * clamp(Math.min(turn, 1 - turn) / 0.05);
          if (a > 0.012) {
            c.globalAlpha = base * Math.min(1, a);
            c.drawImage(atlas, d * GLYPH.w * sk, 0, GLYPH.w * sk, GLYPH.h * sk, x - GLYPH.w / 2, y - GLYPH.h / 2, GLYPH.w, GLYPH.h);
          }
        }
      }
    }
  });
  if (!bars.length) return;
  // cash: bars of solid light, standing shoulder to shoulder
  const [bw, bh] = [pw * 0.74, ph * 0.8];
  haze(c, b.x + (CASH * pw) / 2, b.y + b.h / 2, pw * CASH * 3.2, b.h * 0.62, G.emerald, 0.16 * bars[0][2]);
  c.save();
  c.fillStyle = G.hot;
  for (const [x, y, a] of bars) {
    const s = lerp(0.3, 1, a);
    c.globalAlpha = base * clamp(a * 1.4);
    c.beginPath();
    c.roundRect(x - (bw * s) / 2, y - (bh * s) / 2, bw * s, bh * s, 1.8);
    c.fill();
  }
  c.restore();
}

/** A slow swell that crosses the field: never still, never busy. */
const swell = (i: number, j: number, t: number) => 0.5 + 0.5 * Math.sin(i * 0.11 + j * 0.42 - t * 0.9) * Math.sin(i * 0.037 - j * 0.2 + t * 0.37);

/** Where the viewer's guess landed, still marked on the field. */
function guessMark(c: Ctx, b: Box, f: Frame, a: number) {
  if (guess === null || a <= 0.004) return;
  const x = b.x + (b.w * guess) / 100;
  lit(c, (c) => (c.moveTo(x, b.y - 16), c.lineTo(x, b.y + b.h + 10)), { a: a * 0.7, w: 1.6, dash: [5, 8], skirt: 0.4 });
  label(c, `your guess: ${Math.round(guess)}%`, clamp(x, b.x + 130, b.x + b.w - 100), b.y - 38, fit(f, 21), { a });
}

/** The answer, written beside the sliver. `u` 0: where the guess moment left it. 1: at home. */
const ANSWER = { x: 236, y: 262, size: 70, edge: 324 };
/** On a small screen the labels are drawn larger, and one that sat inside the phone no longer fits there. */
const small = (f: Frame) => fit(f, 20) > 26;
function answer(c: Ctx, str: string, u: number, a: number) {
  write(c, str, lerp(800, ANSWER.x, u), lerp(324, ANSWER.y, u), lerp(96, ANSWER.size, u), { a, weight: lerp(500, 600, u), col: G.hot, halo: 1, track: -0.01 });
}

/** A bracket under everything that is not cash, with its name. */
function rest(c: Ctx, f: Frame, a: number) {
  if (a <= 0.004) return;
  const x0 = cellX(LARGE, CASH) - 3;
  const x1 = LARGE.x + LARGE.w - 2;
  const y = LARGE.y + LARGE.h + 20;
  lit(c, (c) => (c.moveTo(x0, y - 8), c.lineTo(x0, y), c.lineTo(x1, y), c.lineTo(x1, y - 8)), { a: a * 0.6, w: 1.5, skirt: 0.4 });
  label(c, 'numbers in bank accounts', (x0 + x1) / 2, y + 36, fit(f, 26), { a });
}

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck falls into the app as a point of light and becomes the number. Then the phone
  // steps back, and the question reaches out into the dark on either side.
  '1.1': shot((c, t, P, f) => {
    const lands = P.at(0, 0.45);
    const count = land(t, lands, 0.95);
    const see = rise(t, P.at(1, 0.1), 0.9);
    const away = rise(t, P.at(2, 0), 1.5);

    about(c, HOME[0], HOME[1], { s: lerp(1, BACK, away) }, () => {
      phone(c, HOME[0], HOME[1], 460, { a: lerp(1, 0.6, away), drawn: rise(t, 0.15, 1.3) });
      label(c, 'your account', 800, small(f) ? 46 : 228, fit(f, 21), { a: rise(t, lands + 0.2, 0.7) * (1 - away) });
      // where it landed: a ring of light, widening
      const ring = seg(t, lands, lands + 1.3, ease.out);
      lit(c, (c) => c.arc(800, 300, lerp(26, 250, ring), 0, TAU), { a: (1 - ring) ** 1.6 * (t > lands ? 0.8 : 0), w: 2 });
      figure(c, money(BALANCE * count), 800, 300, 66, { a: seg(t, lands - 0.04, lands + 0.18), glow: 0.9 + 2.2 * (1 - seg(t, lands, lands + 1.4)) + see * (0.7 + 0.35 * Math.sin(f.film * 1.5)) });
    });

    // the paycheck: a point of light, falling in
    const A: Pt = [575, -30];
    const Q: Pt = [640, 210];
    const B: Pt = [800, 300];
    const fall = seg(t, 0.4, lands, ease.sine);
    const here = seg(t, 0.4, 0.7) * (1 - seg(t, lands - 0.04, lands + 0.14));
    for (let k = 9; k >= 0; k--) {
      const p = along(A, Q, B, Math.max(0, fall - k * 0.021));
      mote(c, p[0], p[1], 5 * (1 - k / 11), here * (1 - k / 10) ** 2);
    }
    const head = along(A, Q, B, fall);
    label(c, 'paycheck', head[0] - 30, head[1] - 4, fit(f, 22), { a: seg(t, 0.55, 0.9) * (1 - seg(t, lands - 0.4, lands - 0.1)), align: 'right' });

    // so where is it? two threads reach out, and find nothing yet
    SEEK.forEach((k, i) => {
      const from = P.at(2, 0.12) + i * 0.4;
      seek(c, k, t + i * 1.2, rise(t, from, 1));
      ask(c, k.at[0], k.at[1], 78, t + i * 1.7, rise(t, from + 0.7, 0.6));
    });
  }),

  // One question becomes a vault: it opens on nothing, and goes out. The other becomes a pile of
  // cash with your name on it: it lifts away. What is left is the number, and it is hollow.
  '1.2': shot((c, t, P, f) => {
    const [L, R] = SEEK;
    const vaultIn = rise(t, 0.15, 0.75);
    const open = rise(t, P.at(0, 0.5), 0.85);
    const vaultOut = rise(t, P.at(0, 1) + 0.25, 0.9);
    const pileAt = P.at(1, 0) - 0.1;
    const lifts = P.at(1, 0.6);
    const alone = rise(t, P.at(2, 0) - 0.3, 1.3);
    const hollow = rise(t, P.at(2, 0.25), 0.95);

    // the vault
    seek(c, L, t, lerp(1, 0.75, vaultIn) * (1 - rise(t, P.at(0, 1) + 0.45, 0.8)));
    ask(c, L.at[0], L.at[1], 78, t, 1 - rise(t, 0.1, 0.4));
    vault(c, L.at[0], L.at[1], vaultIn * (1 - vaultOut), rise(t, 0.55, 1.1), open);

    // the pile, note by note; then it lifts away
    seek(c, R, t + 1.2, lerp(1, 0.95, rise(t, pileAt - 0.1, 0.5)) * (1 - rise(t, lifts + 1.1, 0.8)));
    ask(c, R.at[0], R.at[1], 78, t + 1.7, 1 - rise(t, pileAt - 0.15, 0.4));
    for (let i = 0; i < PILE.n; i++) {
      const inn = land(t, pileAt + i * 0.09, 0.42);
      const u = rise(t, lifts + (PILE.n - 1 - i) * 0.1, 1.3);
      note(c, PILE.x + (noise(i) - 0.5) * 230 * u, PILE.base - i * PILE.dy - 30 * (1 - inn) - 190 * u, PILE.w, { a: inn * (1 - u), turn: (noise(i + 9) - 0.5) * 1.1 * u, back: true, ring: i === PILE.n - 1 ? 1 : clamp(u * 5) });
    }
    const named = rise(t, P.at(1, 0.36), 0.5) * (1 - rise(t, lifts - 0.1, 0.5));
    const top = PILE.base - (PILE.n - 1) * PILE.dy - PILE.w * 0.22;
    label(c, 'your name', PILE.x, top - 46, fit(f, 22), { a: named });
    lit(c, (c) => (c.moveTo(PILE.x, top - 30), c.lineTo(PILE.x, top - 14)), { a: named * 0.6, w: 1.5, skirt: 0.4 });
    // (the last of it, going up into the dark)
    stream(t, lifts + 0.5, 0.17, 2.4, (u, k) => {
      if (k < 12) mote(c, PILE.x - 110 + noise(k * 5) * 220, top + 90 - 240 * u - noise(k) * 60, 1.8, env(u, 0.3) * 0.5);
    });

    // the number: out of the phone, and hollow
    about(c, HOME[0], HOME[1], { s: BACK }, () => phone(c, HOME[0], HOME[1], 460, { a: 0.6 * (1 - rise(t, P.at(2, 0) - 0.6, 0.8)) }));
    const y0 = HOME[1] + (300 - HOME[1]) * BACK;
    const size = lerp(66 * BACK, ALONE.size, alone);
    // (what was solid in it drifts off)
    stream(t, P.at(2, 0.25), 0.075, 1.5, (u, k) => {
      if (k < 13) mote(c, ALONE.x - 150 + noise(k * 3 + 1) * 300, ALONE.y + 20 - noise(k + 40) * 50 - 130 * ease.out(u), 1.7, env(u, 0.25) * 0.55);
    });
    figure(c, money(BALANCE), ALONE.x, lerp(y0, ALONE.y, alone), size, { solid: 1 - hollow, glow: 1.6 + 0.4 * Math.sin(f.film * 1.5) + hollow * 0.8 });
    label(c, 'a promise', ALONE.x, ALONE.name, fit(f, 30), { a: rise(t, P.at(2, 0.55), 0.8) });
  }),

  // The central picture is born: the number is a thread from your bank to you. Ask, and it pays.
  '1.3': shot((c, t, P, f) => {
    const move = rise(t, 0.25, 1.4);
    const tie = rise(t, P.at(0, 0.22), 1.1);
    const asks = P.at(0, 0.72);
    const owes = rise(t, P.at(1, 0.3), 0.9);

    // what the bank does when it is asked: a moment of warmth
    let warm = 0;
    stream(t, asks, 3.9, 3.5, (u) => (warm = Math.max(warm, env(clamp((u - 0.3) / 0.3), 0.4))));

    hub(c, BANK.x, BANK.y, BANK.r, { drawn: rise(t, 0.4, 1.3), warm: owes * 0.5 + warm * 0.9 });
    label(c, 'your bank', BANK.x, BANK.y + BANK.r + 42, fit(f, 22), { a: rise(t, 1.1, 0.7) });
    phone(c, APP.x, APP.y, APP.h, { drawn: rise(t, 0.6, 1.3) });
    label(c, 'your account', APP.x, small(f) ? APP.y - APP.h / 2 - 34 : APP.y - 70, fit(f, 18), { a: rise(t, 1.4, 0.7) });
    label(c, 'you', APP.x, APP.y + APP.h / 2 + 40, fit(f, 22), { a: rise(t, 1.3, 0.7) });
    figure(c, money(BALANCE), lerp(ALONE.x, APP.x, move), lerp(ALONE.y, APP.y - 6, move), lerp(ALONE.size, 58, move), { solid: 0, glow: 2.4 + 0.4 * Math.sin(f.film * 1.5) });

    // the promise: from the bank, to you
    thread(c, ...TIE, { drawn: tie, w: 2.4 });
    const tip = heading(...TIE, 1);
    lit(
      c,
      (c) => {
        for (const d of [-0.5, 0.5]) {
          c.moveTo(TIE[2][0], TIE[2][1]);
          c.lineTo(TIE[2][0] - Math.cos(tip + d) * 17, TIE[2][1] - Math.sin(tip + d) * 17);
        }
      },
      { a: seg(tie, 0.92, 1), w: 2.4 },
    );
    // (its name leaves the number, and comes back on the thread)
    label(c, 'a promise', ALONE.x, ALONE.name, fit(f, 30), { a: 1 - rise(t, 0.1, 0.45) });
    label(c, 'a promise', 790, 170 + 10 * (1 - rise(t, P.at(0, 0.22) + 0.5, 0.9)), fit(f, 30), { a: rise(t, P.at(0, 0.22) + 0.5, 0.9) });

    // whenever you ask: you call along the thread, and cash comes back along it
    stream(t, asks, 3.9, 3.5, (u) => {
      const go = clamp(u / 0.34);
      const back = clamp((u - 0.44) / 0.56);
      if (go < 1) {
        const p = along(TIE[2], TIE[1], TIE[0], ease.io(go));
        lit(c, (c) => c.arc(p[0], p[1], 9, 0, TAU), { a: env(go, 0.18), w: 2, hot: true });
      }
      if (back > 0) {
        const e = ease.io(back);
        const p = along(...TIE, e);
        note(c, p[0], p[1], 58, { a: env(back, 0.14), turn: heading(...TIE, e) });
      }
    });

    // to the bank, it is something it owes
    label(c, 'owes you', BANK.x, BANK.y - 34, fit(f, 21), { a: owes });
    figure(c, money(BALANCE), BANK.x, BANK.y + 12, 52, { a: owes, solid: 0, glow: 2 });
  }),

  // The view draws back: one promise among all the promises in a country, and the pile of cash
  // everyone pictures behind them. Then: let's check. All of it is gathered up and counted.
  '1.4': shot((c, t, P, f) => {
    const out = rise(t, 0.3, 3.4);
    const z = FAR ** out;
    const others = rise(t, 0.9, 2.4);
    const heapAt = P.at(0, 0.44);
    const doubt = rise(t, P.at(1, 0), 0.8);
    const gather = P.at(2, 0.02);
    const gone = rise(t, gather, 0.9);
    const ask1 = rise(t, P.at(2, 0.62), 0.8);

    // the pile, as everyone pictures it: there, but not quite
    fade(c, 1 - rise(t, gather + 0.1, 1), () => {
      for (const [i, n] of HEAP.entries()) {
        const u = land(t, heapAt + n.row * 0.13 + noise(i) * 0.2, 0.6);
        note(c, n.at[0], n.at[1] - 18 * (1 - u), 92, { a: u * lerp(0.5, 0.16, doubt), back: true, ring: n.top ? 1 : 0 });
      }
      shade(c, 800, 500, 120, 110, G.night0, 0.7 * doubt);
      ask(c, 800, 500, 124, t, doubt);
    });

    // 1.3's picture, drawing back: its names go, the phone becomes a point of light
    const near = 1 - rise(t, 0.2, 0.9);
    const [ax, ay] = seen([APP.x, APP.y], z);
    fade(c, near, () => {
      label(c, 'your bank', BANK.x, BANK.y + BANK.r + 42, fit(f, 22));
      label(c, 'your account', APP.x, small(f) ? APP.y - APP.h / 2 - 34 : APP.y - 70, fit(f, 18));
      label(c, 'you', APP.x, APP.y + APP.h / 2 + 40, fit(f, 22));
      label(c, 'a promise', 790, 170, fit(f, 30));
      label(c, 'owes you', BANK.x, BANK.y - 34, fit(f, 21));
      figure(c, money(BALANCE), BANK.x, BANK.y + 12, 52, { solid: 0, glow: 2 });
    });
    phone(c, ax, ay, APP.h * z, { a: 1 - rise(t, 0.5, 1.3) });
    figure(c, money(BALANCE), ax, ay - 6 * z, 58 * z, { a: 1 - rise(t, 0.4, 1.1), solid: 0, glow: 2.4 });

    // every bank, and every promise it has made
    const live = 1 - gone;
    COUNTRY.forEach((h, n) => {
      const [x, y] = wide(h.at, z);
      const mine = n === 0;
      const a = (mine ? 1 : others) * live;
      hub(c, x, y, h.r * (z / FAR), { a, warm: mine ? 0.5 * near : 0, w: lerp(2.4, 1.8, out) });
      lit(
        c,
        (c) => {
          h.accounts.forEach((p, k) => {
            if (mine && k === 0) return;
            const [px, py] = wide(p, z);
            const d = Math.hypot(px - x, py - y);
            const from = (h.r * (z / FAR) + 5) / d;
            c.moveTo(lerp(x, px, from), lerp(y, py, from));
            c.lineTo(px, py);
          });
        },
        { a: a * others * 0.34, w: 1.2, skirt: 0.45 },
      );
    });
    // yours: the thread of 1.3, straightening as it shrinks into the rest
    const tieIn = TIE.map((p) => seen(p, z)) as [Pt, Pt, Pt];
    const flat: Pt = [(tieIn[0][0] + tieIn[2][0]) / 2, (tieIn[0][1] + tieIn[2][1]) / 2];
    thread(c, tieIn[0], [lerp(tieIn[1][0], flat[0], out), lerp(tieIn[1][1], flat[1], out)], [lerp(tieIn[2][0], ax, out), lerp(tieIn[2][1], ay, out)], { a: lerp(1, 0.5, out) * live, w: lerp(2.4, 1.3, out), skirt: lerp(1, 0.5, out) });

    dots(c, (put) => {
      // light running out along the promises, here and there
      stream(t, 1.6, 0.13, 1.5, (u, k) => {
        const h = COUNTRY[Math.floor(noise(k * 7 + 3) * COUNTRY.length)];
        const p = h.accounts[Math.floor(noise(k * 13 + 5) * h.accounts.length)];
        const [x, y] = wide(h.at, z);
        const [px, py] = wide(p, z);
        const e = ease.sine(u);
        put(lerp(x, px, e), lerp(y, py, e), env(u, 0.25) * others * live * 0.9, 0.42, true);
      });
      // every account, a point of light; then each is gathered into its place in the field
      for (let i = 0; i < COLS; i++)
        for (let j = 0; j < ROWS; j++) {
          const k = i * ROWS + j;
          const first = Math.floor((i * ACCOUNTS.length) / COLS);
          const next = Math.floor(((i + 1) * ACCOUNTS.length) / COLS);
          const from = noise(k * 3 + 1) < 0.14 ? null : SORTED[Math.min(ACCOUNTS.length - 1, first + (j % Math.max(1, next - first)))];
          const primary = from !== null && j < next - first;
          const src: Pt = from ? wide(from, z) : [HEAP_AT(k)[0], HEAP_AT(k)[1]];
          const t0 = gather + i * 0.011 + noise(k) * 0.55;
          const u = seg(t, t0, t0 + 1.35, ease.io);
          const still = swellA(i, j, t);
          const bow = Math.sin(Math.PI * u) * (noise(k + 77) - 0.5) * 90;
          const x = lerp(src[0], cellX(SMALL, i), u) + bow;
          const y = lerp(src[1], cellY(SMALL, j), u) - Math.abs(bow) * 0.3;
          const mineHere = from === ACCOUNTS[0];
          const before = primary ? (mineHere ? rise(t, 0.6, 1.2) : others) * 0.9 : 0;
          put(x, y, primary ? lerp(before, still, u) : still * clamp(u / 0.3), lerp(primary ? 0.52 : 0.36, 0.5, u));
        }
    });

    label(c, 'all the money in a country', 800, NAME_Y, fit(f, 24), { a: rise(t, gather + 2.3, 0.8) });
    // and how much of it is this?
    note(c, 738, 452 + Math.sin(t * 1.1) * 3, 112, { a: ask1, turn: Math.sin(t * 0.9) * 0.04 });
    ask(c, 872, 452, 98, t, ask1);
  }),

  // Touch moment: guess the share of cash, on the field itself. Each column is one percent.
  '1.5': shotWith((ctx) => {
    const touch = ctx.shot.touch;
    if (touch?.kind !== 'guess-reveal') throw new Error('1.5 is the guess');
    const [lo, hi] = ctx.shot.label ? ctx.shot.label.split(' · ') : ['', ''];
    let pos = 0.5;
    let now = 0;
    let touchedAt = 1e9;
    let shownAt = 1e9;
    guess = null;
    const handle = guessReveal(ctx, {
      x: SMALL.x,
      y: 262,
      w: SMALL.w,
      rows: { slider: 150, button: 232 },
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
        if (touchedAt > 1e8) touchedAt = now;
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
      const touched = touchedAt > 1e8 ? 0 : f.live ? rise(t, touchedAt, 0.35) : 1;
      const shown = shownAt > 1e8 ? 0 : f.live ? rise(t, shownAt, 0.7) : 1;
      // (a slow light crossing the field, until it is touched: this is the thing to drag across)
      const sweep = ((t / 5.5) % 1) * 1.5 - 0.25;
      field(c, SMALL, t, f, (i, j, o) => {
        const idle = swellA(i, j, t) * 0.9 + 0.3 * Math.exp(-(((i / 100 - sweep) * 13) ** 2)) * (1 - touched);
        const guessed = i < pos * 100 ? touched : 0;
        const on = i < CASH ? Math.max(guessed, shown) : guessed * (1 - shown);
        o.a = lerp(idle * lerp(1, 0.62, touched), 1, on);
        o.hot = on;
      });
      label(c, 'all the money in a country', 800, NAME_Y, fit(f, 24));
    };
  }),

  // The reveal: three columns of the hundred are solid. Everything else turns into numbers.
  '1.6': shot((c, t, P, f) => {
    const grow = rise(t, 0.2, 1.4);
    const b = between(SMALL, LARGE, grow);
    const cash = rise(t, P.at(0, 0.3), 1);
    const wave = P.at(1, 0.05);
    const front = seg(t, wave, wave + 2) * 124 - 12;
    field(c, b, t, f, (i, j, o) => {
      if (i < CASH) {
        o.a = 1;
        o.hot = 1;
        o.bar = clamp(cash * 1.25 - j * 0.014);
        return;
      }
      o.num = clamp((front - i) / 10);
      const crest = 0.55 * Math.exp(-(((front - i - 4) / 5) ** 2));
      o.a = lerp(swellA(i, j, t) * 0.62, NUMBERS(i, j, t), o.num) + crest;
    });
    // the answer goes from where the guess left it to its place beside the sliver
    const home = guess === null ? 1 : rise(t, 0.15, 1.4);
    answer(c, '≈ 3%', home, guess === null ? cash : 1);
    label(c, 'cash you can hold', ANSWER.edge, ANSWER.y + 54, fit(f, 22), { a: cash, align: 'right' });
    label(c, 'all the money in a country', 800, NAME_Y, fit(f, 24), { a: 1 - rise(t, 0.1, 0.5) });
    guessMark(c, b, f, grow);
    rest(c, f, rise(t, P.at(1, 0.4), 0.9));
  }),

  // The sliver was printed: notes still come off the press into it. The rest goes dark, around a question.
  '1.7': shot((c, t, P, f) => {
    const printed = rise(t, P.at(0, 0.2), 0.8);
    const dark = rise(t, P.at(1, 0), 1.4);
    field(c, LARGE, t, f, (i, j, o) => {
      if (i < CASH) {
        const head = printHead(t, P.at(0, 0.2));
        o.hot = o.bar = 1;
        o.a = lerp(1, 0.8 + 0.2 * (head === null ? 0 : Math.exp(-(((j + 0.5 - head) / 1.6) ** 2))), printed);
        return;
      }
      o.num = 1;
      const glint = Math.max(0, Math.sin(noise(i * 9 + j) * TAU + t * 0.8)) ** 8;
      o.a = lerp(NUMBERS(i, j, t), 0.06 + 0.4 * glint, dark);
    });
    answer(c, '≈ 3%', 1, 1);
    label(c, 'cash you can hold', ANSWER.edge, ANSWER.y + 54, fit(f, 22), { a: 1 - rise(t, 0.2, 0.6), align: 'right' });
    label(c, 'printed', ANSWER.edge, ANSWER.y + 54, fit(f, 22), { a: printed, align: 'right' });
    // the press: a line of light that passes down the sliver, again and again, and each note is struck bright under it
    const head = printHead(t, P.at(0, 0.2));
    if (head !== null) {
      const y = LARGE.y + (head * LARGE.h) / ROWS;
      const edge = env(clamp(head / ROWS), 0.08);
      lit(c, (c) => (c.moveTo(LARGE.x - 12, y), c.lineTo(cellX(LARGE, CASH) + 6, y)), { a: edge, w: 2.2, hot: true });
      haze(c, cellX(LARGE, 1), y, 70, 26, G.emerald, 0.5 * edge);
    }
    guessMark(c, LARGE, f, 1 - dark);
    rest(c, f, 1 - dark);
    // so where did all the rest come from?
    const mid: Pt = [(cellX(LARGE, CASH) + LARGE.x + LARGE.w) / 2, LARGE.y + LARGE.h / 2];
    shade(c, mid[0], mid[1], 190, 170, G.night0, 0.85 * dark);
    ask(c, mid[0], mid[1], 190, t, dark);
  }),
};

// ---------------------------------------------------------------- helpers that read better below the story

/** The accounts from left to right, so each is gathered into a column near it. */
const SORTED: Pt[] = [...ACCOUNTS].sort((p, q) => p[0] - q[0]);
/** A place in the pile, for the share of the field that is gathered from it. */
const HEAP_AT = (k: number): Pt => {
  const n = HEAP[Math.floor(noise(k * 11 + 7) * HEAP.length)];
  return [n.at[0] + (noise(k * 17) - 0.5) * 80, n.at[1] + (noise(k * 19) - 0.5) * 30];
};
/** Where the press's line of light is, in rows down the field, or null between passes. */
const printHead = (t: number, from: number) => {
  if (t < from) return null;
  const u = ((t - from) % 3.4) / 1.9;
  return u > 1 ? null : ease.sine(u) * ROWS;
};
/** How bright a point of the field is when nothing is happening to it. */
const swellA = (i: number, j: number, t: number) => 0.4 + 0.34 * swell(i, j, t);
/** How bright a number in the field is: quieter than the cash beside it. */
const NUMBERS = (i: number, j: number, t: number) => 0.24 + 0.2 * swell(i, j, t);
