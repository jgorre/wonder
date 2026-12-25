import { hexMix, layer } from '../../../src/engine/draw';
import type { Scene } from '../../../src/engine/types';
import { account, ask, bank, bend, C, car, clamp, env, fade, figure, floor, FLOOR, glass, glow, haze, kept, label, LARGE, lerp, lit, LOAN, mirror, mote, motes, noise, note, numberOn, phone, plane, PLANE, plate, REST, rise, seen, shade, slab, soft, stream, TALL, TAU, thread, type Ctx } from '../light';

// ---------------------------------------------------------------- 2.1: where the rest came from

/** The bank that lends, beyond the far edge of the glass. */
const LENDER = { x: 800, base: 212, w: 150 };
const LENDER_ROOF = LENDER.base - LENDER.w * 0.8;
/** The glass in patches: each is lit by one loan, and goes dark again when it is paid back. */
const PATCH = { cols: 6, rows: 4 };
const patchOf = (i: number, j: number) => Math.floor((i - 3) / PATCH.cols) * (PLANE.rows / PATCH.rows) + Math.floor(j / PATCH.rows);
const patches = Array.from({ length: Math.ceil(97 / PATCH.cols) * (PLANE.rows / PATCH.rows) }, (_, p) => {
  const [pi, pj] = [Math.floor(p / (PLANE.rows / PATCH.rows)), p % (PLANE.rows / PATCH.rows)];
  const u = Math.min(0.992, (3 + pi * PATCH.cols + PATCH.cols / 2) / PLANE.cols);
  const v = (pj * PATCH.rows + PATCH.rows / 2) / PLANE.rows;
  return { u, v, first: noise(p * 7 + 1) * 32, every: 32 + noise(p * 7 + 2) * 14, side: u < 0.5 ? -1 : 1 };
});
/** How long a promise takes to reach the glass. */
const FLY = 2.6;
/** Numbers in accounts, never still (as in 1.6). */
const alive = (i: number, j: number, t: number) => {
  const n = noise(i * 13 + j);
  return 0.3 + 0.12 * Math.sin(i * 0.19 + j * 0.6 - t * 1.4) + 0.6 * Math.max(0, Math.sin(n * TAU + t * (0.5 + n * 0.7))) ** 10;
};

// ---------------------------------------------------------------- 2.3 to 2.6: one loan

/** The stage of 1.3 again: your bank, and you. */
const BANK = { x: 342, w: 336 };
const APP = { x: 1212, y: 300, h: 430 };
const ROOF = FLOOR - BANK.w * 0.8 - 4;
const EDGE = APP.x - APP.h * 0.25 - 3;
/** The two promises: the bank's to you, over the top; yours to the bank, underneath. */
const TO_YOU = bend(BANK.x, ROOF, 770, 34, EDGE, numberOn(APP.y, APP.h));
const TO_BANK = bend(EDGE, 430, 800, 618, BANK.x + BANK.w / 2 + 8, 448);
/** Where what you owe is written, at the bank. */
const OWED = { x: BANK.x, y: FLOOR - 118 };

interface App {
  x: number;
  y: number;
  h: number;
}
/**
 * Your app, in the chapter of the loan: the balance you had, small, and under it the loan's number.
 * `loan`: how much of that number is there. `money`: 0 while it is only the bank's promise, 1 once
 * it is money. `blank`: someone else's, with nothing written in it.
 */
function app(c: Ctx, p: App, t: number, o: { a?: number; loan?: number; money?: number; caret?: number; blank?: boolean } = {}) {
  const ny = numberOn(p.y, p.h);
  const loan = clamp(o.loan ?? 0);
  const money = clamp(o.money ?? 0);
  const shine = 0.5 + 0.5 * Math.sin(t * 1.7);
  phone(c, p.x, p.y, p.h, { a: o.a, bare: true, wake: lerp(0.62, 1, loan * lerp(0.4, 1, money)), shine: shine * money * loan });
  fade(c, o.a ?? 1, () => {
    if (!o.blank) {
      label(c, 'your account', p.x, p.y - p.h * 0.31, 0.95, { size: Math.max(14, p.h * 0.05) });
      figure(c, '2,000', p.x, p.y - p.h * 0.228, p.h * 0.082, { col: C.mint, a: 0.92 });
    }
    figure(c, LOAN, p.x, ny, p.h * 0.118, { a: loan * lerp(0.6, 1, money), col: hexMix(C.mint, C.number, money), glow: money * (0.6 + 0.4 * shine) });
    if (o.caret) {
      c.fillStyle = C.pale;
      c.globalAlpha *= o.caret * (0.5 + 0.5 * Math.sin(t * 3.2));
      c.fillRect(p.x + p.h * 0.19, ny - p.h * 0.05, 2.5, p.h * 0.1);
    }
  });
}

/** What you owe, written down at the bank: a number, where your promise arrives. */
function owed(c: Ctx, str: string, t: number, a = 1) {
  plate(c, OWED.x, OWED.y, 204, 80, { a, edge: 0.5 + 0.2 * Math.sin(t * 1.7) });
  figure(c, str, OWED.x, OWED.y + 1, 46, { a, col: C.mint });
}

/** Money that is only a number, on its way somewhere: a light, and what it is worth. */
function sum(c: Ctx, x: number, y: number, a: number, size = 28) {
  if (a <= 0.004) return;
  glow(c, x, y, 78, C.jade, 0.5 * a);
  glow(c, x, y, 26, C.mint, 0.9 * a);
  glow(c, x, y, 9, C.white, a);
  figure(c, LOAN, x, y - size * 1.25, size, { a });
}

// ---------------------------------------------------------------- 2.5: it moves on

const YOU: App = { x: 236, y: 322, h: 336 };
const SELLER: App = { x: 1364, y: 322, h: 336 };
/** Everyone else's accounts, between you. The money goes round them in this order, for ever. */
const others = [
  [1124, 150], [960, 96], [800, 172], [640, 100], [478, 168], [560, 312], [724, 350], [884, 296], [1050, 338], [1140, 250],
].map(([x, y], i) => ({ x, y, s: 1.25 + noise(i * 3 + 1) * 0.45 }));

// ---------------------------------------------------------------- 2.7: as much as it likes?

const MINT = { x: 640, w: 236 };
const MINT_ROOF = FLOOR - MINT.w * 0.8 - 4;
const STACK = { x: 252, w: 170, bar: 20 };
const borrowers = [
  { x: 1010, y: 236, s: 1.9 },
  { x: 1196, y: 392, s: 2.2 },
  { x: 1360, y: 196, s: 1.8 },
  { x: 1452, y: 420, s: 2 },
].map((b, i) => ({
  ...b,
  /** The bank's promise to them: the new money, over the top. */
  out: bend(MINT.x + MINT.w * 0.36, MINT_ROOF, lerp(MINT.x, b.x, 0.45), Math.min(b.y, MINT_ROOF) - 190 + i * 24, b.x - 4 * b.s, b.y - 22 * b.s),
  /** Theirs to the bank, underneath. */
  back: bend(b.x - 13 * b.s, b.y + 8 * b.s, lerp(MINT.x, b.x, 0.5), Math.max(b.y, 430) + 104 - i * 10, MINT.x + MINT.w / 2 + 8, FLOOR - 92 + i * 14),
}));
/** The one who does not pay it back. */
const BROKEN = 2;

/** Chapter 2: The loan that creates money */
export const ch2: Record<string, Scene> = {
  // The glass of 1.7, mostly dark. The question and the printing leave it. The answer: a bank, and
  // from it one thread after another, unhurried. Where each promise lands, money lights up in the
  // glass. The printed sliver is as small as it was. No words: the narrator says "loans".
  '2.1': lit(
    (c, t, P, f) => {
      const came = rise(t, 0.5, 1.4);
      const start = P.at(0, 0.45) + 2.2;
      /** Seconds since a patch's loan landed (negative: it is on its way), and how lit that leaves it. */
      const since = (p: number) => {
        const q = patches[p];
        const d = t - start - q.first;
        if (d < 0) return [d, 0];
        const local = d % q.every;
        return [local > q.every - FLY ? local - q.every : local, rise(local, 0, 1.2) * (1 - rise(local, q.every - 8, 5))];
      };
      const state = patches.map((_, p) => since(p));
      glass(c, LARGE);
      haze(c, ...seen(LARGE, 0.015, 0.5, TALL.large * 0.5), 90, (LARGE.near - LARGE.far) * 0.5 + TALL.large * 0.9, C.jade, 0.4);
      plane(
        c,
        LARGE,
        (i, j) => {
          const b = state[patchOf(i, j)][1];
          return Math.max(0.5 * Math.max(0, Math.sin(noise(i * 13 + j) * TAU + t * 0.9)) ** 6 * (1 - b), b * alive(i, j, t));
        },
        (i) => (i < 3 ? TALL.large : 0),
      );
      // 1.7's printing, and its question, leave as the answer comes
      const left = 1 - rise(t, 0.2, 1.3);
      fade(c, left, () => {
        label(c, 'printed', 184, 300, 1, { size: 26, col: C.pale });
        stream(t, -2, 1.2, 2.6, (u, k) => {
          const E = soft(u);
          const [x, y] = seen(LARGE, 0.015, 0.15 + (k % 4) * 0.22, TALL.large);
          note(c, f, lerp(184, x, E), lerp(372, y, E) - Math.sin(Math.PI * E) * 70, lerp(104, 24, E), { a: env(u, 0.18), turn: (1 - E) * 0.12 * Math.sin(k * 2.1) });
        });
      });
      fade(c, left, () => {
        const [, y] = seen(LARGE, 0.5, 0.42);
        shade(c, REST, y - 10, 150, 130, C.night, 0.85);
        ask(c, REST, y - 10, 190, t);
      });
      // the bank, and its promises
      bank(c, LENDER.x, LENDER.base, LENDER.w, { a: came });
      patches.forEach((q, p) => {
        const d = state[p][0];
        if (d < -FLY || d > 1.7) return;
        const [x, y] = seen(LARGE, q.u, q.v);
        const path = bend(LENDER.x + q.side * 34, LENDER_ROOF - 2, lerp(LENDER.x, x, 0.45) + q.side * 150, LENDER_ROOF - 200 + q.v * 60, x, y);
        const out = soft(clamp((d + FLY) / (FLY - 0.2)));
        thread(c, path, t + p, { a: 0.85 * (1 - rise(d, 0.2, 1.4)), to: out, fine: 0.6, beads: 0, root: 0.22 });
        // the promise arrives, and is money
        const [hx, hy] = path(out);
        glow(c, hx, hy, 22, C.mint, 0.9 * clamp((d + FLY) / 0.4) * (1 - rise(d, -0.1, 0.5)));
        glow(c, x, y, 78, C.jade, 0.5 * env(clamp((d + 0.2) / 2), 0.2));
      });
    },
    { light: [800, 200] },
  ),

  // What most people picture: savers' cash goes into the bank, and out again to a borrower. It is
  // set aside: the cash slows to a stop where it is, and the picture loses its light. No words.
  '2.2': lit((c, t, P, f) => {
    const savers = [[262, 176, 2], [196, 318, 2.3], [286, 452, 2.1]];
    const BORROWER = { x: 1338, y: 330, s: 2.9 };
    const HALL = { x: 800, w: 264 };
    const stop = P.at(1, 0.05);
    const off = rise(t, stop, 2.2);
    const a = rise(t, 0.2, 1.2);
    // (the cash's own time: it runs down to a halt)
    const tc = t < stop ? t : stop + 1.2 * (1 - Math.exp(-(t - stop) / 1.2));
    const things = (g: Ctx) => {
      savers.forEach(([x, y, s]) => account(g, x, y, s, a));
      account(g, BORROWER.x, BORROWER.y, BORROWER.s, a);
      bank(g, HALL.x, FLOOR, HALL.w, { a });
    };
    /** Where the cash is, on its way in (u under a half) and out again. */
    const cash = (u: number, k: number): [number, number] => {
      const [sx, sy] = savers[k % 3];
      const i = soft(clamp(u / 0.44));
      const o = soft(clamp((u - 0.56) / 0.44));
      return u < 0.5 ? [lerp(sx + 50, HALL.x - 150, i), lerp(sy, 420, i) - Math.sin(i * Math.PI) * 26] : [lerp(HALL.x + 150, BORROWER.x - 80, o), lerp(420, BORROWER.y, o) - Math.sin(o * Math.PI) * 40];
    };
    const [EVERY, LASTS] = [1.5, 6];
    floor(c, FLOOR, 800, lerp(1, 0.5, off));
    layer(c, lerp(1, 0.3, off), (g) => {
      mirror(g, f, FLOOR, things, 0.2);
      things(g);
      // the cash, handed on: it was already on its way when we looked
      stream(tc, -LASTS, EVERY, LASTS, (u, k) => note(g, f, ...cash(u, k), 70, { a: a * env(u < 0.5 ? u / 0.44 : (u - 0.56) / 0.44, 0.14) }));
    });
    // its light leaves it
    motes(c);
    if (t > stop) stream(stop + 1.2, -LASTS, EVERY, LASTS, (u, k) => {
      const [x, y] = cash(u, k);
      if (u > 0.44 && u < 0.56) return;
      for (let i = 0; i < 14; i++) {
        const n = (j: number) => noise(k * 37 + i * 17 + j);
        const every = 7 + n(1) * 6;
        const d = t - stop - 0.4 - n(2) * every * 0.6;
        if (d < 0) continue;
        const v = (d % every) / every;
        mote(c, x + (n(3) - 0.5) * 70 + Math.sin(v * 4 + i) * 18 * v, y + (n(4) - 0.5) * 30 - v * (90 + n(5) * 120), 3 + n(6) * 4, env(v, 0.2) * (d < every ? 0.9 : 0.4));
      }
    });
    c.restore();
  }),

  // One loan. A car you want; it goes. Then two promises, made at the same moment and going
  // opposite ways. The bank's arrives as the new number in your app. Yours is written down at the
  // bank. The only words are the two names: the picture cannot tell them apart without them.
  '2.3': lit((c, t, P, f) => {
    const wish = rise(t, P.at(0, 0.42), 1.2) * (1 - rise(t, P.at(1, 0) - 0.8, 1.1));
    const made = P.at(1, 0.14);
    const theirs = rise(t, P.at(2, 0), 1.1);
    const lands = P.at(2, 0.34);
    const yours = rise(t, P.at(3, 0), 1.1);
    const signed = P.at(3, 0.42);
    const things = (g: Ctx) => {
      bank(g, BANK.x, FLOOR, BANK.w, { a: rise(t, 0.2, 1.2), on: 0.74 });
      app(g, APP, t, { a: rise(t, 0.3, 1.2), loan: rise(t, lands, 1.1), money: 0 });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    things(c);
    // what you want
    fade(c, wish, () => {
      car(c, 790, FLOOR - 62 + Math.sin(t * 1.1) * 4, 300, t * 9, { on: 0.9 });
    });
    // the two promises
    const both = rise(t, made, 2.6);
    thread(c, TO_YOU, t, { a: lerp(0.8, 1, theirs) * lerp(1, 0.62, yours * (1 - rise(t, P.total, 1.6))), to: both, beads: 4, flow: 0.09, fine: 1.25 });
    thread(c, TO_BANK, t, { a: lerp(0.8, 0.5, theirs) + 0.5 * yours, to: both, beads: 4, flow: 0.09, fine: 1.1, tone: 0.75 });
    label(c, "the bank's promise to you", 748, 212, theirs, { size: 28, col: C.pale });
    label(c, 'your promise to the bank', 806, 464, yours, { size: 28, col: C.pale });
    // the bank's arrives
    const fly = clamp((t - lands + 2.2) / 2.2);
    if (fly > 0 && fly < 1) {
      const [x, y] = TO_YOU(soft(fly));
      glow(c, x, y, 70, C.jade, 0.6 * env(fly, 0.1));
      glow(c, x, y, 26, C.white, env(fly, 0.1));
    }
    glow(c, EDGE + 100, numberOn(APP.y, APP.h), 190, C.mint, 0.32 * env(clamp((t - lands + 0.1) / 2), 0.15));
    // yours is written down
    const sign = clamp((t - signed + 2.2) / 2.2);
    if (sign > 0 && sign < 1) {
      const [x, y] = TO_BANK(soft(sign));
      glow(c, x, y, 60, C.jade, 0.5 * env(sign, 0.1));
      glow(c, x, y, 22, C.pale, env(sign, 0.1));
    }
    owed(c, LOAN, t, rise(t, signed, 1.1));
  }),

  // Only the bank's promise is money: the number in your app lights up, once. Yours stays a
  // promise, and its name leaves. Then the keys: it was typed, and the last name leaves too.
  '2.4': lit((c, t, P, f) => {
    const born = P.at(0, 0.12);
    const money = rise(t, born, 1.6);
    const typed = rise(t, P.at(2, 0) - 0.2, 1.1);
    const type0 = P.at(2, 0.12);
    // (one key after another, with a rest after every four)
    const beat = Math.max(0, t - type0) / 0.55;
    const key = t > type0 && Math.floor(beat) % 7 < 4 ? Math.floor(noise(Math.floor(beat)) * 12) : -1;
    const down = key < 0 ? 0 : Math.sin((beat % 1) * Math.PI);
    const things = (g: Ctx) => {
      bank(g, BANK.x, FLOOR, BANK.w, { on: 0.74 });
      app(g, APP, t, { loan: 1, money, caret: typed });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    things(c);
    thread(c, TO_YOU, t, { a: 1, beads: 4, flow: 0.09, fine: 1.25 });
    thread(c, TO_BANK, t, { a: lerp(1, 0.6, money), beads: 4, flow: 0.09, fine: 1.1, tone: 0.75 });
    label(c, "the bank's promise to you", 748, 212, 1 - typed, { size: 28, col: C.pale });
    label(c, 'your promise to the bank', 806, 464, 1 - rise(t, born + 0.4, 1.1), { size: 28, col: C.pale });
    owed(c, LOAN, t);
    // new money: one ring of light through the glass, as when the paycheck landed
    const ny = numberOn(APP.y, APP.h);
    const ring = clamp((t - born) / 2.6);
    if (ring > 0 && ring < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (1 - ring) ** 2 * 0.5;
      c.strokeStyle = C.mint;
      c.lineWidth = 2 + 10 * (1 - ring);
      c.beginPath();
      c.arc(APP.x, ny, 40 + 300 * (1 - (1 - ring) ** 3), 0, TAU);
      c.stroke();
      c.restore();
      glow(c, APP.x, ny, 240, C.mint, 0.3 * (1 - ring) ** 3);
    }
    // it was typed
    const [mx, my] = [790, 330];
    fade(c, typed, () => {
      for (let i = 0; i < 12; i++) {
        const [col, row] = [i % 4, Math.floor(i / 4)];
        const d = key === i ? down : 0;
        const [x, y] = [mx - 87 + col * 46, my - 65 + row * 46 + d * 4];
        if (d > 0.01) glow(c, x + 19, y + 19, 44, C.mint, 0.55 * d);
        slab(c, x, y, 38, 38, { r: 8, on: 0.16 + 0.7 * d, air: 0 });
      }
    });
    glow(c, APP.x, ny, 150, C.mint, 0.16 * down);
  }),

  // You spend it. The same 10,000 leaves your account for the seller's, the car comes to you, and
  // then the money goes on from account to account, like all the rest. The amount travels with it;
  // nothing else is written.
  '2.5': lit((c, t, P, f) => {
    const leave = P.at(0, 0.2);
    const pay = rise(t, leave, 3);
    const drive = rise(t, P.at(0, 0.6), 4.2);
    const on = P.at(1, 0.3);
    const ny = numberOn(SELLER.y, SELLER.h);
    const ring = [{ x: SELLER.x, y: ny + 6 }, ...others];
    const things = (g: Ctx) => {
      app(g, YOU, t, { a: rise(t, 0.1, 1.1), loan: 1 - rise(t, leave, 0.7), money: 1 });
      app(g, SELLER, t, { a: rise(t, 0.2, 1.1), blank: true });
      car(g, lerp(1010, 566, drive), FLOOR, 250, (lerp(1010, 566, drive) - 1010) * -1, { a: rise(t, 0.2, 1.1) });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.24);
    // everyone else's money, going round as it always does
    stream(t, on + 1, 1.1, 3.6, (u, k) => {
      const a = others[Math.floor(noise(k * 3) * others.length)];
      const b = others[Math.floor(noise(k * 3 + 1) * others.length)];
      if (a === b) return;
      const E = soft(u);
      const x = lerp(a.x, b.x, E);
      const y = lerp(a.y, b.y, E) - Math.sin(E * Math.PI) * 30;
      glow(c, x, y, 30, C.mint, 0.5 * env(u, 0.2));
      glow(c, x, y, 8, C.pale, 0.9 * env(u, 0.2));
    });
    others.forEach((o, i) => account(c, o.x, o.y + Math.sin(t * 0.9 + i * 1.7) * 2, o.s, rise(t, on + i * 0.22, 1.2)));
    things(c);
    // the 10,000 itself
    const from = [YOU.x, numberOn(YOU.y, YOU.h)];
    const hops = Math.max(0, t - P.at(1, 0.5)) / 4;
    const k = Math.floor(hops);
    const hop = soft(clamp((hops - k - 0.4) / 0.6));
    const [a, b] = [ring[k % ring.length], ring[(k + 1) % ring.length]];
    const x = pay < 1 ? lerp(from[0], ring[0].x, pay) : lerp(a.x, b.x, hop);
    const y = pay < 1 ? lerp(from[1], ring[0].y, pay) - Math.sin(pay * Math.PI) * 190 : lerp(a.y, b.y, hop) - Math.sin(hop * Math.PI) * 44;
    sum(c, x, y, rise(t, leave, 0.7), lerp(34, 26, rise(t, on, 1.4)));
  }),

  // Paid back over the years: five payments, one after another, along your promise. Each brings
  // back a part of what the loan made, and that part goes out as it arrives: the number at the bank
  // counts down, and the promise thins until it is kept and gone. The little extra riding on each
  // stays, on the bank's roof.
  '2.6': lit((c, t, P, f) => {
    const N = 5;
    const FLIGHT = 2.8;
    const from = P.at(0, 0.04);
    const until = P.at(1, 0.9);
    const every = (until - from - FLIGHT) / (N - 1);
    const a = rise(t, 0.1, 1.1);
    const stays = rise(t, P.at(2, 0), 1.2);
    /** How far payment k has melted away at the bank (0: not there yet, 1: gone). */
    const land = (k: number) => clamp((t - from - k * every - FLIGHT) / 1.6);
    let paid = 0;
    let arrived = 0;
    let extra = 0;
    for (let k = 0; k < N; k++) {
      paid += soft(land(k));
      arrived += land(k) > 0 ? 1 : 0;
      extra += land(k) >= 1 ? 1 : 0;
    }
    const there = clamp((1 - paid / N) * 2.6);
    const things = (g: Ctx) => {
      bank(g, BANK.x, FLOOR, BANK.w, { a, on: 0.74 });
      phone(g, APP.x, APP.y, APP.h, { a, shine: 0.5 + 0.4 * Math.sin(t * 1.7) });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    things(c);
    // your promise, and what is left of it
    thread(c, TO_BANK, t, { a: a * there, beads: 0, fine: lerp(0.5, 1.1, there), tone: 0.75 });
    label(c, 'your promise to the bank', 806, 464, a * there * (1 - rise(t, P.at(1, 0) - 0.6, 1.2)), { size: 28, col: C.pale });
    owed(c, ((N - arrived) * (10000 / N)).toLocaleString('en-US'), t, a * there);
    // the payments
    const [bx, by] = TO_BANK(1);
    for (let k = 0; k < N; k++) {
      const u = clamp((t - from - k * every) / FLIGHT);
      if (u <= 0) continue;
      const gone = land(k);
      const [x, y] = TO_BANK(soft(u));
      if (u < 1) {
        // a part of what you borrowed, and a little extra riding on it
        glow(c, x, y, 56, C.jade, 0.5 * env(u, 0.12));
        glow(c, x, y, 24, C.mint, 0.95 * env(u, 0.12));
        glow(c, x, y, 8, C.white, env(u, 0.12));
        glow(c, x + 4, y - 22, 12, C.pale, env(u, 0.12));
      } else if (gone < 1) {
        // the loan's part is gone as it arrives: its light comes apart, and is not there any more
        glow(c, bx, by, 80, C.mint, 0.4 * (1 - gone) ** 2);
        motes(c);
        for (let m = 0; m < 16; m++) {
          const n = (j: number) => noise(k * 31 + m * 7 + j);
          mote(c, bx + (n(1) - 0.5) * 70 * (0.4 + gone) + Math.sin(gone * 3 + m) * 8, by + (n(2) - 0.5) * 40 - gone * (30 + n(3) * 90), 3 + n(4) * 3.4, (1 - gone) ** 1.4 * clamp(gone / 0.12) * 0.9);
        }
        c.restore();
        // the extra goes up to the roof
        const E = soft(gone);
        glow(c, lerp(bx + 4, BANK.x, E) + Math.sin(E * Math.PI) * 60, lerp(by - 22, ROOF - extra * 6.4 - 6, E) - Math.sin(E * Math.PI) * 40, 12, C.pale, 1);
      }
    }
    kept(c, BANK.x, ROOF, extra, t, stays);
  }),

  // As much as it likes? New money piles up, loan after loan. No: a weight comes down on it, and it
  // can go no higher. Then that picture leaves, and the other half of the answer comes: a loan is
  // only worth making if the promise behind it is kept. One is not. The rest bring a little extra,
  // and it adds up. No words at all.
  '2.7': lit((c, t, P, f) => {
    const no = P.at(1, 0);
    const down = rise(t, no - 0.2, 1.8);
    const top0 = FLOOR - 470 * soft(clamp((t - 0.8) / (no - 0.8))) ** 0.8;
    const bar = lerp(-80, 236, down) + (Math.sin(t * 1.1) * 3 + 3) * down;
    const top = Math.max(top0, down > 0 ? bar + 52 : -100);
    const who = P.at(2, 0.42);
    // (the pile and its weight have said their part)
    const pile = 1 - rise(t, who - 1.4, 1.8);
    const breaks = rise(t, P.at(2, 0.72), 2.6);
    const adds = P.at(3, 0.05);
    const things = (g: Ctx) => bank(g, MINT.x, FLOOR, MINT.w, { a: rise(t, 0.1, 1.2) });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.22);
    // new money, typed into being, loan after loan
    fade(c, pile, () => {
      const n = (FLOOR - top) / STACK.bar;
      haze(c, STACK.x + STACK.w / 2, (FLOOR + top) / 2, STACK.w * 1.1, (FLOOR - top) * 0.75 + 30, C.jade, 0.3 * clamp(n / 4));
      c.save();
      c.fillStyle = C.mint;
      const base = c.globalAlpha;
      for (let i = 0; i < Math.ceil(n); i++) {
        c.globalAlpha = base * clamp(n - i) * (0.6 + 0.2 * Math.sin(i * 0.7 - t * 1.2));
        c.fillRect(STACK.x, FLOOR - (i + 1) * STACK.bar + 3, STACK.w, STACK.bar - 6);
      }
      c.restore();
      const feed = bend(MINT.x - MINT.w * 0.3, MINT_ROOF, 470, Math.min(MINT_ROOF, top) - 150, STACK.x + STACK.w / 2, top - 4);
      thread(c, feed, t, { a: rise(t, 0.5, 1.2) * lerp(1, 0.55, down), fine: 0.9, beads: 3, flow: lerp(0.26, 0.08, down) });
      // the rules: a weight on it
      fade(c, down, () => {
        slab(c, STACK.x - 44, bar, STACK.w + 88, 46, { r: 8 });
        haze(c, STACK.x + STACK.w / 2, bar - 110, 60, 170, C.jade, 0.16);
      });
    });
    things(c);
    // lent out: the bank's promise to each borrower. Then theirs, to pay it back: one is not kept
    const back = rise(t, who, 1.6);
    borrowers.forEach((b, i) => {
      const a = rise(t, 1.2 + i * 1.3, 1.2);
      const bad = i === BROKEN ? breaks : 0;
      thread(c, b.out, t + i * 2.3, { a: a * lerp(1, 0.5, down) * lerp(1, 0.3, back), to: rise(t, 1.2 + i * 1.3, 1.8), fine: 0.8, beads: 2, flow: lerp(0.18, 0.09, down) });
      thread(c, b.back, t + i * 2.3, { a: back * lerp(0.95, 0.16, bad), to: rise(t, who + i * 0.35, 2), fine: 0.9, beads: bad > 0.3 ? 0 : 3, flow: 0.1, tone: 0.75, lost: bad > 0.5, bead: 1.2 });
      account(c, b.x, b.y, b.s, a, 1 - bad);
    });
    // kept promises, and the little extra each one brings
    const got = Math.max(0, t - adds - 2.2) * 0.45;
    kept(c, MINT.x, MINT_ROOF, 16 * (1 - Math.exp(-got / 9)) + Math.min(got, 2), t, rise(t, adds, 1.4));
    stream(t, adds, 2.2, 2.2, (u, k) => {
      const E = soft(u);
      const [x, y] = [MINT.x + MINT.w / 2 + 8, FLOOR - 92 + (k % 2) * 14];
      glow(c, lerp(x, MINT.x, E) + Math.sin(E * Math.PI) * 50, lerp(y, MINT_ROOF - 10, E) - Math.sin(E * Math.PI) * 30, 11, C.pale, env(u, 0.2));
    });
  }),
};
